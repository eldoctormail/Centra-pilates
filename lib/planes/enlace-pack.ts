// ─────────────────────────────────────────────────────────────────────────────
// Link directo a un pack u oferta (18-dic-2026, pedido de Javier).
//
// La dueña copia desde Productos un link para la bio de Instagram, una story o
// un WhatsApp: `/reservar/<slug>?pack=<planId>`. Quien lo toca cae en la página
// pública del estudio con ESE pack arriba y listo para pagar, sin buscarlo entre
// los demás. «Ver todos los packs» quita el filtro.
//
// ⚠️ No es un catálogo nuevo ni un precio nuevo: el pack sale de los mismos
// `planesContratables` de la página (activo, con precio y no de prueba) y se
// cobra con el checkout de siempre, que relee el plan en el servidor. Un link a
// un pack retirado, de prueba o de otro estudio no encuentra nada y la página
// se ve como siempre.
// ─────────────────────────────────────────────────────────────────────────────

import type { PlanTarifa } from '../types.ts';

/** Nombre del parámetro de la URL. */
export const PARAM_PACK = 'pack';

type PlanCompartible = Pick<PlanTarifa, 'activo' | 'precio'> & Partial<Pick<PlanTarifa, 'esPrueba'>>;

/** Mismo criterio que `planesContratables` de /reservar: lo que esa página vende. */
export function sePuedeCompartir(plan: PlanCompartible): boolean {
  return plan.activo === true && Number(plan.precio) > 0 && plan.esPrueba !== true;
}

/** El link que se copia. `origen` es el de la app (`window.location.origin`). */
export function enlacePack(origen: string, slug: string, planId: string): string {
  const base = origen.replace(/\/+$/, '');
  return `${base}/reservar/${encodeURIComponent(slug)}?${PARAM_PACK}=${encodeURIComponent(planId)}`;
}

/** El pack del link entre los que la página vende, o null si no está (o no hay link). */
export function packEnlazado<T extends Pick<PlanTarifa, 'id'>>(planesEnVenta: readonly T[], valor: string | null | undefined): T | null {
  const id = (valor ?? '').trim();
  if (!id) return null;
  return planesEnVenta.find((p) => p.id === id) ?? null;
}
