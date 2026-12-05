// Débito automático de la cuota con Mercado Pago (fork de Argentina, 5-dic-2026). Reglas puras, sin red ni base de
// datos: las aplican `debito-cuota.ts` (servidor), la ruta de la alumna (`/api/public/debito-cuota`), el webhook y el
// barrido diario. Las prueba `node --test`.
//
// Cómo funciona:
//   · La alumna autoriza, desde Mi plan, una suscripción de Mercado Pago (preapproval) en la cuenta de SU estudio, por el
//     precio de su cuota y cada `periodicidad_meses` meses. Mercado Pago le cobra solo, con la tarjeta o el dinero que
//     elija en su cuenta.
//   · Centra NO deja de crear el recibo de renovación: lo sigue creando el cron de siempre el día después del
//     vencimiento. El cobro de Mercado Pago de ese mes lo da por cobrado con `confirmarCobroRecibo`, el mismo dueño que
//     un pago con Checkout Pro, así que la renovación, la factura y los avisos salen como siempre.
//   · El primer cobro se pide para el día siguiente al vencimiento (12:00 de Argentina), el mismo día que el cron crea el
//     recibo. Si ya debe la renovación, se cobra al autorizar.
//   · Nada optimista: el estado del débito se relee siempre de la API de Mercado Pago, y un cobro que no casa con lo que
//     se debe NO se aplica: se anota y se avisa para devolverlo a mano.

import { importeCoincide } from './referencia.ts';

export type EstadoDebito = 'pending' | 'authorized' | 'paused' | 'cancelled';
export const ESTADOS_DEBITO: readonly EstadoDebito[] = ['pending', 'authorized', 'paused', 'cancelled'];
/** Los que siguen vivos en Mercado Pago (pueden llegar a cobrar). */
export const ESTADOS_VIVOS: readonly EstadoDebito[] = ['pending', 'authorized', 'paused'];

/**
 * Días tras el vencimiento de la cuota durante los que la renovación la sigue cobrando el débito y no se ofrece pagarla
 * a mano. Mercado Pago reintenta un cobro rechazado hasta 4 veces en 10 días; se deja algo de margen.
 */
export const DIAS_REINTENTO_MP = 12;
/**
 * Un cobro del débito que llega sin recibo de renovación creado aún (antes que el cron) crea el recibo si la cuota vence
 * en estos días. Más lejos, es un cobro de más (la cuota ya está pagada) y no se aplica.
 */
export const DIAS_ADELANTO_COBRO = 5;
/**
 * Un cobro que llega ANTES del vencimiento (la cuota vence más allá de `DIAS_ADELANTO_COBRO`) se aplica como renovación
 * adelantada si la cuota vence dentro de este margen por cada mes del ciclo, menos `MARGEN_YA_PAGADA_DIAS`. Pasa
 * siempre tras congelar la cuota: descongelarla corre el vencimiento, pero Mercado Pago no deja mover el día de cobro
 * (`PUT /preapproval` no acepta `start_date`), así que a partir de ahí cobra unos días antes de cada vencimiento. Como la
 * renovación extiende desde el vencimiento (nunca desde hoy), pagar unos días antes no le quita ni le regala días.
 * Con el ciclo ya pagado, el vencimiento está a un ciclo entero o más: eso sí es un cobro de más.
 */
const DIAS_POR_MES_ADELANTO = 30;
const MARGEN_YA_PAGADA_DIAS = 10;
/** Hora (UTC) del primer cobro: las 12:00 de Argentina, después del cron de renovaciones (05:00). */
const HORA_PRIMER_COBRO_UTC = 'T15:00:00.000Z';

const DIA_MS = 24 * 60 * 60 * 1000;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

export function esEstadoDebito(s: unknown): s is EstadoDebito {
  return typeof s === 'string' && (ESTADOS_DEBITO as readonly string[]).includes(s);
}

