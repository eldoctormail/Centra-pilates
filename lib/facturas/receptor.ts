// Datos del destinatario que exige su factura (RD 1619/2012, arts. 6 y 7). Lo usan el servidor (que decide) y el
// panel (que avisa antes), para que digan lo mismo. Import relativo: `node --test` no resuelve el alias `@/`.
//
// Con NIF la factura es completa (F1) y necesita domicilio. Sin NIF es simplificada (F2) y no pide ninguno de los
// dos. Nunca se convierte una en otra para saltarse el dato que falta: la completa espera.

// Solo con formato de España: la regla es de su reglamento. En Argentina tener el DNI cargado es lo normal y no pide
// domicilio, así que la factura sale igual; si la ficha tiene dirección, se guarda y se imprime.

import { LOCALE, esArgentina } from '../locale.ts';

/** ¿El país de la instalación exige el domicilio del destinatario en la factura completa? */
export function exigeDomicilioReceptor(locale: string = LOCALE): boolean {
  return !esArgentina(locale);
}

export function faltaDomicilioReceptor(
  s: { nif?: string | null; direccion?: string | null } | null | undefined, locale: string = LOCALE,
): boolean {
  return exigeDomicilioReceptor(locale) && !!s?.nif?.trim() && !s.direccion?.trim();
}

export const MENSAJE_FALTA_DOMICILIO =
  'Falta la dirección del cliente, así que su factura completa queda pendiente. Completala en su ficha y hacela desde allí.';
