// ─────────────────────────────────────────────────────────────────────────────
// Cuentas familiares (18-dic-2026, Javier eligió «Reservar por la familia»).
//
// La dueña une dos fichas de su estudio: una TITULAR (la mamá) y una persona A
// CARGO (la hija, la pareja). Desde su app, la titular reserva, cancela y le
// compra packs a la persona a cargo. Cada una usa SU PROPIO pack: nada de esto
// toca cómo se descuentan las clases.
//
// Tabla `socios_familia` (migr 20261218220000), solo service_role. Este módulo
// es la parte pura: qué vínculos se pueden crear y para quién puede actuar una
// sesión. La titular sale SIEMPRE del JWT (`socioAutenticado`); de la petición
// solo llega a quién quiere ayudar, y eso se comprueba contra sus vínculos.
//
// Puro, sin I/O.
// ─────────────────────────────────────────────────────────────────────────────

/** Una fila de `socios_familia`. */
export interface VinculoFamilia {
  titularId: string;
  aCargoId: string;
}

/** Tope de personas a cargo de una titular: una familia, no una agenda. */
export const MAX_A_CARGO = 6;

export const RELACIONES = ['Hija', 'Hijo', 'Pareja', 'Mamá', 'Papá', 'Otra persona'] as const;
export type Relacion = (typeof RELACIONES)[number];

export function esRelacion(x: unknown): x is Relacion {
  return typeof x === 'string' && (RELACIONES as readonly string[]).includes(x);
}

export type RechazoVinculo =
  | 'misma-persona'
  | 'ya-a-cargo'
  | 'titular-a-cargo'
  | 'a-cargo-con-gente'
  | 'tope';

export const TEXTO_RECHAZO_VINCULO: Record<RechazoVinculo, string> = {
  'misma-persona': 'Elegí a otra persona: no puede estar a cargo de sí misma.',
  'ya-a-cargo': 'Esa persona ya está a cargo de otra clienta. Quitá ese vínculo primero.',
  'titular-a-cargo': 'Esta clienta está a cargo de otra persona, así que no puede tener gente a su cargo.',
  'a-cargo-con-gente': 'Esa persona ya tiene gente a su cargo. Una familia tiene una sola titular.',
  tope: `Una clienta puede tener hasta ${MAX_A_CARGO} personas a su cargo.`,
};

/**
 * ¿Se puede poner a `aCargoId` a cargo de `titularId`? Mismas reglas que el trigger
 * `socios_familia_coherente` (que es la cerradura de verdad), más el tope.
 * `vinculos` son los del estudio entero.
 */
export function rechazoAlVincular(
  vinculos: readonly VinculoFamilia[], titularId: string, aCargoId: string,
): RechazoVinculo | null {
  if (titularId === aCargoId) return 'misma-persona';
  if (vinculos.some((v) => v.aCargoId === aCargoId)) return 'ya-a-cargo';
  if (vinculos.some((v) => v.aCargoId === titularId)) return 'titular-a-cargo';
  if (vinculos.some((v) => v.titularId === aCargoId)) return 'a-cargo-con-gente';
  if (vinculos.filter((v) => v.titularId === titularId).length >= MAX_A_CARGO) return 'tope';
  return null;
}

/**
 * Para quién actúa la sesión. Sin `pedido` (o pidiendo por sí misma), por ella.
 * Con `pedido`, solo si es una persona a cargo DE ELLA; si no, null (la ruta
 * contesta 403 y no hace nada).
 */
export function personaParaActuar(
  vinculosDeLaTitular: readonly VinculoFamilia[], titularId: string, pedido: string | null | undefined,
): string | null {
  const id = typeof pedido === 'string' ? pedido.trim() : '';
  if (!id || id === titularId) return titularId;
  return vinculosDeLaTitular.some((v) => v.titularId === titularId && v.aCargoId === id) ? id : null;
}
