import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { verificarSesionStaff } from '@/lib/auth-server';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { puedeMoverDinero } from '@/lib/permisos-reglas';
import { enforceRateLimit } from '@/lib/rate-limit';
import { errorInterno } from '@/lib/errores-servidor';
import { hoyEnEstudio } from '@/lib/utils';
import { confirmarCobro } from '@/lib/billing/confirmar-cobro';
import { facturaIdManual } from '@/lib/billing/cobro-confirmado-reglas';
import { esReciboCobrable } from '@/lib/billing/deuda-recibo';
import { anotarCobroMarcadoAMano, leerReciboAntesDeCobrar } from '@/lib/auditoria/cobro-manual';
import { penalizacionesDeLosRecibos } from '@/lib/cobros/marcar-cobrado';
import {
  bloqueadosPorPenalizacion, preparadorDeStripe, soltarPagosEnMarchaAntesDeCobrar,
} from '@/lib/cobros/antes-de-cobrar-a-mano-servidor';
import { recibosQueCobraElDebito } from '@/lib/mercadopago/debito-cuota-lectura';
import { mensajeLoCobraElDebito } from '@/lib/mercadopago/debito-cuota-reglas';
import { emitirTransferenciaRechazada } from '@/lib/notifications/emit';
import { MAX_MOTIVO_RECHAZO, textoRechazo, type TransferenciaPorConfirmar } from '@/lib/transferencia/reglas';

export const dynamic = 'force-dynamic';

// ─────────────────────────────────────────────────────────────────────────────
// Transferencias por confirmar — lado MOSTRADOR (Cobros › Quién me debe).
//
// GET: los avisos «ya transferí» PENDIENTES del estudio de la sesión, con el
// comprobante por URL firmada (el bucket no deja leer a nadie más).
//
// POST { id, accion: 'confirmar' | 'rechazar' | 'descartar', motivo? }:
//   · confirmar → el recibo se cobra por el dueño único de «recibo cobrado»
//     (`confirmarCobro`, origen `manual`, método TRANSFERENCIA), con las MISMAS
//     guardas que «Marcar cobrado» uno a uno (débito automático, penalización sin
//     decidir, pago online o del datáfono en marcha) y su apunte en el libro. Recién
//     con el cobro aplicado (o ya cobrado) el aviso pasa a CONFIRMADA. La alumna
//     recibe el «Pago recibido» de siempre (`avisarSocia`).
//   · rechazar → RECHAZADA con su motivo y aviso a la alumna: el recibo vuelve a
//     poder pagarse.
//   · descartar → el recibo ya no se debe (se cobró por otro lado o se anuló): el
//     aviso sale de la lista como ANULADA, sin tocar el recibo.
// Solo quien puede mover dinero (propietaria y recepción).
// ─────────────────────────────────────────────────────────────────────────────

const BUCKET = 'comprobantes-transferencia';
const CADUCIDAD_URL_SEGUNDOS = 600;


async function acceso(req: NextRequest) {
  const sesion = await verificarSesionStaff(req);
  if (!sesion) return { error: NextResponse.json({ error: 'No autorizado' }, { status: 401 }) };
  if (!puedeMoverDinero(sesion.rol)) {
    return { error: NextResponse.json({ error: 'Tu rol no puede registrar cobros' }, { status: 403 }) };
  }
  const admin = getSupabaseAdmin();
  if (!admin) return { error: NextResponse.json({ error: 'Servidor no configurado' }, { status: 503 }) };
  return { sesion, admin };
}

