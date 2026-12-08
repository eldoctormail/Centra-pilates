// Una marcación del lector de huellas → asistencia en la clase reservada.
//
// Identificar es lo único propio: el ID de usuario del lector (PIN) se busca en
// `huella_vinculos`. A partir de ahí manda la regla del QR de la puerta
// (`accesoDeSocia`, lib/acceso/escanear-servidor.ts): su reserva para la clase
// de ese momento —desde una hora antes del inicio hasta que termina— decide.
// Con reserva confirmada o clase fija se marca ASISTIDA (`checkinPublico`, el
// check-in de siempre, idempotente); sin reserva, con la ficha desactivada o la
// cuota impaga (si el estudio bloquea por impago) no se marca nada y queda en el
// historial de accesos para que recepción lo vea. Nunca se escribe «no vino».
//
// Duplicados: el lector reenvía lo que cree no entregado. La clave única de
// `huella_marcaciones` (estudio, fuente, PIN, hora) hace que la segunda vez no
// se procese. Si el proceso falla a medias, se borra la fila para que el
// reenvío lo vuelva a intentar.
//
// Service-role: las tablas de la huella no tienen grants para el cliente.

import type { SupabaseClient } from '@supabase/supabase-js';
import { checkinPublico } from '@/lib/db/supabase-data-admin';
import {
  accesoDeSocia, estudio, registrar, type Actor, type ClaseDetalle, type Marcadores,
} from '@/lib/acceso/escanear-servidor';
import type { MotivoAcceso, Veredicto } from '@/lib/acceso/evaluar-acceso';
import { horaParaProcesar } from '@/lib/huella/adms';

type Admin = SupabaseClient;

/** `fuente` de las pruebas del panel: nunca choca con el id de un equipo (`zk-…`). */
export const FUENTE_SIMULADOR = 'simulador';

export interface EntradaMarcacion {
  studioId: string;
  /** Id del equipo, o `FUENTE_SIMULADOR`. */
  fuente: string;
  pin: string;
  /** Instante ISO de la marcación (hora del equipo ya convertida). */
  marcadaEn: string;
  /** Desde cuándo está el equipo dado de alta: lo de antes no se procesa. */
  equipoDesde?: string | null;
  ahora?: Date;
}

export type ResultadoMarcacion =
  | { estado: 'duplicada' }
  | { estado: 'antigua' }
  | {
    estado: 'procesada';
    resultado: Veredicto;
    motivo: MotivoAcceso | 'ESTADO_A_REVISAR';
    asistenciaMarcada: boolean;
    alumna: { id: string; nombre: string } | null;
    clase: ClaseDetalle | null;
    errorAsistencia: string | null;
  };

/** El lector solo marca: ni abre la puerta ni aprueba reservas. */
function marcadoresHuella(studioId: string): Marcadores {
  return {
    async marcar(reservaId) {
      const r = await checkinPublico({ studioId, reservaId });
      return 'error' in r ? { ok: false, error: r.error ?? 'No se pudo registrar la asistencia.' } : { ok: true };
    },
  };
}

export function actorHuella(studioId: string): Actor {
  return { uid: null, rol: 'LECTOR_HUELLA', studioId, origen: 'HUELLA', puedeAprobar: false };
}

export async function procesarMarcacion(admin: Admin, e: EntradaMarcacion): Promise<ResultadoMarcacion> {
  const ahora = e.ahora ?? new Date();
  const hora = horaParaProcesar(e.marcadaEn, ahora, e.equipoDesde ?? null);
  if (!hora.procesar) return { estado: 'antigua' };

  // La fila primero: es la que dice «esta ya la vi».
  const { data: insertadas, error: eIns } = await admin.from('huella_marcaciones')
    .upsert(
      { studio_id: e.studioId, fuente: e.fuente, pin: e.pin, marcada_en: e.marcadaEn },
      { onConflict: 'studio_id,fuente,pin,marcada_en', ignoreDuplicates: true },
    )
    .select('id');
  if (eIns) throw eIns;
  const filaId = (insertadas as { id: number }[] | null)?.[0]?.id;
  if (filaId == null) return { estado: 'duplicada' };

  try {
    const r = await evaluar(admin, e.studioId, e.pin, Date.parse(hora.instante));
    const { error: eUpd } = await admin.from('huella_marcaciones').update({
      socio_id: r.alumna?.id ?? null,
      escaneo_id: r.escaneoId,
      resultado: r.resultado,
      motivo: r.motivo,
      asistencia_marcada: r.asistenciaMarcada,
    }).eq('id', filaId);
    if (eUpd) console.error('[huella] no se pudo guardar el resultado', eUpd.message);
    const { escaneoId: _escaneo, ...resto } = r;
    return { estado: 'procesada', ...resto };
  } catch (err) {
    // Sin resultado, la fila no sirve: fuera, para que el reenvío lo intente otra vez.
    await admin.from('huella_marcaciones').delete().eq('id', filaId);
    throw err;
  }
}

async function evaluar(admin: Admin, studioId: string, pin: string, ahoraMs: number) {
  const actor = actorHuella(studioId);
  const sinVincular = async () => {
    const reg = await registrar(admin, actor, {
      ocurrido_en: new Date(ahoraMs).toISOString(),
      socio_id: null, sesion_id: null, reserva_id: null, resultado: 'DENEGADO', motivo: 'HUELLA_NO_VINCULADA',
    });
    return {
      escaneoId: reg.id, resultado: 'DENEGADO' as Veredicto, motivo: 'HUELLA_NO_VINCULADA' as MotivoAcceso,
      asistenciaMarcada: false, alumna: null, clase: null, errorAsistencia: null,
    };
  };

  const { data: vinculo, error: eV } = await admin.from('huella_vinculos')
    .select('socio_id').eq('studio_id', studioId).eq('pin', pin).maybeSingle();
  if (eV) throw eV;
  if (!vinculo) return sinVincular();
  const socioId = vinculo.socio_id as string;

  const { data: socia, error: eS } = await admin.from('socios')
    .select('nombre, apellidos, activo, borrado_en').eq('id', socioId).eq('studio_id', studioId).maybeSingle();
  if (eS) throw eS;
  if (!socia || socia.borrado_en) return sinVincular();
  const nombre = [socia.nombre, socia.apellidos].filter(Boolean).join(' ');

  const est = await estudio(admin, studioId);
  const r = await accesoDeSocia(admin, actor, marcadoresHuella(studioId), {
    socioId, socia: { activo: socia.activo as boolean | null }, alumna: { nombre, foto: null }, elegida: null, est, ahoraMs,
  });
  return {
    escaneoId: r.escaneoId, resultado: r.veredicto, motivo: r.motivo, asistenciaMarcada: r.asistenciaMarcada,
    alumna: { id: socioId, nombre }, clase: r.clase, errorAsistencia: r.errorAsistencia,
  };
}
