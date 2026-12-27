// Comprar sin cuenta (invitada) con Mercado Pago: qué se acepta del formulario.
// Puro: lo usan el checkout y los tests. Mismos criterios que
// `/api/public/checkout-embebido` (la puerta de Stripe):
//
//   · El email decide a qué ficha va lo comprado, así que se valida en serio y
//     sin `%` ni `_` (en PostgREST son comodines de `ilike`). Se normaliza una vez.
//   · El nombre es obligatorio: con él nace la ficha.
//   · El teléfono es un dato de contacto: si no encaja, no viaja, pero no frena.
//   · Lo demás (origen del enlace, sesión del widget, «información adicional»)
//     solo se guarda si tiene forma; si no, se descarta.
import { telefonoValido } from '../csv.ts';
import {
  altaSinPoderDecidir, comprobarEdadAlta, MENSAJE_EDAD_NO_DECLARADA, MENSAJE_MENOR, MENSAJE_POLITICA_NO_DISPONIBLE, type PoliticaDatos,
} from '../politica-datos.ts';
import { decidirAltaDeMenor, MENSAJE_AUTORIZACION_NO_DISPONIBLE } from '../menores/autorizacion-tutor.ts';

export const EMAIL_INVITADA = /^[^\s@%_]+@[^\s@%_]+\.[^\s@%_]+$/;
const ORIGEN_VALIDO = /^[A-Za-z0-9_-]{1,40}$/;
const SESION_WIDGET = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

export interface DatosInvitada {
  email: string;
  nombre: string;
  telefono: string | null;
  origenLead: string | null;
  widgetSesion: string | null;
  datosAdicionales: { genero: string | null; comoConociste: string | null; codigoPostal: string | null; fechaNacimiento: string | null };
}

const texto = (v: unknown, max: number): string | null => {
  if (typeof v !== 'string') return null;
  const t = v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  return t && t.length <= max ? t : null;
};

export function leerDatosInvitada(b: Record<string, unknown>):
  { ok: true; datos: DatosInvitada } | { ok: false; error: string } {
  const emailCrudo = typeof b.socioEmail === 'string' ? b.socioEmail.trim() : '';
  if (!emailCrudo || emailCrudo.length > 200 || !EMAIL_INVITADA.test(emailCrudo)) return { ok: false, error: 'Email no válido' };
  const nombre = texto(b.socioNombre, 120);
  if (!nombre) return { ok: false, error: 'Escribí tu nombre y apellido.' };
  const tel = texto(b.socioTelefono, 32);
  const fecha = texto(b.fechaNacimiento, 10);
  return {
    ok: true,
    datos: {
      email: emailCrudo.toLowerCase(),
      nombre,
      telefono: tel && telefonoValido(tel) ? tel : null,
      origenLead: typeof b.origenLead === 'string' && ORIGEN_VALIDO.test(b.origenLead) ? b.origenLead : null,
      widgetSesion: typeof b.widgetSesion === 'string' && SESION_WIDGET.test(b.widgetSesion) ? b.widgetSesion : null,
      datosAdicionales: {
        genero: texto(b.genero, 40),
        comoConociste: texto(b.comoConociste, 120),
        codigoPostal: texto(b.codigoPostal, 12),
        fechaNacimiento: fecha && FECHA_ISO.test(fecha) && !Number.isNaN(Date.parse(fecha)) ? fecha : null,
      },
    },
  };
}

/**
 * ¿La política de menores del estudio impide vender a esta ficha nueva? Mismas reglas, códigos y orden que
 * `/api/public/checkout-embebido`. `null` = puede pagar. Quien ya tiene ficha no pasa por aquí.
 */
export function rechazoPorEdadInvitada(
  politica: PoliticaDatos, d: { fechaNacimiento: string | null; mayorDeEdad?: unknown }, hoy: Date | string,
): { status: number; error: string; codigo: string } | null {
  const edad = comprobarEdadAlta(politica, d, hoy, true);
  if (edad === 'MENOR') return { status: 422, error: MENSAJE_MENOR, codigo: 'MENOR_DE_EDAD' };
  if (altaSinPoderDecidir(politica, d, hoy)) return { status: 503, error: MENSAJE_POLITICA_NO_DISPONIBLE, codigo: 'POLITICA_NO_DISPONIBLE' };
  if (!decidirAltaDeMenor(politica, d.fechaNacimiento, null, hoy).ok) {
    return { status: 422, error: MENSAJE_AUTORIZACION_NO_DISPONIBLE, codigo: 'AUTORIZACION_TUTOR_REQUERIDA' };
  }
  if (edad === 'EDAD_NO_DECLARADA') return { status: 422, error: MENSAJE_EDAD_NO_DECLARADA, codigo: 'EDAD_NO_DECLARADA' };
  return null;
}
