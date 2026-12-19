// Qué avisos de la campana cuentan como «algo nuevo en Comunidad» para el
// globito de Mensajería y el punto de su pestaña (19-dic-2026, Centra: el dueño
// recibía el aviso del comentario en la campana, pero el globito de Mensajería
// solo contaba conversaciones). Lógica pura: la comparten el hook del globito y
// la página de Mensajería, que los marca leídos al abrir la pestaña Comunidad.

import { EVENTOS } from '../notifications/eventos.ts';

/** Avisos que nacen en el tablón de Comunidad (un cliente comentó). */
export const EVENTOS_COMUNIDAD_SIN_LEER: readonly string[] = [EVENTOS.COMENTARIO_COMUNIDAD_NUEVO];

interface AvisoMinimo { eventType: string; readAt: string | null }

export function esAvisoComunidad(n: AvisoMinimo): boolean {
  return EVENTOS_COMUNIDAD_SIN_LEER.includes(n.eventType);
}

/** Los avisos de Comunidad todavía sin leer. */
export function avisosComunidadSinLeer<T extends AvisoMinimo>(items: readonly T[]): T[] {
  return items.filter(n => n.readAt == null && esAvisoComunidad(n));
}
