// Cobrar en la Caja con el QR de Mercado Pago (fork de Argentina, 18-dic-2026).
//
// La Caja crea una «order» de tipo QR en la cuenta de Mercado Pago del estudio
// (API de Orders, `POST /v1/orders`), enseña el código en la pantalla y la alumna
// lo escanea con la app de Mercado Pago o la de su banco. Quien dice si entró el
// dinero es SIEMPRE Mercado Pago (`GET /v1/orders/{id}`): esta pantalla no tiene
// ningún botón «ya pagó» (ver lib/pos/terminal.ts, `esAutoritativo`).
//
// Lo que se guarda en la venta (`ventas_pos.stripe_payment_intent_id`, la columna
// de «el cobro en vuelo» de todos los proveedores) es `mp:<id de la order>`.
//
// Una order QR necesita una «caja» (POS) de Mercado Pago a la que colgarse
// (`config.qr.external_pos_id`). Centra crea una por estudio, con un id fijo
// derivado del estudio (`cajaExternaDelEstudio`), al activar el QR en Apps e
// integraciones › Mercado Pago, y la guarda en `studios.mp_qr_caja`.
//
// Sin `server-only` ni alias ni módulos de Node: lo importa también la pantalla de
// la Caja (ESPERA_QR_MS) y se prueba con node --test (qr-caja.test.ts).
// Docs: https://www.mercadopago.com.ar/developers/es/docs/qr-code/payment-processing

import type { ConsultaCobro } from '../pos/consulta-stripe.ts';

/** Prefijo de la referencia de un cobro QR de Mercado Pago guardada en la venta. */
export const PREFIJO_MP = 'mp:';

/**
 * Cuánto vive el QR. Lo que tarda alguien en sacar el celular, abrir la app y
 * pagar, con margen. Pasado ese tiempo Mercado Pago lo da por vencido (`expired`)
 * y ya no se puede pagar: la venta se anula sola y no hay doble cobro posible.
 */
export const MINUTOS_QR = 5;

/** La espera en la pantalla de la Caja: un poco más que la vida del QR, para ver su final. */
export const ESPERA_QR_MS = (MINUTOS_QR * 60 + 30) * 1000;

export function referenciaMp(orderId: string): string {
  return `${PREFIJO_MP}${orderId}`;
}

/** El id de la order de una referencia `mp:`; null si no es de Mercado Pago. */
export function leerReferenciaMp(ref: string | null | undefined): string | null {
  if (!ref || !ref.startsWith(PREFIJO_MP)) return null;
  const id = ref.slice(PREFIJO_MP.length);
  return /^[A-Za-z0-9_-]{1,80}$/.test(id) ? id : null;
}

/**
 * La caja de Mercado Pago del estudio: letras y números, hasta 40 (lo que admite
 * `external_id` de `/v2/pos`). Fija por estudio: activar dos veces no crea otra.
 */
export function cajaExternaDelEstudio(studioId: string): string {
  const legible = studioId.replace(/[^A-Za-z0-9]/g, '').slice(0, 18).toUpperCase();
  // Dos FNV-1a de 32 bits: el id limpio puede chocar (se quitan guiones), el hash no.
  // Importa con la cuenta del .env, que comparten varios estudios.
  let a = 0x811c9dc5;
  let b = 0x01000193 ^ 0x5bd1e995;
  for (let i = 0; i < studioId.length; i++) {
    const c = studioId.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c, 0x01000193) >>> 0;
    b = (b ^ (b >>> 13)) >>> 0;
  }
  const hex = (n: number) => n.toString(16).padStart(8, '0').toUpperCase();
  return `CENTRA${legible}${hex(a)}${hex(b)}`;
}

/** ¿Es un `external_id` de caja que puede venir de la base? */
export function esCajaExternaValida(v: unknown): v is string {
  return typeof v === 'string' && /^[A-Za-z0-9]{1,40}$/.test(v);
}

/**
 * `external_reference` de la order: dice de QUÉ venta es. Vuelve en la consulta y
 * es lo que demuestra que una order cobró ESTA venta y no otra del mismo importe.
 * Máximo 64 caracteres: letras, números, `-` y `_`.
 */
export function referenciaExternaDeVenta(ventaId: string): string {
  return `venta-${ventaId}`.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 64);
}

/** La venta de un `external_reference` que armamos nosotros; null si no lo es. */
export function ventaDeReferenciaExterna(ref: string | null | undefined): string | null {
  if (!ref || !ref.startsWith('venta-')) return null;
  return ref.slice('venta-'.length) || null;
}

/** Centavos → el texto con dos decimales que pide la API de Orders («1500.00»). */
export function importeOrden(centimos: number): string {
  if (!Number.isInteger(centimos) || centimos <= 0) throw new Error('importe no válido');
  return (centimos / 100).toFixed(2);
}

