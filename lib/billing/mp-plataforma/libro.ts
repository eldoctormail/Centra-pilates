// El libro de billing (billing_eventos / billing_facturas) también con Mercado Pago.
//
// El libro lo escribía solo el webhook de Stripe (lib/billing/libro), así que con la mensualidad cobrada por
// Mercado Pago (Argentina) /interno → Revenue, Customer Success y los pagos fallidos se quedaban en blanco.
// Esto anota en las MISMAS tablas lo que pasa con las suscripciones de Mercado Pago, para que todo lo que ya
// lee el libro funcione igual:
//
//   · Eventos: ALTA, CAMBIO_PLAN y CANCELADA, a partir del cambio que se acaba de escribir en la fila del
//     estudio (`escribir` de servidor.ts: TODO cambio de estado de Mercado Pago pasa por ahí).
//   · Facturas: una por cobro mensual (`mp-pago:<id del cobro>`), pagada, abierta (rechazado, Mercado Pago
//     reintenta) o incobrable (Mercado Pago dejó de intentarlo).
//
// La suscripción del libro es la del ESTUDIO (o la cadena), no la de Mercado Pago: un cambio de plan abre otra
// suscripción en Mercado Pago, y para el libro es un cambio de plan de la misma, no una baja y un alta.
//
// No escribe en billing_incidentes_pago: ese libro dispara los correos de impago pensados para Stripe
// (lib/billing/impagos). Los pagos fallidos de Mercado Pago se leen de las facturas abiertas
// (`incidentesDeFacturasMp`).
//
// Nunca tumba nada: si el libro no se puede escribir, se avisa y el cobro sigue su curso.
// Sin `server-only`: lo prueba `node --test`.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Cambios, FilaEstudio, PagoAutorizado, Preapproval, TablaMp } from './reglas.ts';

/** Prefijo de las facturas del libro que vienen de Mercado Pago. */
export const PREFIJO_FACTURA_MP = 'mp-pago:';

/** Estados en los que la fila paga (o debe) la mensualidad. */
const PAGA = new Set(['active', 'past_due']);

/** La suscripción del libro: la del estudio o la cadena, estable aunque cambie la de Mercado Pago. */
export function suscripcionDelLibro(tabla: TablaMp, id: string): string {
  return `mp-${tabla === 'studios' ? 'estudio' : 'cadena'}:${id}`;
}

/** Lo que cobra al mes una suscripción de Mercado Pago, en centavos. `null` sin importe. */
export function mrrCentsMp(pre: Pick<Preapproval, 'auto_recurring'> | null | undefined): number | null {
  const r = pre?.auto_recurring;
  const importe = Number(r?.transaction_amount);
  if (!Number.isFinite(importe) || importe <= 0) return null;
  const cada = r?.frequency && r.frequency > 0 ? r.frequency : 1;
  const porMes = r?.frequency_type === 'days' ? (importe * 30) / cada : importe / cada;
  return Math.round(porMes * 100);
}

export interface EventoMp {
  stripe_event_id: string;
  tipo: 'ALTA' | 'CAMBIO_PLAN' | 'CANCELADA';
  studio_id: string | null;
  cadena_id: string | null;
  subscription_id: string;
  customer_id: null;
  plan_antes: string | null;
  plan_despues: string | null;
  estado_antes: string | null;
  estado_despues: string | null;
  mrr_lista_antes_cents: number | null;
  mrr_lista_despues_cents: number | null;
  detalle: Record<string, unknown>;
  ocurrido_en: string;
}

/**
 * Los eventos del libro que deja un cambio ya escrito en la fila. Puro.
 * `mrrAntesCents`: lo último que el libro sabe que cobraba (para la baja y el cambio de plan).
 */