function masDiasISO(dia: string, n: number): string {
  const d = new Date(`${dia.slice(0, 10)}T12:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function emailValido(email: unknown): email is string {
  return typeof email === 'string' && email.length <= 254 && EMAIL.test(email.trim());
}

// ── Alta ─────────────────────────────────────────────────────────────────────

export interface CuotaParaDebito {
  estado: string | null;
  bajaAlVencer: boolean;
  /** Tipo del plan (`planes_tarifa.tipo`): solo una cuota (MENSUAL) se debita. */
  tipoPlan: string | null;
  fechaFin: string | null;
  precio: number;
  periodicidadMeses: number | null;
}

export type DecisionAltaDebito =
  | { ok: true; importe: number; frecuenciaMeses: number }
  | { ok: false; status: number; error: string };

/**
 * ¿Puede activar el débito para esta cuota? `vivo` es el débito que ya tiene (releído de Mercado Pago), si lo hay.
 * `renovacionPendiente`: lo que debe de la renovación ahora mismo (el primer cobro la pagaría).
 */
export function decidirAltaDebito(p: {
  ofrecido: boolean;
  cuota: CuotaParaDebito | null;
  vivo: { estado: EstadoDebito } | null;
  renovacionPendiente: { importe: number } | null;
  email: unknown;
}): DecisionAltaDebito {
  if (!p.ofrecido) return { ok: false, status: 409, error: 'Tu estudio no ofrece el débito automático.' };
  const c = p.cuota;
  if (!c) return { ok: false, status: 404, error: 'No encontramos tu cuota.' };
  if (c.tipoPlan !== 'MENSUAL') return { ok: false, status: 409, error: 'El débito automático es solo para cuotas, no para packs.' };
  if (c.estado !== 'ACTIVA') return { ok: false, status: 409, error: 'Tu cuota no está activa. Hablá con tu estudio.' };
  if (c.bajaAlVencer) return { ok: false, status: 409, error: 'Tu cuota se da de baja al vencer: no hace falta el débito.' };
  if (p.vivo?.estado === 'authorized' || p.vivo?.estado === 'paused') {
    return { ok: false, status: 409, error: 'Ya tenés el débito automático activado.' };
  }
  if (!(Number.isFinite(c.precio) && c.precio > 0)) {
    return { ok: false, status: 409, error: 'Tu cuota no tiene un precio que se pueda debitar. Hablá con tu estudio.' };
  }
  // El primer cobro paga la renovación que debe: si no es el precio de la cuota (una parte proporcional, un precio
  // viejo), el cobro no casaría. Que la pague primero a mano.
  if (p.renovacionPendiente && !importeCoincide(p.renovacionPendiente.importe, c.precio)) {
    return { ok: false, status: 409, error: 'Primero pagá la cuota que debés desde Recibos; después activá el débito.' };
  }
  if (!emailValido(p.email)) {
    return { ok: false, status: 400, error: 'Escribí el correo de tu cuenta de Mercado Pago.' };
  }
  const meses = Number(c.periodicidadMeses) || 1;
  return { ok: true, importe: Math.round(c.precio * 100) / 100, frecuenciaMeses: Math.min(12, Math.max(1, Math.round(meses))) };
}

/**
 * Cuándo cobra Mercado Pago la primera vez: el día siguiente al vencimiento de la cuota, a las 12:00 de Argentina. `null`
 * = en cuanto lo autorice (Mercado Pago cobra al rato): si ya debe la renovación, sin fecha de fin, o si ese día ya pasó.
 */
export function inicioDelDebito(p: { fechaFin: string | null; hayRenovacionPendiente: boolean; ahora: Date }): string | null {
  if (p.hayRenovacionPendiente || !p.fechaFin) return null;
  const inicio = `${masDiasISO(p.fechaFin, 1)}${HORA_PRIMER_COBRO_UTC}`;
  // Con menos de una hora por delante, Mercado Pago lo rechaza o lo cobra igual al momento: mejor sin fecha.
  return Date.parse(inicio) > p.ahora.getTime() + 60 * 60 * 1000 ? inicio : null;
}

export interface DatosPreapprovalDebito {
  referencia: string;
  nombreEstudio: string;
  nombrePlan: string;
  importe: number;
  moneda: string;
  frecuenciaMeses: number;
  email: string;
  backUrl: string;
  inicio: string | null;
}

/** El cuerpo de `POST /preapproval` en la cuenta del estudio: sin plan asociado, a autorizar en Mercado Pago. */
export function cuerpoPreapprovalDebito(d: DatosPreapprovalDebito) {
  return {
    reason: `${d.nombreEstudio} · ${d.nombrePlan}`.slice(0, 250),
    external_reference: d.referencia,
    payer_email: d.email.trim(),
    back_url: d.backUrl,
    status: 'pending',
    auto_recurring: {
      frequency: d.frecuenciaMeses,
      frequency_type: 'months',
      transaction_amount: d.importe,
      currency_id: d.moneda,
      ...(d.inicio ? { start_date: d.inicio } : {}),
    },
  };
}

// ── Cada cobro ───────────────────────────────────────────────────────────────

export interface ReciboRenovacion {
  id: string;
  estado: string;
  importe: number | string;
  fecha_vencimiento?: string | null;
}

export type DecisionCobroDebito =
  /** No aprobado (pendiente, rechazado, en proceso): se anota y no se toca nada. */
  | { accion: 'pendiente' }
  | { accion: 'confirmar'; reciboId: string }
  /**
   * No hay recibo de renovación todavía (el cobro llegó antes que el cron, o antes del vencimiento tras una pausa): se
   * crea con este id e importe y se confirma.
   */
  | { accion: 'crear'; importe: number; reciboId: string }
  /** Cobrado pero no se aplica: hay que revisarlo y devolverlo en Mercado Pago. */
  | { accion: 'rechazar'; detalle: string }
  | { accion: 'sobrante'; detalle: string };

/**
 * Qué hacer con un cobro del débito. `recibos`: las renovaciones de esa cuota que se deben (PENDIENTE o FALLIDO), de
 * la más vieja a la más nueva.
 */
export function decidirCobroDebito(p: {
  pago: { status: string; currency_id: string; transaction_amount: number };
  moneda: string;
  cuota: { id: string; estado: string | null; fechaFin: string | null; precio: number; frecuenciaMeses?: number | null } | null;
  recibos: readonly ReciboRenovacion[];
  hoy: string;
}): DecisionCobroDebito {
  const { pago } = p;
  if (pago.status !== 'approved') return { accion: 'pendiente' };
  if (pago.currency_id !== p.moneda) return { accion: 'rechazar', detalle: `cobrado en ${pago.currency_id}, la cuota es en ${p.moneda}` };
  if (!p.cuota) return { accion: 'rechazar', detalle: 'la cuota del débito ya no existe' };
  // En pausa no se cobra (la misma regla que el pago en la app): el barrido pausa el débito.
  if (p.cuota.estado === 'PAUSADA') return { accion: 'rechazar', detalle: 'la cuota está en pausa' };

  const casa = p.recibos.find((r) => importeCoincide(pago.transaction_amount, Number(r.importe)));
  if (casa) return { accion: 'confirmar', reciboId: casa.id };
  if (p.recibos.length > 0) {
    return { accion: 'rechazar', detalle: `cobrado ${pago.transaction_amount}, la renovación pendiente es de ${Number(p.recibos[0].importe)}` };
  }
  if (p.cuota.estado !== 'ACTIVA') return { accion: 'rechazar', detalle: `la cuota está ${String(p.cuota.estado ?? 'sin estado').toLowerCase()}` };
  if (!importeCoincide(pago.transaction_amount, p.cuota.precio)) {
    return { accion: 'rechazar', detalle: `cobrado ${pago.transaction_amount}, la cuota cuesta ${p.cuota.precio}` };
  }
  const fin = p.cuota.fechaFin?.slice(0, 10) ?? null;
  if (!fin) return { accion: 'sobrante', detalle: 'la cuota no tiene vencimiento: posible cobro de más' };
  const meses = Math.min(12, Math.max(1, Math.round(Number(p.cuota.frecuenciaMeses) || 1)));
  const tope = masDiasISO(p.hoy, Math.max(DIAS_ADELANTO_COBRO, meses * DIAS_POR_MES_ADELANTO - MARGEN_YA_PAGADA_DIAS));
  if (fin > tope) return { accion: 'sobrante', detalle: `la cuota está pagada hasta ${fin}: posible cobro de más` };
  return { accion: 'crear', importe: p.cuota.precio, reciboId: idReciboDebito(p.cuota.id, fin, p.hoy) };
}

/**
 * El id del recibo que crea un cobro del débito. Vencida (el cobro llegó antes que el cron de renovaciones): el MISMO id
 * que el cron (`rec-renov-<cuota>-<mes>`), para que choquen por clave y no salgan dos. Antes del vencimiento (cobro
 * adelantado): uno por vencimiento (`rec-renov-<cuota>-<yyyy-mm-dd>`), porque el del mes puede ser el de la renovación
 * anterior, ya cobrada (tras una pausa, dos vencimientos caen en el mismo mes).
 */
export function idReciboDebito(suscripcionId: string, fechaFin: string, hoy: string): string {
  const fin = fechaFin.slice(0, 10);
  return fin < hoy ? `rec-renov-${suscripcionId}-${hoy.slice(0, 7)}` : `rec-renov-${suscripcionId}-${fin}`;
}

// ── Lo que ve la alumna ──────────────────────────────────────────────────────

/** Lo que contesta `/api/public/debito-cuota` a la app. */
export type EstadoDebitoAlumna =
  | { ofrecido: false }
  | {
    ofrecido: true;
    estado: 'sin' | 'pendiente' | 'activo' | 'pausado';
    /** Para terminar de autorizar uno pendiente. */
    url: string | null;
    importe: number | null;
    /** Por qué no se puede activar ahora (cuota en pausa, bono…). `null` = se puede. */
    noDisponible: string | null;
  };

/**
 * ¿La renovación de este recibo la va a cobrar el débito? Solo si es una renovación PENDIENTE de una cuota con débito
 * autorizado y no pasó la ventana de reintentos de Mercado Pago desde el vencimiento. Pasada esa ventana, el cobro no
 * salió: lo paga ella como siempre.
 */
export function loCobraElDebito(
  r: { estado: string; es_renovacion?: boolean | null; suscripcion_id?: string | null; fecha_vencimiento?: string | null },
  debitos: ReadonlySet<string> | undefined,
  hoy: string,
): boolean {
  if (!debitos || r.es_renovacion !== true || !r.suscripcion_id || r.estado !== 'PENDIENTE') return false;
  if (!debitos.has(r.suscripcion_id)) return false;
  if (!r.fecha_vencimiento) return true;
  return hoy <= masDiasISO(r.fecha_vencimiento, DIAS_REINTENTO_MP);
}

/** Último día en que Mercado Pago puede cobrar todavía la renovación de este vencimiento (sus reintentos). */
export function finReintentosDebito(fechaVencimiento: string | null | undefined): string | null {
  return fechaVencimiento ? masDiasISO(fechaVencimiento, DIAS_REINTENTO_MP) : null;
}

/** Lo que se le dice al mostrador cuando intenta cobrar a mano una renovación que cobra el débito. */
export function mensajeLoCobraElDebito(hasta: string | null): string {
  const fecha = hasta ? ` hasta el ${hasta.slice(8, 10)}/${hasta.slice(5, 7)}` : '';
  return `Esta renovación la cobra el débito automático de Mercado Pago de la alumna (Mercado Pago reintenta${fecha}). `
    + 'Si la cobrás acá, se le cobraría dos veces. Si quiere pagarla de otra forma, que primero dé de baja el débito en Mi plan de su app.';
}

// ── Barrido diario ───────────────────────────────────────────────────────────

export type AccionBarrido =
  | { accion: 'nada' }
  | { accion: 'cancelar'; motivo: string }
  | { accion: 'pausar' }
  | { accion: 'reanudar' }
  | { accion: 'importe'; importe: number };

/**
 * Qué hacer con un débito vivo según su cuota. `estado` es el de Mercado Pago (releído). `socia`: si sigue de alta.
 * `precio`: lo que cuesta hoy su plan (el estudio lo pudo subir; el aviso a la alumna sale 7 días antes).
 */
export function decidirBarridoDebito(p: {
  estado: EstadoDebito;
  importe: number;
  cuota: { estado: string | null; bajaAlVencer: boolean; tipoPlan: string | null; precio: number } | null;
  socia: { deAlta: boolean } | null;
}): AccionBarrido {
  if (p.estado === 'cancelled') return { accion: 'nada' };
  if (!p.socia?.deAlta) return { accion: 'cancelar', motivo: 'la alumna ya no está de alta' };
  const c = p.cuota;
  if (!c) return { accion: 'cancelar', motivo: 'la cuota ya no existe' };
  if (c.estado === 'CANCELADA' || c.estado === 'EXPIRADA') return { accion: 'cancelar', motivo: 'la cuota terminó' };
  if (c.bajaAlVencer) return { accion: 'cancelar', motivo: 'la cuota se da de baja al vencer' };
  if (c.tipoPlan !== 'MENSUAL') return { accion: 'cancelar', motivo: 'el plan ya no es una cuota' };
  // Uno sin autorizar no cobra: se deja como está (la alumna puede autorizarlo o pedir otro).
  if (p.estado === 'pending') return { accion: 'nada' };
  if (c.estado === 'PAUSADA') return p.estado === 'authorized' ? { accion: 'pausar' } : { accion: 'nada' };
  if (c.estado !== 'ACTIVA') return { accion: 'cancelar', motivo: `la cuota está ${String(c.estado ?? 'sin estado').toLowerCase()}` };
  if (p.estado === 'paused') return { accion: 'reanudar' };
  if (Number.isFinite(c.precio) && c.precio > 0 && !importeCoincide(p.importe, c.precio)) return { accion: 'importe', importe: c.precio };
  return { accion: 'nada' };
}

/** ¿Vence el ciclo de cobro de Mercado Pago lejos de la cuota? Solo para avisar (no se corrige solo). */
export function desfaseDias(proximoCobro: string | null | undefined, fechaFin: string | null | undefined): number | null {
  if (!proximoCobro || !fechaFin) return null;
  const a = Date.parse(proximoCobro);
  const b = Date.parse(`${fechaFin.slice(0, 10)}T12:00:00.000Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.round((a - b) / DIA_MS);
}