/** «1500.00» (o un número) → centavos; null si no se entiende. */
export function centimosDeImporte(v: unknown): number | null {
  const n = typeof v === 'string' ? Number(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}

export interface CuerpoOrdenQr {
  type: 'qr';
  external_reference: string;
  total_amount: string;
  description: string;
  expiration_time: string;
  config: { qr: { external_pos_id: string; mode: 'dynamic' } };
  transactions: { payments: { amount: string }[] };
}

/** La order QR de una venta de la Caja. El concepto va sin datos personales (lo pide Mercado Pago). */
export function cuerpoOrdenQr(p: { ventaId: string; importeCentimos: number; concepto: string; cajaExterna: string }): CuerpoOrdenQr {
  const importe = importeOrden(p.importeCentimos);
  return {
    type: 'qr',
    external_reference: referenciaExternaDeVenta(p.ventaId),
    total_amount: importe,
    description: p.concepto.slice(0, 150),
    expiration_time: `PT${MINUTOS_QR}M`,
    config: { qr: { external_pos_id: p.cajaExterna, mode: 'dynamic' } },
    transactions: { payments: [{ amount: importe }] },
  };
}

/** Lo que nos importa de una order (`POST`/`GET /v1/orders`). */
export interface OrdenMercadoPago {
  id: string;
  status?: string | null;
  status_detail?: string | null;
  external_reference?: string | null;
  total_amount?: string | null;
  total_paid_amount?: string | null;
  currency?: string | null;
  type_response?: { qr_data?: string | null } | null;
  transactions?: { payments?: { id?: string; status?: string | null; amount?: string | null; paid_amount?: string | null }[] } | null;
}

/** Lo que cobró de verdad: `total_paid_amount`, o la suma de lo pagado en sus transacciones. */
function centimosCobrados(o: OrdenMercadoPago): number | null {
  const total = centimosDeImporte(o.total_paid_amount);
  if (total !== null && total > 0) return total;
  const pagos = o.transactions?.payments ?? [];
  let suma = 0;
  let alguno = false;
  for (const p of pagos) {
    const c = centimosDeImporte(p.paid_amount);
    if (c !== null) { suma += c; alguno = true; }
  }
  return alguno && suma > 0 ? suma : null;
}

/**
 * La order, en el idioma de la Caja. Un estado que no conocemos NUNCA se lee como
 * cobrado: se sigue preguntando (PROCESANDO).
 *
 * `metadata.ventaId` sale de su `external_reference`: quien cierra la venta tiene
 * que comprobar que es la suya antes de darla por cobrada.
 */
export function consultaDesdeOrden(o: OrdenMercadoPago): ConsultaCobro {
  const ventaId = ventaDeReferenciaExterna(o.external_reference);
  const metadata: Record<string, string> = ventaId ? { ventaId } : {};
  const status = (o.status ?? '').toLowerCase();
  switch (status) {
    case 'processed': {
      const importeCentimos = centimosCobrados(o);
      // Procesada sin importe cobrado no es un cobro que podamos cuadrar: se sigue mirando.
      if (importeCentimos === null) return { estado: 'PROCESANDO', metadata };
      return { estado: 'PAGADO', importeCentimos, metadata };
    }
    case 'created':
      return { estado: 'PENDIENTE', metadata };
    case 'at_terminal':
    case 'action_required':
      return { estado: 'PROCESANDO', metadata };
    case 'expired':
      return { estado: 'EXPIRADO', metadata, error: 'El QR venció sin que se pagara. No se cobró nada.' };
    case 'canceled':
    case 'cancelled':
      return { estado: 'CANCELADO', metadata, error: 'Se canceló el QR. No se cobró nada.' };
    case 'failed':
      return { estado: 'RECHAZADO', metadata, error: 'Mercado Pago rechazó el pago. No se cobró nada.' };
    case 'refunded':
      return { estado: 'CANCELADO', metadata, error: 'El pago se devolvió en Mercado Pago. No quedó nada cobrado.' };
    default:
      return { estado: 'PROCESANDO', metadata };
  }
}

/** ¿Se puede todavía cancelar? Mercado Pago solo deja con la order en `created`. */
export function ordenCancelable(o: Pick<OrdenMercadoPago, 'status'>): boolean {
  return (o.status ?? '').toLowerCase() === 'created';
}

/**
 * ¿Dice Mercado Pago que esta order es de ESTA venta? La referencia guardada en
 * la venta la puede tocar el panel; el `external_reference` de la order, no.
 * Sin esto, una venta apuntada a la order ya pagada de otra (del mismo importe)
 * se daría por cobrada con un solo pago.
 */
export function esOrdenDeLaVenta(c: Pick<ConsultaCobro, 'metadata'>, ventaId: string): boolean {
  const esperada = ventaDeReferenciaExterna(referenciaExternaDeVenta(ventaId));
  return !!esperada && c.metadata?.ventaId === esperada;
}

/** A partir de cuántos minutos sin final se le pide a Mercado Pago que cancele una order (debería haber vencido). */
export const MINUTOS_PARA_CANCELAR = MINUTOS_QR + 10;
/** A partir de cuántas horas sin final se avisa: algo no cuadra (otra cuenta, la API no la encuentra). */
export const HORAS_PARA_AVISAR_QR = 24;

export type AccionQrMp = 'cerrar' | 'anular' | 'cancelar' | 'esperar' | 'revisar';

/**
 * Qué hace el repaso (cron mp-qr-caja) con una venta que sigue esperando su QR:
 *  · cerrar   — Mercado Pago dice cobrada, y es de esta venta.
 *  · anular   — acabó sin cobrar (venció, se canceló, se rechazó), y es de esta venta.
 *  · cancelar — sigue abierta mucho después de que debió vencer: se le pide que la cierre.
 *  · revisar  — la order es de OTRA venta, o lleva un día sin final: a Sentry, sin tocar nada.
 *  · esperar  — todavía no hay final (o Mercado Pago no contestó).
 */
export function accionQrMp(c: ConsultaCobro, ventaId: string, minutos: number): AccionQrMp {
  const final = c.estado !== 'PENDIENTE' && c.estado !== 'PROCESANDO';
  if (final) {
    if (!esOrdenDeLaVenta(c, ventaId)) return 'revisar';
    return c.estado === 'PAGADO' ? 'cerrar' : 'anular';
  }
  if (minutos >= HORAS_PARA_AVISAR_QR * 60) return 'revisar';
  if (minutos >= MINUTOS_PARA_CANCELAR && c.estado === 'PENDIENTE') return 'cancelar';
  return 'esperar';
}
