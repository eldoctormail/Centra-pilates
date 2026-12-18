// Llamadas a la API REST de Mercado Pago (sin SDK: dos endpoints).
//
//   POST /checkout/preferences   crea el pago de Checkout Pro → init_point
//   GET  /v1/payments/{id}       el pago, tal cual lo tiene Mercado Pago
//
// Nunca lanza: devuelve { ok: false } con el motivo, y quien llama decide.

import { API_MERCADOPAGO } from './config.ts';
import type { CuerpoOrdenQr, OrdenMercadoPago } from './qr-caja.ts';

export interface ItemPreferencia {
  id: string;
  title: string;
  quantity: number;
  unit_price: number;
  currency_id: string;
}

export interface Preferencia {
  items: ItemPreferencia[];
  external_reference: string;
  back_urls: { success: string; failure: string; pending: string };
  auto_return?: 'approved' | 'all';
  notification_url?: string;
  statement_descriptor?: string;
  payer?: { email?: string };
  metadata?: Record<string, string>;
  /** Sin pagos en efectivo de cupón (Rapipago/Pago Fácil): tardan días y el recibo quedaría en el aire. */
  payment_methods?: { excluded_payment_types?: { id: string }[]; installments?: number };
  expires?: boolean;
  expiration_date_to?: string;
}

export interface PagoMercadoPago {
  id: number;
  status: string; // approved | pending | in_process | rejected | cancelled | refunded | charged_back | authorized
  status_detail?: string;
  transaction_amount: number;
  /** Lo devuelto hasta ahora (acumulado), en la unidad de la moneda. */
  transaction_amount_refunded?: number;
  currency_id: string;
  external_reference: string | null;
  date_approved?: string | null;
  payment_type_id?: string;
  payment_method_id?: string;
  payer?: { email?: string | null };
  live_mode?: boolean;
  /** En un cobro de una suscripción (preapproval) trae `preapproval_id`. */
  metadata?: Record<string, unknown> | null;
}

type Resultado<T> = { ok: true; datos: T } | { ok: false; status: number; error: string };

