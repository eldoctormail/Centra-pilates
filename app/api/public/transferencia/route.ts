import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { verificarUsuarioSupabase } from '@/lib/auth-server';
import { socioAutenticado } from '@/lib/db/supabase-data-admin';
import { enforceRateLimit } from '@/lib/rate-limit';
import { errorInterno } from '@/lib/errores-servidor';
import { hoyEnEstudio } from '@/lib/utils';
import { cobroDeReciboEnServidor } from '@/lib/billing/cobro-recibo-alumna-servidor';
import { emitirTransferenciaAvisada } from '@/lib/notifications/emit';
import {
  MAX_NOTA, MENSAJE_NO_SE_PUEDE, MENSAJE_SIN_DATOS, MENSAJE_YA_AVISADA, datosTransferenciaDeFila, idAvisoTransferencia,
  rutaComprobante, sePuedePagarPorTransferencia, validarComprobante,
} from '@/lib/transferencia/reglas';

export const dynamic = 'force-dynamic';

// ─────────────────────────────────────────────────────────────────────────────
// «Ya transferí» — lado ALUMNA (Recibos de su app).
//
// La alumna avisa que pagó UN recibo suyo por transferencia, con el comprobante si
// quiere. Esto NO cobra nada: deja un aviso PENDIENTE que el mostrador confirma o
// rechaza en Cobros (`/api/cobros/transferencias`). Mientras tanto su app deja de
// ofrecerle pagar ese recibo (`cobroDeReciboAlumna`, motivo `transferencia-en-revision`)
// y Mercado Pago lo rechaza.
//
// La socia sale SIEMPRE del token (nunca del body) y el recibo tiene que ser suyo y
// de este estudio. Solo lo que le toca pagar a ella (`leTocaPagarlaAElla`): lo que
// cobra su débito automático, una cuota en pausa o una penalización sin decidir, no.
// Un aviso vivo por recibo (índice único): el segundo contesta 409.
// ─────────────────────────────────────────────────────────────────────────────

const BUCKET = 'comprobantes-transferencia';

export async function POST(req: NextRequest) {
  const limitada = await enforceRateLimit(req, 'public-transferencia', { max: 10, windowSeconds: 60 });
  if (limitada) return limitada;

  const usuario = await verificarUsuarioSupabase(req);
  if (!usuario) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: 'Petición no válida' }, { status: 400 });
  const studioId = form.get('studioId');
  const reciboId = form.get('reciboId');
  const notaCruda = form.get('nota');
  const archivo = form.get('comprobante');
  if (typeof studioId !== 'string' || !studioId || typeof reciboId !== 'string' || !reciboId) {
    return NextResponse.json({ error: 'Falta el recibo' }, { status: 400 });
  }
  const nota = typeof notaCruda === 'string' ? notaCruda.trim().slice(0, MAX_NOTA) || null : null;
  let extension: string | null = null;
  if (archivo instanceof File && archivo.size > 0) {
    const v = validarComprobante(archivo);
    if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
    extension = v.extension;
  }

  const socioId = await socioAutenticado(usuario.userId, studioId);
  if (!socioId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: 'Servidor no configurado' }, { status: 503 });

  const [{ data: estudio, error: errEstudio }, quien] = await Promise.all([
    admin.from('studios').select('transferencia_alias, transferencia_cbu, transferencia_titular, transferencia_banco')
      .eq('id', studioId).maybeSingle(),
    cobroDeReciboEnServidor(admin, { studioId, reciboId, hoy: hoyEnEstudio() }),
  ]);
  if (errEstudio) return errorInterno('public/transferencia:estudio', errEstudio, 'No pudimos comprobar los datos de tu estudio. Probá en un momento.');
  if (!quien.ok) return NextResponse.json({ error: 'No pudimos comprobar ese recibo. Probá en un momento.' }, { status: 503 });
  if (quien.socioId !== socioId) return NextResponse.json({ error: 'Este recibo no es tuyo.' }, { status: 403 });
  if (quien.cobro?.como === 'ESTUDIO' && quien.cobro.motivo === 'transferencia-en-revision') {
    return NextResponse.json({ error: MENSAJE_YA_AVISADA, codigo: 'ya-avisada' }, { status: 409 });
  }
  const datos = datosTransferenciaDeFila(estudio);
  if (!datos) return NextResponse.json({ error: MENSAJE_SIN_DATOS }, { status: 409 });
  if (!sePuedePagarPorTransferencia(quien.cobro, datos)) return NextResponse.json({ error: MENSAJE_NO_SE_PUEDE }, { status: 409 });

  // El importe que se avisa es el del recibo, leído aquí (nunca el que mande el navegador).
  const { data: recibo, error: errRecibo } = await admin.from('recibos').select('importe')
    .eq('id', reciboId).eq('studio_id', studioId).maybeSingle();
  if (errRecibo || !recibo) return NextResponse.json({ error: 'No pudimos leer el recibo. Probá en un momento.' }, { status: 503 });
  const importe = Number(recibo.importe);

  const avisoId = idAvisoTransferencia(reciboId, Date.now(), Math.random().toString(36).slice(2, 8));
  let ruta: string | null = null;
  if (extension && archivo instanceof File) {
    ruta = rutaComprobante(studioId, avisoId, extension);
    const { error: errSubir } = await admin.storage.from(BUCKET).upload(ruta, archivo, { contentType: archivo.type, upsert: false });
    if (errSubir) {
      Sentry.captureException(errSubir, { tags: { area: 'transferencia', paso: 'subir-comprobante' }, extra: { tipo: archivo.type, bytes: archivo.size } });
      return errorInterno('public/transferencia:subir', errSubir, 'No pudimos guardar el comprobante. Probá de nuevo o avisá sin adjuntarlo.');
    }
  }

  const { error: errInsert } = await admin.from('transferencias_avisadas').insert({
    id: avisoId, studio_id: studioId, socio_id: socioId, recibo_id: reciboId, importe,
    comprobante_path: ruta, nota, estado: 'PENDIENTE',
  });
  if (errInsert) {
    if (ruta) await admin.storage.from(BUCKET).remove([ruta]).catch(() => undefined);
    // Dos avisos a la vez del mismo recibo: el índice único deja pasar uno.
    if (errInsert.code === '23505') return NextResponse.json({ error: MENSAJE_YA_AVISADA, codigo: 'ya-avisada' }, { status: 409 });
    return errorInterno('public/transferencia:guardar', errInsert, 'No pudimos guardar tu aviso. Probá de nuevo en un momento.');
  }

  await emitirTransferenciaAvisada(admin, { studioId, avisoId, reciboId, socioId, importe });
  return NextResponse.json({ ok: true, avisoId });
}
