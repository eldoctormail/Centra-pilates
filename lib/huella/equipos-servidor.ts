// Quién es el lector que llama, y la configuración de la huella del estudio.
//
// El protocolo Push de ZKTeco no lleva contraseña: el equipo dice su número de
// serie y nada más. Por eso solo se acepta un número de serie que el estudio dio
// de alta, activo, con la función encendida en ESE estudio. La otra puerta
// (`/api/huella/marcaciones`, para un programa puente) va con un token por
// equipo, del que se guarda solo el sha256.

import { createHash, randomBytes } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';

type Admin = SupabaseClient;

export interface EquipoHuella {
  id: string;
  studioId: string;
  numeroSerie: string;
  nombre: string;
  activo: boolean;
  creadoEn: string;
  ultimoContactoEn: string | null;
  conToken: boolean;
}

interface FilaEquipo {
  id: string; studio_id: string; numero_serie: string; nombre: string; activo: boolean;
  creado_en: string; ultimo_contacto_en: string | null; token_hash: string | null;
}

export const COLS_EQUIPO = 'id, studio_id, numero_serie, nombre, activo, creado_en, ultimo_contacto_en, token_hash';

export const aEquipo = (f: FilaEquipo): EquipoHuella => ({
  id: f.id, studioId: f.studio_id, numeroSerie: f.numero_serie, nombre: f.nombre, activo: f.activo,
  creadoEn: f.creado_en, ultimoContactoEn: f.ultimo_contacto_en, conToken: !!f.token_hash,
});

export const hashToken = (token: string) => createHash('sha256').update(token, 'utf8').digest('hex');

/** Token del programa puente: se enseña una sola vez. */
export function nuevoToken(): string {
  return `zkh_${randomBytes(24).toString('base64url')}`;
}

async function estudioConHuella(admin: Admin, studioId: string): Promise<boolean> {
  const { data } = await admin.from('studios').select('asistencia_huella').eq('id', studioId).maybeSingle();
  return (data as { asistencia_huella: boolean | null } | null)?.asistencia_huella === true;
}

/** El equipo que puede mandar marcaciones, o `null` (desconocido, apagado, o el estudio no lo usa). */
export async function equipoAutorizadoPorSerie(admin: Admin, numeroSerie: string): Promise<EquipoHuella | null> {
  const { data, error } = await admin.from('huella_equipos').select(COLS_EQUIPO).eq('numero_serie', numeroSerie).maybeSingle();
  if (error) throw error;
  if (!data || !(data as FilaEquipo).activo) return null;
  const eq = aEquipo(data as FilaEquipo);
  return (await estudioConHuella(admin, eq.studioId)) ? eq : null;
}

export async function equipoAutorizadoPorToken(admin: Admin, token: string): Promise<EquipoHuella | null> {
  if (!/^zkh_[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const { data, error } = await admin.from('huella_equipos').select(COLS_EQUIPO).eq('token_hash', hashToken(token)).maybeSingle();
  if (error) throw error;
  if (!data || !(data as FilaEquipo).activo) return null;
  const eq = aEquipo(data as FilaEquipo);
  return (await estudioConHuella(admin, eq.studioId)) ? eq : null;
}

/** «Última conexión» en la pantalla. Como mucho una escritura por minuto por equipo. */
export async function anotarContacto(admin: Admin, equipoId: string, ahora: Date = new Date()): Promise<void> {
  const haceUnMinuto = new Date(ahora.getTime() - 60_000).toISOString();
  const { error } = await admin.from('huella_equipos').update({ ultimo_contacto_en: ahora.toISOString() })
    .eq('id', equipoId).or(`ultimo_contacto_en.is.null,ultimo_contacto_en.lt.${haceUnMinuto}`);
  if (error) console.error('[huella] no se pudo anotar el contacto', error.message);
}