export async function pedir<T>(
  token: string, ruta: string, init: RequestInit & { idempotencia?: string } = {}, timeoutMs = 10_000,
): Promise<Resultado<T>> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_MERCADOPAGO}${ruta}`, {
      ...init,
      signal: ctl.signal,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...(init.idempotencia ? { 'X-Idempotency-Key': init.idempotencia } : {}),
        ...(init.headers ?? {}),
      },
    });
    const cuerpo = await res.json().catch(() => null) as (T & { message?: string }) | null;
    if (!res.ok || !cuerpo) return { ok: false, status: res.status, error: cuerpo?.message ?? `HTTP ${res.status}` };
    return { ok: true, datos: cuerpo };
  } catch (e) {
    return { ok: false, status: 0, error: e instanceof Error ? e.message : String(e) };
  } finally {
    clearTimeout(t);
  }
}

export function crearPreferencia(token: string, p: Preferencia, idempotencia: string) {
  return pedir<{ id: string; init_point: string; sandbox_init_point?: string }>(
    token, '/checkout/preferences', { method: 'POST', body: JSON.stringify(p), idempotencia },
  );
}

export function leerPago(token: string, paymentId: string) {
  if (!/^\d{1,20}$/.test(paymentId)) {
    return Promise.resolve({ ok: false, status: 400, error: 'id de pago no válido' } as const);
  }
  return pedir<PagoMercadoPago>(token, `/v1/payments/${paymentId}`, { method: 'GET' });
}

export interface PaginaPagos {
  results: PagoMercadoPago[];
  paging: { total: number; limit: number; offset: number };
}

/**
 * Pagos de la cuenta que CAMBIARON entre dos instantes (creados, aprobados,
 * devueltos, con contracargo…), del más reciente al más viejo.
 * `GET /v1/payments/search` con rango por `date_last_updated`: por fecha de
 * creación, la devolución de un pago de hace una semana cuyo aviso se perdió no
 * aparecía nunca. La API pagina con `limit` (máx. 100) y `offset`.
 */
export function buscarPagos(token: string, p: { desde: Date; hasta: Date; offset: number; limit?: number }) {
  const q = new URLSearchParams({
    sort: 'date_last_updated',
    criteria: 'desc',
    range: 'date_last_updated',
    begin_date: p.desde.toISOString(),
    end_date: p.hasta.toISOString(),
    limit: String(Math.min(100, Math.max(1, p.limit ?? 100))),
    offset: String(Math.max(0, p.offset)),
  });
  return pedir<PaginaPagos>(token, `/v1/payments/search?${q.toString()}`, { method: 'GET' }, 15_000);
}

export interface ReembolsoMercadoPago {
  id: number;
  payment_id: number;
  amount: number;
  status: string; // approved | in_process | rejected | cancelled
}

/**
 * Devuelve un pago: total sin `importe`, parcial con él. `idempotencia` hace que
 * un doble clic no devuelva dos veces (Mercado Pago contesta lo mismo).
 */
export function devolverPago(token: string, paymentId: string, idempotencia: string, importe?: number) {
  if (!/^\d{1,20}$/.test(paymentId)) {
    return Promise.resolve({ ok: false, status: 400, error: 'id de pago no válido' } as const);
  }
  return pedir<ReembolsoMercadoPago>(token, `/v1/payments/${paymentId}/refunds`, {
    method: 'POST', body: JSON.stringify(importe ? { amount: importe } : {}), idempotencia,
  }, 20_000);
}

/** La cuenta dueña del Access Token (`GET /users/me`): para comprobarlo al guardarlo. */
export interface UsuarioMercadoPago {
  id: number;
  nickname?: string;
  site_id?: string;
  email?: string;
}

export function leerUsuario(token: string) {
  return pedir<UsuarioMercadoPago>(token, '/users/me', { method: 'GET' });
}

/**
 * Pagos de la cuenta por fecha de creación, del más reciente al más viejo
 * (para el panel «Centra Payments»). Trae los campos de comisión, neto y
 * liberación (`fee_details`, `transaction_details`, `money_release_date`).
 */
export function listarPagosRecientes<T = PagoMercadoPago>(token: string, p: { desde: Date; hasta: Date; offset: number; limit?: number }) {
  const q = new URLSearchParams({
    sort: 'date_created',
    criteria: 'desc',
    range: 'date_created',
    begin_date: p.desde.toISOString(),
    end_date: p.hasta.toISOString(),
    limit: String(Math.min(100, Math.max(1, p.limit ?? 50))),
    offset: String(Math.max(0, p.offset)),
  });
  return pedir<{ results: T[]; paging: { total: number; limit: number; offset: number } }>(
    token, `/v1/payments/search?${q.toString()}`, { method: 'GET' }, 15_000,
  );
}

// ── QR de la Caja (API de Orders) ────────────────────────────────────────────
// lib/mercadopago/qr-caja.ts arma los cuerpos y lee las respuestas.

const ID_ORDEN = /^[A-Za-z0-9_-]{1,80}$/;

/** `POST /v1/orders` (tipo QR). La idempotencia hace que un doble toque devuelva la misma order. */
export function crearOrdenQr(token: string, cuerpo: CuerpoOrdenQr, idempotencia: string) {
  return pedir<OrdenMercadoPago>(token, '/v1/orders', { method: 'POST', body: JSON.stringify(cuerpo), idempotencia }, 15_000);
}

/** `GET /v1/orders/{id}`: la order tal cual la tiene Mercado Pago (solo las de los últimos 3 meses). */
export function leerOrden(token: string, orderId: string) {
  if (!ID_ORDEN.test(orderId)) return Promise.resolve({ ok: false, status: 400, error: 'id de order no válido' } as const);
  return pedir<OrdenMercadoPago>(token, `/v1/orders/${orderId}`, { method: 'GET' });
}

/** `POST /v1/orders/{id}/cancel`: solo funciona con la order en `created` (si ya se pagó, Mercado Pago contesta error). */
export function cancelarOrden(token: string, orderId: string, idempotencia: string) {
  if (!ID_ORDEN.test(orderId)) return Promise.resolve({ ok: false, status: 400, error: 'id de order no válido' } as const);
  return pedir<OrdenMercadoPago>(token, `/v1/orders/${orderId}/cancel`, { method: 'POST', idempotencia });
}

export interface SucursalMercadoPago { id: string | number; name?: string; external_id?: string | null }

/** Las sucursales de la cuenta (`GET /users/{id}/stores/search`): la caja del QR tiene que colgar de una. */
export function buscarSucursales(token: string, userId: string) {
  if (!/^\d{1,20}$/.test(userId)) return Promise.resolve({ ok: false, status: 400, error: 'cuenta no válida' } as const);
  return pedir<{ results?: SucursalMercadoPago[] }>(token, `/users/${userId}/stores/search?limit=50`, { method: 'GET' });
}

export interface CajaMercadoPago { id: string | number; external_id?: string | null; store_id?: string | number | null }

/** `POST /v2/pos`: una caja atendida (`pdv`) para QR en la sucursal indicada. */
export function crearCaja(token: string, p: { storeId: string; externalId: string; nombre: string }, idempotencia: string) {
  return pedir<CajaMercadoPago>(token, '/v2/pos', {
    method: 'POST',
    body: JSON.stringify({
      name: p.nombre, store_id: p.storeId, external_id: p.externalId,
      config: { qr: { operating_mode: 'pdv' } },
    }),
    idempotencia,
  });
}

/** `GET /pos?external_id=…`: si la caja ya existe (se activó antes), se usa esa. */
export function buscarCaja(token: string, externalId: string) {
  if (!/^[A-Za-z0-9]{1,40}$/.test(externalId)) return Promise.resolve({ ok: false, status: 400, error: 'caja no válida' } as const);
  return pedir<{ results?: CajaMercadoPago[] }>(token, `/pos?external_id=${externalId}`, { method: 'GET' });
}
