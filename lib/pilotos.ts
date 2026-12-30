import { FUNCIONES_DE_ESPANA } from './locale.ts';

// Funciones que se estrenan en un solo estudio antes de abrirlas a todos. Apagado para el resto; la propietaria no lo
// puede cambiar. Es solo para cambios visuales: no sirve para permisos ni para dinero.
// Encender o apagar es editar la lista y desplegar.
const PILOTO_METODO_DE_PAGO = new Set([
  'studio-1', // Pilates Boutique
]);

/** El resumen dice con qué se paga y deja cambiarlo, y avisa al elegir Apple Pay o Google Pay. */
export function esPilotoMetodoDePago(studioId: string | null | undefined): boolean {
  return !!studioId && PILOTO_METODO_DE_PAGO.has(studioId);
}

const PILOTO_PANEL_MOVIL = new Set([
  'studio-1',
]);

/** En el teléfono, las pantallas del panel con la forma de la app de Shopify (`app/estilos/panel-movil.css`).
 *  En Centra (formato de Argentina) lo ven todos los estudios desde el 30-dic-2026; `conPiloto` separa los dos casos. */
export function esPilotoPanelMovil(studioId: string | null | undefined, conPiloto: boolean = FUNCIONES_DE_ESPANA): boolean {
  return !!studioId && (!conPiloto || PILOTO_PANEL_MOVIL.has(studioId));
}