export async function GET(req: NextRequest) {
  const a = await acceso(req);
  if ('error' in a) return a.error;
  const { sesion, admin } = a;

  const { data: avisos, error } = await admin.from('transferencias_avisadas')
    .select('id, recibo_id, socio_id, importe, nota, comprobante_path, creado_en')
    .eq('studio_id', sesion.studioId).eq('estado', 'PENDIENTE')
    .order('creado_en', { ascending: true }).limit(100);
  if (error) return errorInterno('cobros/transferencias:GET', error, 'No se pudieron leer las transferencias por confirmar.');
  const filas = (avisos ?? []) as { id: string; recibo_id: string; socio_id: string; importe: number; nota: string | null; comprobante_path: string | null; creado_en: string }[];
  if (filas.length === 0) return NextResponse.json({ transferencias: [] });

  const reciboIds = [...new Set(filas.map(f => f.recibo_id))];
  const socioIds = [...new Set(filas.map(f => f.socio_id))];
  const rutas = filas.map(f => f.comprobante_path).filter((r): r is string => !!r);
  const [recibosRes, sociosRes, firmadasRes] = await Promise.all([
    admin.from('recibos').select('id, concepto, estado, importe, importe_devuelto, reembolso_stripe_id, reembolso_solicitado_en')
      .eq('studio_id', sesion.studioId).in('id', reciboIds),
    admin.from('socios').select('id, nombre, apellidos').eq('studio_id', sesion.studioId).in('id', socioIds),
    rutas.length > 0 ? admin.storage.from(BUCKET).createSignedUrls(rutas, CADUCIDAD_URL_SEGUNDOS) : Promise.resolve({ data: [], error: null }),
  ]);
  if (recibosRes.error || sociosRes.error) {
    return errorInterno('cobros/transferencias:GET:datos', recibosRes.error ?? sociosRes.error, 'No se pudieron leer las transferencias por confirmar.');
  }
  const recibos = new Map(((recibosRes.data ?? []) as Record<string, unknown>[]).map(r => [r.id as string, r]));
  const socios = new Map(((sociosRes.data ?? []) as { id: string; nombre: string | null; apellidos: string | null }[]).map(s => [s.id, s]));
  // createSignedUrls devuelve un resultado por ruta EN EL MISMO ORDEN que se pidió.
  const url = new Map<string, string>();
  ((firmadasRes.data ?? []) as { signedUrl?: string | null }[]).forEach((f, i) => { if (f?.signedUrl) url.set(rutas[i], f.signedUrl); });

  const transferencias: TransferenciaPorConfirmar[] = filas.map(f => {
    const r = recibos.get(f.recibo_id);
    const s = socios.get(f.socio_id);
    const debe = !!r && esReciboCobrable({
      estado: r.estado as string, importe: Number(r.importe ?? 0), importe_devuelto: Number(r.importe_devuelto ?? 0),
      reembolso_stripe_id: (r.reembolso_stripe_id as string | null) ?? null, reembolso_solicitado_en: (r.reembolso_solicitado_en as string | null) ?? null,
    });
    return {
      id: f.id, reciboId: f.recibo_id, socioId: f.socio_id,
      socia: `${s?.nombre ?? ''} ${s?.apellidos ?? ''}`.trim() || 'Cliente',
      concepto: (r?.concepto as string | null) ?? 'Recibo',
      importe: Number(f.importe), nota: f.nota, creadoEn: f.creado_en,
      comprobanteUrl: f.comprobante_path ? url.get(f.comprobante_path) ?? null : null,
      comprobantePdf: !!f.comprobante_path?.endsWith('.pdf'),
      yaNoSeDebe: !debe,
    };
  });
  return NextResponse.json({ transferencias });
}

