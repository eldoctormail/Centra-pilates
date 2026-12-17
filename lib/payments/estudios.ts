import { CON_MERCADOPAGO } from "../pasarela.ts";

// Centra Payments está en prueba: solo lo ven, y solo les responde el servidor, estos estudios.
// Abrirlo a más estudios es añadir su id aquí; abrirlo a todos, quitar este fichero.
// Centra: Payments es Stripe Connect (España). Con Mercado Pago queda apagado para todos.
const ESTUDIOS_CON_PAYMENTS = new Set([
  "studio-1", // Pilates Boutique
]);

export function paymentsActivo(studioId: string | null | undefined): boolean {
  if (CON_MERCADOPAGO) return false;
  return !!studioId && ESTUDIOS_CON_PAYMENTS.has(studioId);
}

/** Centra Payments con Mercado Pago: para todos los estudios cuando el servidor cobra con MP. */
export function paymentsMercadoPagoActivo(): boolean {
  return CON_MERCADOPAGO;
}

/** Si el estudio ve Centra Payments (Configuración › Pagos): con Mercado Pago, todos; con Stripe, los de la lista. */
export function paymentsVisible(studioId: string | null | undefined): boolean {
  return paymentsMercadoPagoActivo() || paymentsActivo(studioId);
}
