// Lo que ve el panel en «Asistencia con huella»: si está encendida, los
// lectores, qué ID es qué clienta, los ID que marcaron sin estar vinculados y
// las marcaciones del día. Service-role, SIEMPRE acotado al estudio de la sesión.

import type { SupabaseClient } from '@supabase/supabase-js';
import { COLS_SESION, detallar, type FilaSesion } from '@/lib/acceso/escanear-servidor';
import { finDelDiaEstudio, inicioDelDiaEstudio } from '@/lib/utils';
import { aEquipo, COLS_EQUIPO, type EquipoHuella } from '@/lib/huella/equipos-servidor';

type Admin = SupabaseClient;

export interface VinculoHuella { pin: string; socioId: string; nombre: string; creadoEn: string }
export interface MarcacionDelDia {
  id: number;
  pin: string;
  fuente: string;
  marcadaEn: string;
  alumna: { id: string; nombre: string } | null;
  resultado: 'PERMITIDO' | 'REVISAR' | 'DENEGADO' | null;
  motivo: string | null;
  asistenciaMarcada: boolean;
  clase: { nombre: string; inicio: string; sala: string | null } | null;
}
export interface EstadoHuella {
  activa: boolean;
  equipos: EquipoHuella[];
  vinculos: VinculoHuella[];
  /** ID que marcaron en los últimos 30 días y no son de ninguna clienta. */
  sinVincular: { pin: string; ultimaVez: string; veces: number }[];
  marcaciones: MarcacionDelDia[];
}

const nombreDe = (s: { nombre: string; apellidos: string | null }) => [s.nombre, s.apellidos].filter(Boolean).join(' ');

export async function estadoHuella(admin: Admin, studioId: string, dia: string): Promise<EstadoHuella> {
  const hace30 = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const [est, equipos, vinculos, delDia, recientes] = await Promise.all([
    admin.from('studios').select('asistencia_huella').eq('id', studioId).single(),
    admin.from('huella_equipos').select(COLS_EQUIPO).eq('studio_id', studioId).order('creado_en'),
    admin.from('huella_vinculos').select('pin, socio_id, creado_en').eq('studio_id', studioId),
    admin.from('huella_marcaciones')
      .select('id, pin, fuente, marcada_en, socio_id, escaneo_id, resultado, motivo, asistencia_marcada')
      .eq('studio_id', studioId)
      .gte('marcada_en', inicioDelDiaEstudio(dia)).lt('marcada_en', finDelDiaEstudio(dia))
      .order('marcada_en', { ascending: false }).limit(200),
    admin.from('huella_marcaciones').select('pin, marcada_en')
      .eq('studio_id', studioId).eq('motivo', 'HUELLA_NO_VINCULADA').gte('marcada_en', hace30)
      .order('marcada_en', { ascending: false }).limit(500),
  ]);
  for (const r of [est, equipos, vinculos, delDia, recientes]) if (r.error) throw r.error;

  const filasV = (vinculos.data ?? []) as { pin: string; socio_id: string; creado_en: string }[];
  const filasM = (delDia.data ?? []) as {
    id: number; pin: string; fuente: string; marcada_en: string; socio_id: string | null; escaneo_id: number | null;
    resultado: MarcacionDelDia['resultado']; motivo: string | null; asistencia_marcada: boolean;
  }[];

  const socioIds = [...new Set([...filasV.map(v => v.socio_id), ...filasM.map(m => m.socio_id).filter((x): x is string => !!x)])];
  const escaneoIds = filasM.map(m => m.escaneo_id).filter((x): x is number => x != null);
  const [socias, escaneos] = await Promise.all([
    socioIds.length
      ? admin.from('socios').select('id, nombre, apellidos').eq('studio_id', studioId).in('id', socioIds)
        .then(({ data }) => new Map(((data ?? []) as { id: string; nombre: string; apellidos: string | null }[]).map(s => [s.id, nombreDe(s)])))
      : Promise.resolve(new Map<string, string>()),
    escaneoIds.length
      ? admin.from('accesos_escaneos').select('id, sesion_id').eq('studio_id', studioId).in('id', escaneoIds)
        .then(({ data }) => new Map(((data ?? []) as { id: number; sesion_id: string | null }[]).map(e => [e.id, e.sesion_id])))
      : Promise.resolve(new Map<number, string | null>()),
  ]);
  const sesionIds = [...new Set([...escaneos.values()].filter((x): x is string => !!x))];
  const clases = sesionIds.length
    ? await admin.from('sesiones').select(COLS_SESION).eq('studio_id', studioId).in('id', sesionIds)
      .then(({ data }) => detallar(admin, studioId, (data ?? []) as FilaSesion[]))
    : new Map();

  const vinculados = new Set(filasV.map(v => v.pin));
  const sinVincular = new Map<string, { pin: string; ultimaVez: string; veces: number }>();
  for (const r of (recientes.data ?? []) as { pin: string; marcada_en: string }[]) {
    if (vinculados.has(r.pin)) continue;
    const ya = sinVincular.get(r.pin);
    if (ya) ya.veces++;
    else sinVincular.set(r.pin, { pin: r.pin, ultimaVez: r.marcada_en, veces: 1 });
  }

  return {
    activa: (est.data as { asistencia_huella: boolean | null }).asistencia_huella === true,
    equipos: ((equipos.data ?? []) as Parameters<typeof aEquipo>[0][]).map(aEquipo),
    vinculos: filasV
      .map(v => ({ pin: v.pin, socioId: v.socio_id, nombre: socias.get(v.socio_id) || 'Cliente', creadoEn: v.creado_en }))
      .sort((a, b) => a.pin.localeCompare(b.pin, 'es', { numeric: true })),
    sinVincular: [...sinVincular.values()],
    marcaciones: filasM.map(m => {
      const sesionId = m.escaneo_id != null ? escaneos.get(m.escaneo_id) : null;
      const c = sesionId ? clases.get(sesionId) : undefined;
      return {
        id: m.id, pin: m.pin, fuente: m.fuente, marcadaEn: m.marcada_en,
        alumna: m.socio_id ? { id: m.socio_id, nombre: socias.get(m.socio_id) || 'Cliente' } : null,
        resultado: m.resultado, motivo: m.motivo, asistenciaMarcada: m.asistencia_marcada,
        clase: c ? { nombre: c.nombre, inicio: c.inicio, sala: c.sala } : null,
      };
    }),
  };
}