export async function POST(req: NextRequest) {
  const a = await acceso(req);
  if ('error' in a) return a.error;
  const { sesion, admin } = a;
  const limitado = await enforceRateLimit(req, 'cobros-transferencias', { max: 60, windowSeconds: 60 }, sesion.userId);
  if (limitado) return limitado;

  const cuerpo = await req.json().catch(() => null) as { id?: unknown; accion?: unknown; motivo?: unknown } | null;
  const id = typeof cuerpo?.id === 'string' ? cuerpo.id : '';
  const accion = cuerpo?.accion;
  if (!id || (accion !== 'confirmar' && accion !== 'rechazar' && accion !== 'descartar')) {
    return NextResponse.json({ error: 'Petición no válida' }, { status: 400 });
  }

  const { data: aviso, error: errAviso } = await admin.from('transferencias_avisadas')
    .select('id, recibo_id, socio_id, estado').eq('id', id).eq('studio_id', sesion.studioId).maybeSingle();
  if (errAviso) return errorInterno('cobros/transferencias:leer', errAviso, 'No se pudo leer el aviso. Intentalo otra vez.');
  if (!aviso) return NextResponse.json({ error: 'Ese aviso no existe' }, { status: 404 });
  if (aviso.estado !== 'PENDIENTE') return NextResponse.json({ error: 'Este aviso ya se resolvió.', yaResuelto: true }, { status: 409 });
  const reciboId = aviso.recibo_id as string;
  const socioId = aviso.socio_id as string;

  /** Cierra el aviso SOLO si sigue pendiente (dos personas a la vez: gana una). */
  const cerrar = async (estado: 'CONFIRMADA' | 'RECHAZADA' | 'ANULADA', motivo: string | null = null) => {
    const { data, error } = await admin.from('transferencias_avisadas').update({
      estado, motivo_rechazo: motivo, resuelto_en: new Date().toISOString(), resuelto_por: sesion.userId, resuelto_por_nombre: sesion.nombre,
    }).eq('id', id).eq('studio_id', sesion.studioId).eq('estado', 'PENDIENTE').select('id');
    return { ok: !error, cambio: (data ?? []).length > 0, error };
  };

  if (accion === 'rechazar') {
    const motivo = typeof cuerpo?.motivo === 'string' ? cuerpo.motivo.trim().slice(0, MAX_MOTIVO_RECHAZO) || null : null;
    const r = await cerrar('RECHAZADA', motivo);
    if (!r.ok) return errorInterno('cobros/transferencias:rechazar', r.error, 'No se pudo guardar. Intentalo otra vez.');
    if (!r.cambio) return NextResponse.json({ error: 'Este aviso ya se resolvió.', yaResuelto: true }, { status: 409 });
    await emitirTransferenciaRechazada(admin, { studioId: sesion.studioId, avisoId: id, reciboId, socioId, respuesta: textoRechazo(motivo) });
    return NextResponse.json({ ok: true, estado: 'RECHAZADA' });
  }

  if (accion === 'descartar') {
    // Solo si el recibo ya no se debe: un aviso de algo que sigue debiéndose se confirma o se rechaza.
    const { data: recibo, error: errRec } = await admin.from('recibos')
      .select('estado, importe, importe_devuelto, reembolso_stripe_id, reembolso_solicitado_en')
      .eq('id', reciboId).eq('studio_id', sesion.studioId).maybeSingle();
    if (errRec) return errorInterno('cobros/transferencias:descartar', errRec, 'No se pudo comprobar el recibo. Intentalo otra vez.');
    if (recibo && esReciboCobrable({
      estado: recibo.estado as string, importe: Number(recibo.importe ?? 0), importe_devuelto: Number(recibo.importe_devuelto ?? 0),
      reembolso_stripe_id: (recibo.reembolso_stripe_id as string | null) ?? null, reembolso_solicitado_en: (recibo.reembolso_solicitado_en as string | null) ?? null,
    })) {
      return NextResponse.json({ error: 'Ese recibo todavía se debe: confirmá la transferencia o rechazala.' }, { status: 409 });
    }
    const r = await cerrar('ANULADA');
    if (!r.ok) return errorInterno('cobros/transferencias:descartar', r.error, 'No se pudo guardar. Intentalo otra vez.');
    return NextResponse.json({ ok: true, estado: 'ANULADA' });
  }

  // ── confirmar: las mismas guardas que «Marcar cobrado» de un recibo suelto ──
  const antes = await leerReciboAntesDeCobrar(admin, sesion.studioId, reciboId);
  const delDebito = await recibosQueCobraElDebito(admin, sesion.studioId, [reciboId], hoyEnEstudio());
  if (delDebito.has(reciboId)) {
    return NextResponse.json({ error: mensajeLoCobraElDebito(delDebito.get(reciboId) ?? null) }, { status: 409 });
  }
  if (penalizacionesDeLosRecibos([reciboId]).length > 0
    && (await bloqueadosPorPenalizacion(admin, sesion.studioId, [reciboId])).has(reciboId)) {
    return NextResponse.json({ error: 'Es el recibo de una penalización que ya no se cobra: rechazá el aviso y devolvé la transferencia.' }, { status: 409 });
  }
  const enMarcha = await soltarPagosEnMarchaAntesDeCobrar(admin, { studioId: sesion.studioId, reciboId }, preparadorDeStripe(admin, sesion.studioId));
  if (!enMarcha.ok) return NextResponse.json({ error: enMarcha.mensaje }, { status: 409 });

  let resultado;
  try {
    resultado = await confirmarCobro(admin, {
      studioId: sesion.studioId,
      reciboId,
      metodo: 'TRANSFERENCIA',
      origen: 'manual',
      sinCobroDeMostrador: true,
      checkoutLeido: enMarcha.checkoutLeido ?? null,
      paymentIntentId: null,
      avisarSocia: true,
      facturaId: facturaIdManual(reciboId),
      actor: { userId: sesion.userId, nombre: sesion.nombre },
    });
  } catch (e) {
    Sentry.captureException(e instanceof Error ? e : new Error('Excepción confirmando una transferencia'), {
      tags: { area: 'cobros', tipo: 'transferencia' }, extra: { reciboId, studioId: sesion.studioId },
    });
    return NextResponse.json({ error: 'No se pudo registrar el cobro. Intentalo otra vez.' }, { status: 500 });
  }

  if (!resultado.ok) {
    if (resultado.codigo === 'PERSISTENCIA') {
      Sentry.captureMessage('[cobros] confirmar transferencia: no se pudo escribir el cobro', {
        level: 'error', tags: { area: 'cobros', tipo: 'transferencia' }, extra: { reciboId, studioId: sesion.studioId, error: resultado.error },
      });
    }
    return NextResponse.json({ error: resultado.error }, { status: resultado.codigo === 'NO_ENCONTRADO' ? 404 : resultado.codigo === 'PERSISTENCIA' ? 500 : 409 });
  }
  if (resultado.transicion === 'aplicada') {
    await anotarCobroMarcadoAMano(admin, { sesion, reciboId, antes });
  }
  // `ya_estaba`: el recibo ya figuraba cobrado (otra persona lo confirmó a la vez, o se cobró por otro lado). Se
  // cierra igual: no queda nada por cobrar, y si la plata entró dos veces se devuelve desde la ficha.
  const cierre = await cerrar('CONFIRMADA');
  if (!cierre.ok) {
    Sentry.captureMessage('[cobros] transferencia cobrada pero el aviso no se pudo cerrar', {
      level: 'warning', tags: { area: 'cobros', tipo: 'transferencia' }, extra: { avisoId: id, studioId: sesion.studioId },
    });
  }
  return NextResponse.json({
    ok: true, estado: 'CONFIRMADA', transicion: resultado.transicion,
    ...(resultado.renovacionFallida ? { aviso: 'Se cobró, pero no se pudo renovar su plan: revisalo en su ficha.' } : {}),
  });
}
