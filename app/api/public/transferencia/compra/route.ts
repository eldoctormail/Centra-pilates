import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { enforceRateLimit } from '@/lib/rate-limit';
import { errorInterno } from '@/lib/errores-servidor';
import { decidirCompraDePlan, reservarMatriculaDeCompra } from '@/lib/mercadopago/compra-plan-servidor';
import { liberarCupoMatriculaUnaVez, primeraVezConPlan } from '@/lib/billing/matricula-online';
import { formatoMoneda } from '@/lib/moneda';
import { emitirTransferenciaAvisada } from '@/lib/notifications/emit';
import {
  MAX_NOTA, MENSAJE_COMPRA_YA_AVISADA, MENSAJE_SIN_DATOS, conceptoDeCompra, datosTransferenciaDeFila, idAvisoCompra,
  mensajeImporteCambio, rutaComprobante, totalDeCompra, validarComprobante, type CompraPorTransferencia,
} from '@/lib/transferencia/reglas';

export const dynamic = 'force-dynamic';

// ─────────────────────────────────────────────────────────────────────────────
// Comprar un pack o una cuota por transferencia — lado ALUMNA (la tienda de su app).
// Segunda etapa del pago por transferencia (5-dic-2026).
//
// Dos pasos, multipart:
//   · `accion=cotizar` → cuánto transferir. Lo decide `decidirCompraDePlan`, la MISMA
//     función que la compra con Mercado Pago (plan activo, preguntas del alta, clase de
//     prueba, prorrateo de la cuota, código, condiciones, importe mínimo) más la matrícula
//     de la primera vez. No guarda nada.
//   · `accion=avisar` (+ `totalVisto`, comprobante y nota) → «Ya transferí». Se vuelve a
//     decidir todo, se reserva la plaza de matrícula gratis si toca y, SOLO si el total es
//     el que vio, se guarda el aviso con la compra decidida. Si cambió, 409 con el nuevo.
//
// Esto NO entrega nada: el mostrador confirma en Cobros (`/api/cobros/transferencias`) y
// recién ahí se entrega el plan con `entregarPlanComprado`, con lo guardado acá.
// Solo con sesión (la socia sale del token) y sin clase: «pagar y reservar» sigue siendo
// con Mercado Pago, porque la plaza no puede esperar a que alguien mire el banco.
// ─────────────────────────────────────────────────────────────────────────────

const BUCKET = 'comprobantes-transferencia';

