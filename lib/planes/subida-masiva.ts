// ─────────────────────────────────────────────────────────────────────────────
// «Subir precios» de Paquetes: el mismo porcentaje a varias tarifas a la vez
// (con inflación, un estudio sube todo cada uno o dos meses, y tarifa por tarifa
// es una tarde). Solo calcula: lo escribe `updatePlan`, una tarifa por vez, igual
// que si se editara a mano, y el aviso a las alumnas con cuota es el de siempre
// (`avisarSubidaPrecioRenovacion`, 7 días antes de su renovación).
//
// Redondeo «al más cercano» y nunca por debajo del precio de antes: una subida
// chica sobre un precio chico (3 % de $ 900 redondeado a $ 100) sería «subir» a
// $ 900. Esa tarifa se queda como está y se dice.
//
// Puro: se prueba con `node --test`.
// ─────────────────────────────────────────────────────────────────────────────

/** Múltiplos a los que se redondea el precio nuevo. 0 = sin redondeo (centavos). */
export const REDONDEOS = [0, 10, 100, 500, 1000] as const;
export type Redondeo = (typeof REDONDEOS)[number];

/** Tope de la subida en un solo paso: un 500 % casi seguro es un cero de más. */
export const SUBIDA_MAXIMA_PCT = 200;

export function precioSubido(precio: number, pct: number, redondeo: Redondeo): number {
  const bruto = precio * (1 + pct / 100);
  if (redondeo === 0) return Math.round(bruto * 100) / 100;
  return Math.round(bruto / redondeo) * redondeo;
}

export interface FilaSubida {
  id: string;
  nombre: string;
  antes: number;
  despues: number;
  /** El redondeo lo deja igual (o más bajo): no se toca. */
  sinCambio: boolean;
}

/** Porcentaje escrito por la propietaria («8», «7,5») → número válido, o null. */
export function leerPorcentaje(texto: string): number | null {
  const t = texto.trim().replace(',', '.').replace(/%$/, '').trim();
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const n = Number(t);
  return n > 0 && n <= SUBIDA_MAXIMA_PCT ? n : null;
}

export function planDeSubida(
  planes: readonly { id: string; nombre: string; precio: number }[],
  pct: number,
  redondeo: Redondeo,
): FilaSubida[] {
  return planes
    .filter(p => Number(p.precio) > 0)
    .map(p => {
      const despues = precioSubido(Number(p.precio), pct, redondeo);
      return { id: p.id, nombre: p.nombre, antes: Number(p.precio), despues, sinCambio: !(despues > Number(p.precio)) };
    });
}

/** Días de antelación con que sale el aviso de subida (`VENTANA_AVISO_DIAS` de `lib/inngest/renovaciones.ts`). */
export const DIAS_AVISO_SUBIDA = 7;

/**
 * Cuántas cuotas de estas tarifas se renuevan dentro de la ventana del aviso (de hoy a `hasta`, días del estudio): a
 * esas alumnas el aviso les llega con menos de 7 días, porque el precio nuevo vale desde ya. La baja programada no
 * renueva y no cuenta.
 */
export function cuotasConPocoAviso(
  suscripciones: readonly { planId: string; estado: string; fechaFin?: string | null; bajaAlVencer?: boolean | null }[],
  planIds: ReadonlySet<string>,
  hoy: string,
  hasta: string,
): number {
  return suscripciones.filter(s => {
    const fin = s.fechaFin?.slice(0, 10);
    return s.estado === 'ACTIVA' && s.bajaAlVencer !== true && planIds.has(s.planId) && !!fin && fin >= hoy && fin <= hasta;
  }).length;
}
