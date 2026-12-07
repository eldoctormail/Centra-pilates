// ─────────────────────────────────────────────────────────────────────────────
// Ofertas relámpago (7-dic-2026, pedido de Javier).
//
// Una tarifa (cuota o pack) puede llevar un precio de oferta con su último día.
// Hasta ese día (incluido, en el día del ESTUDIO) se cobra `precioOferta`; desde
// el siguiente, `precio` otra vez, sin cron ni nadie que lo quite: se mira la
// fecha en cada venta. Mitad SQL: `precio_vigente_plan` (migr
// 20261207200000_ofertas_relampago), que usa la Caja.
//
// ⚠️ En una cuota la oferta vale para la COMPRA: las renovaciones cobran
// `precio` (el cron de renovaciones no pasa por aquí a propósito).
//
// Sin `precioOferta`, `ofertaHasta` es el recordatorio de siempre («Oferta
// hasta…») y no cambia ningún importe.
// ─────────────────────────────────────────────────────────────────────────────

import type { PlanTarifa } from '../types.ts';

type PlanConOferta = Pick<PlanTarifa, 'precio' | 'tipo'> &
  Partial<Pick<PlanTarifa, 'precioOferta' | 'ofertaHasta' | 'esPrueba'>>;

const DIA = /^\d{4}-\d{2}-\d{2}$/;

/** ¿Puede este tipo de tarifa llevar oferta? (El mismo criterio que el CHECK de la base.) */
export function admiteOferta(plan: Pick<PlanTarifa, 'tipo'> & Partial<Pick<PlanTarifa, 'esPrueba'>>): boolean {
  return (plan.tipo === 'BONO' || plan.tipo === 'MENSUAL') && plan.esPrueba !== true;
}

/** ¿Está la oferta en marcha HOY? `hoyISO` es el día del estudio (`hoyEnEstudio()`). */
export function ofertaVigente(plan: PlanConOferta, hoyISO: string): boolean {
  const oferta = plan.precioOferta;
  const hasta = plan.ofertaHasta;
  return typeof oferta === 'number' && Number.isFinite(oferta) && oferta > 0
    && oferta < Number(plan.precio)
    && typeof hasta === 'string' && DIA.test(hasta.slice(0, 10)) && hasta.slice(0, 10) >= hoyISO
    && admiteOferta(plan);
}

/** El precio que se cobra hoy por una tarifa. */
export function precioVigente(plan: PlanConOferta, hoyISO: string): number {
  return ofertaVigente(plan, hoyISO) ? (plan.precioOferta as number) : Number(plan.precio);
}

/**
 * La tarifa tal como la ve la alumna (app, /reservar y widget): `precio` es lo que
 * se cobra HOY y, con una oferta en marcha, `precioNormal` el de siempre (tachado).
 * La oferta solo viaja si está en marcha, así que la app no tiene que saber qué día
 * es en el estudio, y al terminar desaparece en la siguiente carga del catálogo.
 * `ofertaDesde` (interno del panel) no viaja.
 */
export function paraCatalogoPublico<T extends PlanConOferta & Partial<Pick<PlanTarifa, 'ofertaDesde' | 'precioNormal'>>>(plan: T, hoyISO: string): T {
  if (ofertaVigente(plan, hoyISO)) {
    return { ...plan, precio: plan.precioOferta as number, precioNormal: Number(plan.precio), precioOferta: null, ofertaDesde: null };
  }
  return { ...plan, precioNormal: null, precioOferta: null, ofertaDesde: null };
}

/** Porcentaje de rebaja redondeado hacia abajo («-20 %»), o null si no hay. */
export function rebajaPorcentaje(precioNormal: number, precioOferta: number): number | null {
  if (!(precioNormal > 0) || !(precioOferta > 0) || precioOferta >= precioNormal) return null;
  const pct = Math.floor(((precioNormal - precioOferta) / precioNormal) * 100);
  return pct >= 1 ? pct : null;
}

/** Lo que el formulario del panel tiene que rechazar antes de guardar (la base lo rechaza igual). */
export function errorDeOferta(e: {
  tipo: string; esPrueba?: boolean; precio: number; precioOferta: number | null; ofertaHasta: string | null; hoyISO?: string;
}): string | null {
  if (e.precioOferta == null) return null;
  if (!admiteOferta({ tipo: e.tipo as PlanTarifa['tipo'], esPrueba: e.esPrueba })) {
    return 'El precio de oferta es solo para cuotas y packs.';
  }
  if (!(e.precioOferta > 0)) return 'El precio de oferta tiene que ser mayor que cero.';
  if (!(e.precioOferta < e.precio)) return 'El precio de oferta tiene que ser menor que el precio normal.';
  if (!e.ofertaHasta) return 'Poné hasta qué día vale la oferta.';
  // Una fecha pasada NO es error: es una oferta que ya terminó, y editar la tarifa
  // por otra cosa no puede quedar bloqueado por eso. Se cobra el precio normal.
  return null;
}

/** La tarifa con `precio` = el de hoy: para cobrar un alta desde el panel con la oferta puesta. */
export function conPrecioDeHoy<T extends PlanConOferta>(plan: T, hoyISO: string): T {
  return ofertaVigente(plan, hoyISO) ? { ...plan, precio: plan.precioOferta as number } : plan;
}