export function eventosDelCambio(p: {
  tabla: TablaMp;
  antes: FilaEstudio;
  cambios: Cambios;
  pre: Preapproval | null;
  mrrAntesCents: number | null;
  ahora: Date;
}): EventoMp[] {
  const { antes, cambios } = p;
  const estadoAntes = antes.subscription_status;
  const estadoDespues = cambios.subscription_status ?? estadoAntes;
  const planAntes = antes.plan;
  const planDespues = cambios.plan ?? planAntes;
  const subMp = cambios.subscription_id ?? antes.subscription_id ?? 'sin-id';
  const base = {
    studio_id: p.tabla === 'studios' ? antes.id : null,
    cadena_id: p.tabla === 'cadenas' ? antes.id : null,
    subscription_id: suscripcionDelLibro(p.tabla, antes.id),
    customer_id: null,
    plan_antes: planAntes, estado_antes: estadoAntes, estado_despues: estadoDespues,
    ocurrido_en: p.ahora.toISOString(),
  } as const;
  const pagabaAntes = PAGA.has(estadoAntes ?? '');
  const pagaDespues = PAGA.has(estadoDespues ?? '');
  const mrrNuevo = mrrCentsMp(p.pre) ?? p.mrrAntesCents;

  if (!pagabaAntes && pagaDespues) {
    return [{
      ...base, stripe_event_id: `mp-alta:${subMp}`, tipo: 'ALTA', plan_despues: planDespues,
      mrr_lista_antes_cents: null, mrr_lista_despues_cents: mrrNuevo, detalle: { pasarela: 'mercadopago' },
    }];
  }
  if (pagabaAntes && !pagaDespues) {
    // Una baja guarda lo que se perdió (igual que el libro de Stripe).
    return [{
      ...base, stripe_event_id: `mp-baja:${antes.subscription_id ?? 'sin-id'}`, tipo: 'CANCELADA', plan_despues: planAntes,
      mrr_lista_antes_cents: p.mrrAntesCents, mrr_lista_despues_cents: p.mrrAntesCents, detalle: { pasarela: 'mercadopago' },
    }];
  }
  const cambiaPlan = planDespues !== planAntes;
  const cambiaImporte = mrrNuevo !== null && p.mrrAntesCents !== null && mrrNuevo !== p.mrrAntesCents;
  if (pagabaAntes && pagaDespues && (cambiaPlan || cambiaImporte)) {
    const direccion = mrrNuevo !== null && p.mrrAntesCents !== null
      ? (mrrNuevo > p.mrrAntesCents ? 'UPGRADE' : mrrNuevo < p.mrrAntesCents ? 'DOWNGRADE' : null) : null;
    return [{
      ...base, stripe_event_id: `mp-cambio:${subMp}:${p.ahora.toISOString()}`, tipo: 'CAMBIO_PLAN', plan_despues: planDespues,
      mrr_lista_antes_cents: p.mrrAntesCents, mrr_lista_despues_cents: mrrNuevo,
      detalle: { pasarela: 'mercadopago', ...(direccion ? { direccion } : {}) },
    }];
  }
  return [];
}

/** La fila de factura del libro para un cobro mensual de Mercado Pago. `null` si no hay nada que anotar. */
export function facturaDelCobro(p: {
  tabla: TablaMp;
  id: string;
  pago: PagoAutorizado;
  pre: Preapproval | null;
  ahora: Date;
}): Record<string, unknown> | null {
  const pago = p.pago as PagoAutorizado & {
    transaction_amount?: number; currency_id?: string; date_created?: string | null;
    retry_attempt?: number | null; next_retry_date?: string | null;
  };
  const pagado = pago.payment?.status === 'approved';
  const rechazado = pago.payment?.status === 'rejected' || pago.status === 'recycling';
  const abandonado = pago.status === 'cancelled' && !pagado;
  if (!pagado && !rechazado && !abandonado) return null; // programado o en curso: todavía no es nada
  const delPago = Number(pago.transaction_amount);
  const importe = Number.isFinite(delPago) && delPago > 0 ? delPago : Number(p.pre?.auto_recurring?.transaction_amount);
  if (!Number.isFinite(importe) || importe <= 0) return null;
  const totalCents = Math.round(importe * 100);
  const ahora = p.ahora.toISOString();
  const intentos = Math.max(Number(pago.retry_attempt) || 0, rechazado || abandonado ? 1 : 0);
  return {
    stripe_invoice_id: `${PREFIJO_FACTURA_MP}${pago.id}`,
    studio_id: p.tabla === 'studios' ? p.id : null,
    cadena_id: p.tabla === 'cadenas' ? p.id : null,
    customer_id: null,
    subscription_id: suscripcionDelLibro(p.tabla, p.id),
    estado: pagado ? 'paid' : abandonado ? 'uncollectible' : 'open',
    motivo: 'subscription_cycle',
    moneda: (pago.currency_id ?? p.pre?.auto_recurring?.currency_id ?? 'ARS').toLowerCase(),
    total_cents: totalCents,
    pagado_cents: pagado ? totalCents : 0,
    impuestos_cents: 0,
    intentos,
    siguiente_intento: rechazado ? (pago.next_retry_date ?? null) : null,
    pagada_en: pagado ? ahora : null,
    creada_en: pago.date_created ?? ahora,
    ultimo_evento_en: ahora,
  };
}