export async function POST(req: NextRequest) {
  const limitada = await enforceRateLimit(req, 'public-transferencia-compra', { max: 20, windowSeconds: 60 });
  if (limitada) return limitada;
  if (!req.headers.get('authorization')) return NextResponse.json({ error: 'Entrá con tu email para comprar.' }, { status: 401 });

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: 'Petición no válida' }, { status: 400 });
  const campo = (k: string) => { const v = form.get(k); return typeof v === 'string' ? v.trim() : ''; };
  const studioId = campo('studioId');
  const planId = campo('planId');
  const accion = campo('accion');
  if (!studioId || !planId || (accion !== 'cotizar' && accion !== 'avisar')) {
    return NextResponse.json({ error: 'Petición no válida' }, { status: 400 });
  }
  const codigoDescuento = campo('codigoDescuento') || null;
  const aceptaCondiciones = campo('aceptaCondiciones') === 'true';

  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: 'Servidor no configurado' }, { status: 503 });

  const { data: estudio, error: errEstudio } = await admin.from('studios')
    .select('transferencia_alias, transferencia_cbu, transferencia_titular, transferencia_banco').eq('id', studioId).maybeSingle();
  if (errEstudio) return errorInterno('public/transferencia/compra:estudio', errEstudio, 'No pudimos comprobar los datos de tu estudio. Probá en un momento.');
  if (!datosTransferenciaDeFila(estudio)) return NextResponse.json({ error: MENSAJE_SIN_DATOS }, { status: 409 });

  const decision = await decidirCompraDePlan(admin, req, { studioId, planId, codigoDescuento, aceptaCondiciones, sesionId: null, spotId: null, invitada: null });
  if (!decision.ok) {
    const { status, ...resto } = decision.rechazo;
    return NextResponse.json(resto, { status });
  }
  const c = decision.compra;
  const socioId = c.socioId;
  if (!socioId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const { data: viva, error: errViva } = await admin.from('transferencias_avisadas').select('id')
    .eq('studio_id', studioId).eq('socio_id', socioId).eq('plan_id', planId).eq('estado', 'PENDIENTE').limit(1).maybeSingle();
  if (errViva) return errorInterno('public/transferencia/compra:viva', errViva, 'No pudimos comprobar tus avisos. Probá en un momento.');
  if (viva) return NextResponse.json({ error: MENSAJE_COMPRA_YA_AVISADA, codigo: 'ya-avisada' }, { status: 409 });

  if (accion === 'cotizar') {
    // La matrícula sin reservar la plaza gratis: eso se hace al avisar (si la plaza la da gratis, el total baja y se avisa).
    const matricula = decision.matriculaCatalogo > 0 && await primeraVezConPlan(admin, studioId, socioId, c.email)
      ? Math.round(decision.matriculaCatalogo * 100) / 100 : 0;
    return NextResponse.json({
      importe: c.importePlan, matricula, total: totalDeCompra({ importePlan: c.importePlan, matricula }),
      descuento: c.descuento, codigoAplicado: c.codigoAplicado, cuotaFrase: c.cuotaFrase,
    });
  }

  // ── avisar ──
  const totalVisto = Number(campo('totalVisto'));
  const nota = campo('nota').slice(0, MAX_NOTA) || null;
  const archivo = form.get('comprobante');
  let extension: string | null = null;
  if (archivo instanceof File && archivo.size > 0) {
    const v = validarComprobante(archivo);
    if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
    extension = v.extension;
  }

  const avisoId = idAvisoCompra(Date.now(), Math.random().toString(36).slice(2, 8));
  const { matricula, cupoReservado } = await reservarMatriculaDeCompra(admin, {
    studioId, planId, socioId, email: c.email, matriculaCatalogo: decision.matriculaCatalogo,
  });
  const devolverCupo = async () => {
    if (!cupoReservado) return;
    try { await liberarCupoMatriculaUnaVez(admin, avisoId, planId, studioId); } catch (e) {
      Sentry.captureMessage('[transferencia] no se pudo devolver el lugar de matrícula de un aviso que no se guardó', {
        level: 'warning', tags: { area: 'cobros', tipo: 'transferencia' }, extra: { avisoId, studioId, error: String(e) },
      });
    }
  };
  const total = totalDeCompra({ importePlan: c.importePlan, matricula });
  if (!(Math.abs(total - totalVisto) < 0.005)) {
    await devolverCupo();
    return NextResponse.json({ error: mensajeImporteCambio(total, (n) => formatoMoneda(n)), codigo: 'importe-cambio', total }, { status: 409 });
  }

  const compra: CompraPorTransferencia = {
    planNombre: c.planNombre, importePlan: c.importePlan, matricula, cupoMatriculaReservado: cupoReservado,
    codigoDescuentoId: c.codigoDescuentoId, terminosHash: c.terminosHash, terminosAceptadosEn: new Date().toISOString(),
    cicloFin: c.cicloFin, cuotaTexto: c.cuotaTexto, email: c.email, conOferta: c.conOferta,
  };

  let ruta: string | null = null;
  if (extension && archivo instanceof File) {
    ruta = rutaComprobante(studioId, avisoId, extension);
    const { error: errSubir } = await admin.storage.from(BUCKET).upload(ruta, archivo, { contentType: archivo.type, upsert: false });
    if (errSubir) {
      await devolverCupo();
      Sentry.captureException(errSubir, { tags: { area: 'transferencia', paso: 'subir-comprobante' }, extra: { tipo: archivo.type, bytes: archivo.size } });
      return errorInterno('public/transferencia/compra:subir', errSubir, 'No pudimos guardar el comprobante. Probá de nuevo o avisá sin adjuntarlo.');
    }
  }

  const { error: errInsert } = await admin.from('transferencias_avisadas').insert({
    id: avisoId, studio_id: studioId, socio_id: socioId, recibo_id: null, plan_id: planId, compra,
    importe: total, comprobante_path: ruta, nota, estado: 'PENDIENTE',
  });
  if (errInsert) {
    await devolverCupo();
    if (ruta) await admin.storage.from(BUCKET).remove([ruta]).catch(() => undefined);
    if (errInsert.code === '23505') return NextResponse.json({ error: MENSAJE_COMPRA_YA_AVISADA, codigo: 'ya-avisada' }, { status: 409 });
    return errorInterno('public/transferencia/compra:guardar', errInsert, 'No pudimos guardar tu aviso. Probá de nuevo en un momento.');
  }

  await emitirTransferenciaAvisada(admin, { studioId, avisoId, reciboId: null, socioId, importe: total, concepto: conceptoDeCompra(compra) });
  return NextResponse.json({ ok: true, avisoId, total });
}
