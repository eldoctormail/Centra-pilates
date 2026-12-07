// ─────────────────────────────────────────────────────────────────────────────
// Talleres y eventos (fork Argentina, 7-dic-2026, pedido de Javier).
//
// Un taller (workshop, retiro, jornada, profesorado…) es un TIPO DE CLASE que
// NO cubren las cuotas ni los packs generales: solo lo cubre un plan que lo
// nombre a propósito —su «entrada», una tarifa PUNTUAL de una sesión acotada a
// ese tipo, o un pack de talleres—. Todo lo demás (calendario, aforo, lista de
// espera, «Pagar y reservar» con Mercado Pago, transferencia, cancelación) es
// lo de siempre.
//
// ⚠️ `tll-` es un CONTRATO, no un nombre (mismo criterio que `res-pf-`): el id
// del tipo de clase lleva el prefijo desde que nace, y lo leen a la vez
// `plan_cubre_tipo_clase` en SQL (migr 20261207120000_talleres_con_entrada) y
// `cubrePorLista` aquí. Por eso un tipo no se convierte en taller ni deja de
// serlo: se crea otro. Toda regla de cobertura del código pasa por
// `cubrePorLista`; lo vigila `taller.test.ts`.
// ─────────────────────────────────────────────────────────────────────────────

export const PREFIJO_TIPO_TALLER = 'tll-';

/** ¿Este tipo de clase es un taller (solo lo cubre un plan que lo nombre)? */
export function esTipoTaller(tipoClaseId: string | null | undefined): boolean {
  return typeof tipoClaseId === 'string' && tipoClaseId.startsWith(PREFIJO_TIPO_TALLER);
}

/**
 * La regla de cobertura de un plan, dada su lista de tipos (`plan_tipos_clase`):
 *  · sin tipo de clase delante, se responde por el plan (cubre);
 *  · un taller solo lo cubre un plan que lo nombre;
 *  · sin tipos marcados, el plan cubre todo lo demás;
 *  · con tipos marcados, solo esos.
 * Gemela de `public.plan_cubre_tipo_clase`.
 */
export function cubrePorLista(tipos: readonly string[] | null | undefined, tipoClaseId: string | null | undefined): boolean {
  if (!tipoClaseId) return true;
  if (esTipoTaller(tipoClaseId)) return !!tipos && tipos.includes(tipoClaseId);
  if (!tipos || tipos.length === 0) return true;
  return tipos.includes(tipoClaseId);
}

/**
 * La misma regla al COMPRAR un plan para una clase concreta (checkouts): con
 * tipos marcados, la clase tiene que ser de uno de ellos; sin tipos, sirve para
 * todo menos un taller. Se comprueba ANTES de cobrar: pagar un plan que después
 * `reservar_plaza` no acepta para esa clase sería cobrar sin plaza.
 */
export function cubreEnCompra(tipos: readonly string[], tipoClaseId: string | null | undefined): boolean {
  return tipos.length > 0 ? !!tipoClaseId && tipos.includes(tipoClaseId) : !esTipoTaller(tipoClaseId);
}
