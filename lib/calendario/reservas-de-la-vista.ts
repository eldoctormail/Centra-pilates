import type { Reserva } from '../types.ts';

// El calendario tiene DOS fuentes para las reservas de una clase:
//
//  · `datosVista` (/api/calendario): la pide el servidor al abrir la semana, tras
//    cada cambio del mostrador y cada vez que llega el aviso de aforo en vivo
//    (una alumna reserva desde su app). Es la que pinta «1/8» en la rejilla.
//  · `reservas` del contexto del estudio: se carga UNA vez al entrar al panel.
//    Es la que pintaba la lista de la clase, sus cifras y «0 de 8 lugares».
//
// Una reserva hecha desde la app de la alumna con el panel abierto llegaba a la
// primera y no a la segunda: la rejilla decía 1/8 y la clase, «Nadie anotada
// todavía». Aquí se suman: lo que tiene el contexto se queda como está (lleva lo
// optimista del propio mostrador) y lo que solo trae la vista se añade.
//
// «Lo mismo» no es solo el mismo id: una alumna tiene UNA reserva activa por
// clase (índice `uq_reserva_activa_socio_sesion`), así que si el contexto ya la
// tiene activa en esa clase, la de la vista es la misma persona y no se suma.
// Sin esto, dos fuentes que no comparten id (un mock, o una reserva rehecha)
// pintaban a la alumna dos veces en la lista.

/** Los estados que cuenta el índice único de la base (migr 20260730192445). */
const ACTIVA = new Set<Reserva['estado']>(['CONFIRMADA', 'LISTA_ESPERA', 'ASISTIDA', 'PENDIENTE_APROBACION']);

const claveActiva = (r: Reserva) =>
  r.socioId && ACTIVA.has(r.estado) ? `${r.sesionId}|${r.socioId}` : null;

function yaEnElContexto(delContexto: readonly Reserva[]) {
  const ids = new Set(delContexto.map(r => r.id));
  const activas = new Set<string>();
  for (const r of delContexto) {
    const k = claveActiva(r);
    if (k) activas.add(k);
  }
  return (r: Reserva) => {
    if (ids.has(r.id)) return true;
    const k = claveActiva(r);
    return k !== null && activas.has(k);
  };
}

export function unirReservasDeLaVista(
  delContexto: readonly Reserva[],
  deLaVista: readonly Reserva[] | null | undefined,
): Reserva[] {
  if (!deLaVista || deLaVista.length === 0) return delContexto as Reserva[];
  const conocida = yaEnElContexto(delContexto);
  const nuevas = deLaVista.filter(r => !conocida(r));
  return nuevas.length === 0 ? (delContexto as Reserva[]) : [...delContexto, ...nuevas];
}

/** Qué falta en el contexto para nombrar bien a quien solo trae la vista: las
 *  reservas que no conoce y las alumnas que no tiene (una alta nueva desde la
 *  app). Vacío = no hace falta volver a cargar nada. Ordenado: sirve de clave. */
export function faltanEnElContexto(
  delContexto: readonly Reserva[],
  sociosIds: ReadonlySet<string>,
  deLaVista: readonly Reserva[] | null | undefined,
): string[] {
  if (!deLaVista) return [];
  const conocida = yaEnElContexto(delContexto);
  const faltan = new Set<string>();
  for (const r of deLaVista) {
    if (r.estado === 'CANCELADA') continue;
    if (!conocida(r)) faltan.add(`r:${r.id}`);
    if (r.socioId && !r.nombreExterno && !sociosIds.has(r.socioId)) faltan.add(`s:${r.socioId}`);
  }
  return [...faltan].sort();
}
