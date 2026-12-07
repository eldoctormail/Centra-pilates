// El aviso de «algo cambió en los mensajes sin leer» entre piezas del panel que
// no se conocen: la campana (que se entera por Realtime de un mensaje nuevo),
// el hilo abierto (que lo acaba de marcar leído) y el globito del menú lateral
// (`useMensajesSinLeerStaff`). Sin esto, el globito esperaba a su próximo tic
// para enterarse de las dos cosas.
//
// Un evento del navegador y nada más: sin estado compartido ni contexto nuevo.

export const EVENTO_SIN_LEER = 'centra:mensajes-sin-leer';

/** Pide a los globitos de mensajes que vuelvan a contar. Inofensivo en servidor. */
export function pedirRecuentoSinLeer(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(EVENTO_SIN_LEER));
}
