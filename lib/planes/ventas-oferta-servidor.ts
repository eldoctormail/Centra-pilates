// Contar una venta hecha con el precio de oferta de una tarifa (`ventas_oferta`,
// migr 20261207200000). Solo servidor (service_role).
//
// Idempotente por `id` (el de la compra de Mercado Pago, el aviso de transferencia o
// la línea de la Caja): un webhook repetido choca por clave y no cuenta dos veces.
// Nunca tumba una entrega: el dinero y el pack ya están; si no se pudo contar, se
// avisa y el contador queda corto, nada más.

import type { SupabaseClient } from '@supabase/supabase-js';

export type CanalVentaOferta = 'mercadopago' | 'transferencia' | 'caja' | 'otro';

export async function registrarVentaOferta(admin: SupabaseClient, v: {
  id: string; studioId: string; planId: string; canal: CanalVentaOferta; importe: number;
}): Promise<void> {
  try {
    const { error } = await admin.from('ventas_oferta').insert({
      id: v.id, studio_id: v.studioId, plan_id: v.planId, canal: v.canal,
      importe: Math.max(0, Math.round(v.importe * 100) / 100),
    });
    if (error && error.code !== '23505') {
      console.error('[ventas-oferta] no se pudo contar la venta', { id: v.id, planId: v.planId, error: error.message });
    }
  } catch (e) {
    console.error('[ventas-oferta] no se pudo contar la venta', { id: v.id, planId: v.planId, error: String(e) });
  }
}

/** Ventas con oferta de cada tarifa desde que empezó su oferta actual. */
export async function ventasDeOfertas(
  admin: SupabaseClient, studioId: string, planes: readonly { id: string; ofertaDesde: string | null }[],
): Promise<Record<string, number>> {
  const conDesde = planes.filter((p): p is { id: string; ofertaDesde: string } => typeof p.ofertaDesde === 'string');
  if (conDesde.length === 0) return {};
  const desdeMinimo = conDesde.map((p) => p.ofertaDesde).sort()[0];
  const { data, error } = await admin.from('ventas_oferta')
    .select('plan_id, fecha')
    .eq('studio_id', studioId)
    .in('plan_id', conDesde.map((p) => p.id))
    .gte('fecha', desdeMinimo)
    .limit(10000);
  if (error) throw error;
  const desde = new Map(conDesde.map((p) => [p.id, p.ofertaDesde]));
  const cuenta: Record<string, number> = {};
  for (const f of data ?? []) {
    const d = desde.get(f.plan_id as string);
    if (d && (f.fecha as string) >= d) cuenta[f.plan_id as string] = (cuenta[f.plan_id as string] ?? 0) + 1;
  }
  return cuenta;
}