export interface FacturaMpLeida {
  stripe_invoice_id: string;
  estado: string;
  total_cents: number;
  intentos: number | null;
  creada_en: string;
  pagada_en: string | null;
  ultimo_evento_en?: string | null;
}

/**
 * Los pagos fallidos de Mercado Pago con la forma de billing_incidentes_pago (lo que leen Revenue y Customer
 * Success): una factura abierta es un pago fallido sin resolver; una pagada que tuvo intentos, uno recuperado.
 */
export function incidentesDeFacturasMp(facturas: readonly FacturaMpLeida[]): Array<{
  estado: 'ABIERTO' | 'RECUPERADO' | 'CANCELADO'; importe_cents: number; abierto_en: string; recuperado_en: string | null;
}> {
  return facturas
    .filter((f) => f.stripe_invoice_id.startsWith(PREFIJO_FACTURA_MP) && (f.intentos ?? 0) > 0)
    .map((f) => ({
      estado: f.estado === 'open' ? 'ABIERTO' as const : f.estado === 'paid' ? 'RECUPERADO' as const : 'CANCELADO' as const,
      importe_cents: f.total_cents,
      abierto_en: f.creada_en,
      recuperado_en: f.estado === 'paid' ? f.pagada_en : null,
    }));
}

// ── Escritura (servidor) ─────────────────────────────────────────────────────

const aviso = (que: string, e: unknown) =>
  console.warn(`[mp-plataforma] libro: ${que}`, e instanceof Error ? e.message : e);

/** Anota los eventos del cambio recién escrito. Nunca lanza. */
export async function apuntarCambio(
  admin: SupabaseClient, tabla: TablaMp, antes: FilaEstudio, cambios: Cambios, pre: Preapproval | null, ahora = new Date(),
): Promise<void> {
  try {
    const { data } = await admin.from('billing_eventos').select('mrr_lista_despues_cents')
      .eq('subscription_id', suscripcionDelLibro(tabla, antes.id)).not('mrr_lista_despues_cents', 'is', null)
      .order('ocurrido_en', { ascending: false }).limit(1).maybeSingle();
    const mrrAntesCents = (data as { mrr_lista_despues_cents: number | null } | null)?.mrr_lista_despues_cents ?? null;
    const eventos = eventosDelCambio({ tabla, antes, cambios, pre, mrrAntesCents, ahora });
    if (eventos.length === 0) return;
    const { error } = await admin.from('billing_eventos').upsert(eventos, { onConflict: 'stripe_event_id,tipo', ignoreDuplicates: true });
    if (error) aviso('no se pudo anotar el evento', error.message);
  } catch (e) {
    aviso('no se pudo anotar el evento', e);
  }
}

/** Anota (o pone al día) la factura de un cobro mensual. Nunca lanza. */
export async function apuntarCobro(
  admin: SupabaseClient, tabla: TablaMp, id: string, pago: PagoAutorizado, pre: Preapproval | null, ahora = new Date(),
): Promise<void> {
  const fila = facturaDelCobro({ tabla, id, pago, pre, ahora });
  if (!fila) return;
  try {
    const { error } = await admin.rpc('billing_registrar_factura', { p: fila });
    if (error) aviso('no se pudo anotar el cobro', error.message);
  } catch (e) {
    aviso('no se pudo anotar el cobro', e);
  }
}

/**
 * Altas y bajas de los últimos `dias` según el libro (lo que la portada «Hoy» calcula con Stripe a partir de sus
 * suscripciones). Mismo formato que `movimientoSuscripciones` de lib/interno/hoy.ts, en la moneda de la instalación.
 */
export function movimientoDelLibro(
  eventos: ReadonlyArray<{ tipo: string; subscription_id: string | null; mrr_lista_despues_cents: number | null; ocurrido_en: string }>,
  ahora: Date,
  dias = 30,
): { altas: number; bajas: number; eurosAltas: number; eurosBajas: number } {
  const desde = ahora.getTime() - dias * 86_400_000;
  let altas = 0; let bajas = 0; let altasCents = 0; let bajasCents = 0;
  for (const e of eventos) {
    if (!e.subscription_id?.startsWith('mp-') || Date.parse(e.ocurrido_en) < desde) continue;
    if (e.tipo === 'ALTA') { altas++; altasCents += e.mrr_lista_despues_cents ?? 0; }
    if (e.tipo === 'CANCELADA') { bajas++; bajasCents += e.mrr_lista_despues_cents ?? 0; }
  }
  return { altas, bajas, eurosAltas: altasCents / 100, eurosBajas: bajasCents / 100 };
}
