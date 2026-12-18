// Cuotas con tarjeta en el Checkout de Mercado Pago.
//
// El estudio elige hasta cuántas cuotas ofrece (`studios.mp_cuotas_max`, en
// Apps e integraciones › Mercado Pago). NULL = lo que ofrezca Mercado Pago, que
// es como funcionaba antes. En la preferencia va como
// `payment_methods.installments` (el máximo que ve la alumna). El interés lo paga
// la alumna, salvo «cuotas sin interés» activadas en la cuenta de Mercado Pago:
// el estudio cobra el precio entero igual.

/** Opciones que acepta la base (CHECK studios_mp_cuotas_max_valida). */
export const OPCIONES_CUOTAS = [1, 3, 6, 9, 12] as const;
export type CuotasMax = (typeof OPCIONES_CUOTAS)[number];

/** Lo que viene de la base o del cuerpo de la petición → una opción válida, o null (lo que ofrezca MP). */
export function normalizarCuotasMax(v: unknown): CuotasMax | null {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof n === 'number' && (OPCIONES_CUOTAS as readonly number[]).includes(n) ? (n as CuotasMax) : null;
}

/** ¿Es un valor que se puede guardar? (null = volver a lo de Mercado Pago). */
export function esCuotasMaxValida(v: unknown): v is CuotasMax | null {
  return v === null || normalizarCuotasMax(v) !== null;
}

/**
 * `payment_methods` de la preferencia: siempre sin cupones de efectivo (tardan
 * días en acreditarse) y, si el estudio fijó un máximo, ese máximo de cuotas.
 */
export function metodosDePago(cuotasMax: unknown): { excluded_payment_types: { id: string }[]; installments?: number } {
  const max = normalizarCuotasMax(cuotasMax);
  return { excluded_payment_types: [{ id: 'ticket' }], ...(max ? { installments: max } : {}) };
}

/** El texto para la propietaria. */
export function textoCuotas(cuotasMax: unknown): string {
  const max = normalizarCuotasMax(cuotasMax);
  if (max === null) return 'Las que ofrezca Mercado Pago';
  if (max === 1) return 'Un solo pago';
  return `Hasta ${max} cuotas`;
}
