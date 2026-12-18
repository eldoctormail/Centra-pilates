// El botón Atrás de Android (o el gesto de volver) dentro de la app.
//
// Sin esto, Capacitor hacía lo de serie: volver a la página anterior aunque
// hubiera una hoja o un modal abierto. La alumna abría «Reservar», tocaba Atrás
// para cerrar la hoja y se iba de la pantalla. Ahora, en orden:
//
//  1. Si hay una hoja o un modal abierto, se cierra (como Escape en la compu).
//  2. Si no, se vuelve a la página anterior.
//  3. Si no hay a dónde volver, la app se manda al fondo (como el resto de las
//     apps de Android), sin cerrarla ni perder la sesión.
//
// Puro: se prueba sin navegador (boton-atras.test.ts). Lo conecta
// `alBotonAtras` (lib/nativo/puente.ts) desde components/nativo/PuenteNativo.tsx.

/** Lo que se considera una hoja o un modal abierto (Radix y los propios con `aria-modal`). */
export const SELECTOR_MODAL_ABIERTO = [
  '[role="dialog"][data-state="open"]',
  '[role="alertdialog"][data-state="open"]',
  '[role="dialog"][aria-modal="true"]',
  '[role="alertdialog"][aria-modal="true"]',
].join(', ');

export type AccionAtras = 'cerrar-modal' | 'volver' | 'al-fondo';

export function accionAtras(o: { hayModal: boolean; puedeVolver: boolean }): AccionAtras {
  if (o.hayModal) return 'cerrar-modal';
  return o.puedeVolver ? 'volver' : 'al-fondo';
}

/**
 * Después de mandar Escape: si el modal sigue abierto (no escucha Escape), se
 * vuelve atrás igual, para que el botón nunca quede muerto.
 */
export function accionTrasEscape(o: { sigueAbierto: boolean; puedeVolver: boolean }): Exclude<AccionAtras, 'cerrar-modal'> | null {
  if (!o.sigueAbierto) return null;
  return o.puedeVolver ? 'volver' : 'al-fondo';
}
