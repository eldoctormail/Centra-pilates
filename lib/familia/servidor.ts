// Cuentas familiares: lecturas y escrituras de `socios_familia` (solo service_role).
// Las reglas están en `./reglas.ts`; la cerradura final es el trigger de la migración
// 20261218220000. Quién llama ya pasó su control: el panel con `verificarSesionStaff`
// + `puedeGestionarClientas`, el portal con la titular sacada del JWT.

import type { SupabaseClient } from '@supabase/supabase-js';
import {
  MAX_A_CARGO, personaParaActuar, rechazoAlVincular, TEXTO_RECHAZO_VINCULO, type VinculoFamilia,
} from './reglas.ts';

type Fila = { titular_id: string; a_cargo_id: string; relacion: string | null };

const aVinculo = (f: Fila): VinculoFamilia => ({ titularId: f.titular_id, aCargoId: f.a_cargo_id });

const nombreDe = (s: { nombre?: string | null; apellidos?: string | null }) =>
  `${s.nombre ?? ''} ${s.apellidos ?? ''}`.trim() || 'Sin nombre';

export interface PersonaFamilia { id: string; nombre: string; relacion: string | null }

/** Lo que el panel enseña en la ficha de una clienta. */
export interface FamiliaDeClienta {
  /** Si ella está a cargo de alguien, quién. */
  titular: PersonaFamilia | null;
  /** Si ella es titular, las personas a su cargo. */
  aCargo: PersonaFamilia[];
}

async function socias(admin: SupabaseClient, studioId: string, ids: string[]) {
  if (ids.length === 0) return new Map<string, { nombre: string; authUserId: string | null }>();
  const { data, error } = await admin.from('socios').select('id, nombre, apellidos, auth_user_id')
    .eq('studio_id', studioId).in('id', ids).is('borrado_en', null);
  if (error) throw new Error(error.message);
  return new Map((data ?? []).map((s) => [s.id as string, { nombre: nombreDe(s), authUserId: (s.auth_user_id as string | null) ?? null }]));
}

export async function familiaDeClienta(admin: SupabaseClient, studioId: string, socioId: string): Promise<FamiliaDeClienta> {
  // Dos lecturas y no un `.or()` con el id dentro del filtro: el id llega del panel y no se interpola en PostgREST.
  const [comoTitular, comoACargoRes] = await Promise.all([
    admin.from('socios_familia').select('titular_id, a_cargo_id, relacion').eq('studio_id', studioId).eq('titular_id', socioId),
    admin.from('socios_familia').select('titular_id, a_cargo_id, relacion').eq('studio_id', studioId).eq('a_cargo_id', socioId),
  ]);
  if (comoTitular.error) throw new Error(comoTitular.error.message);
  if (comoACargoRes.error) throw new Error(comoACargoRes.error.message);
  const filas = [...(comoTitular.data ?? []), ...(comoACargoRes.data ?? [])] as Fila[];
  const nombres = await socias(admin, studioId, [...new Set(filas.flatMap((f) => [f.titular_id, f.a_cargo_id]))]);
  const comoACargo = filas.find((f) => f.a_cargo_id === socioId);
  const titular = comoACargo && nombres.has(comoACargo.titular_id)
    ? { id: comoACargo.titular_id, nombre: nombres.get(comoACargo.titular_id)!.nombre, relacion: comoACargo.relacion }
    : null;
  const aCargo = filas.filter((f) => f.titular_id === socioId && nombres.has(f.a_cargo_id))
    .map((f) => ({ id: f.a_cargo_id, nombre: nombres.get(f.a_cargo_id)!.nombre, relacion: f.relacion }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return { titular, aCargo };
}

export async function vincularFamilia(admin: SupabaseClient, p: {
  studioId: string; titularId: string; aCargoId: string; relacion: string | null; creadoPor: string;
}): Promise<{ ok: true } | { error: string; status: number }> {
  const existen = await socias(admin, p.studioId, [p.titularId, p.aCargoId]);
  if (!existen.has(p.titularId) || !existen.has(p.aCargoId)) return { error: 'No encontramos a ese cliente en tu estudio.', status: 404 };
  const { data, error } = await admin.from('socios_familia').select('titular_id, a_cargo_id, relacion').eq('studio_id', p.studioId);
  if (error) throw new Error(error.message);
  const rechazo = rechazoAlVincular(((data ?? []) as Fila[]).map(aVinculo), p.titularId, p.aCargoId);
  if (rechazo) return { error: TEXTO_RECHAZO_VINCULO[rechazo], status: 409 };
  const { error: errIns } = await admin.from('socios_familia').insert({
    studio_id: p.studioId, titular_id: p.titularId, a_cargo_id: p.aCargoId, relacion: p.relacion, creado_por: p.creadoPor,
  });
  if (errIns) {
    // Carrera con otra alta: la clave primaria o el trigger dicen lo mismo que las reglas.
    if (errIns.code === '23505') return { error: TEXTO_RECHAZO_VINCULO['ya-a-cargo'], status: 409 };
    if (errIns.code === '23514') return { error: 'Ese vínculo ya no se puede crear: alguien cambió la familia recién. Recargá y probá de nuevo.', status: 409 };
    throw new Error(errIns.message);
  }
  return { ok: true };
}

export async function desvincularFamilia(admin: SupabaseClient, p: { studioId: string; aCargoId: string }): Promise<void> {
  const { error } = await admin.from('socios_familia').delete().eq('studio_id', p.studioId).eq('a_cargo_id', p.aCargoId);
  if (error) throw new Error(error.message);
}

/**
 * Para quién actúa la titular (sacada del JWT) y con qué cuenta. `authUserId` es el de
 * LA PERSONA POR LA QUE ACTÚA (null si no tiene cuenta): es lo que espera
 * `validarSociaPublica`, igual que los caminos OAuth, después de haber autorizado aquí.
 * null = no es nadie a cargo de ella.
 */
export async function actuarPor(admin: SupabaseClient, p: {
  studioId: string; titularId: string; titularAuthUserId: string; pedido: string | null | undefined;
}): Promise<{ socioId: string; authUserId: string | null; esFamiliar: boolean } | null> {
  const pedido = typeof p.pedido === 'string' ? p.pedido.trim() : '';
  if (!pedido || pedido === p.titularId) return { socioId: p.titularId, authUserId: p.titularAuthUserId, esFamiliar: false };
  const { data, error } = await admin.from('socios_familia').select('titular_id, a_cargo_id, relacion')
    .eq('studio_id', p.studioId).eq('titular_id', p.titularId);
  if (error) throw new Error(error.message);
  const socioId = personaParaActuar(((data ?? []) as Fila[]).map(aVinculo), p.titularId, pedido);
  if (!socioId) return null;
  const ficha = (await socias(admin, p.studioId, [socioId])).get(socioId);
  if (!ficha) return null;
  return { socioId, authUserId: ficha.authUserId, esFamiliar: true };
}

export interface ReservaFamiliar { id: string; inicio: string; clase: string; estado: string }
export interface PackFamiliar { id: string; nombre: string; sesionesRestantes: number | null; vence: string | null }
export interface PersonaACargoPortal extends PersonaFamilia { reservas: ReservaFamiliar[]; packs: PackFamiliar[] }

const ESTADOS_VIVOS = ['CONFIRMADA', 'LISTA_ESPERA', 'PENDIENTE_APROBACION'];

/** Lo que la titular ve en «Mi familia»: cada persona a su cargo, sus próximas clases y sus packs. */
export async function familiaParaPortal(admin: SupabaseClient, studioId: string, titularId: string): Promise<PersonaACargoPortal[]> {
  const { aCargo } = await familiaDeClienta(admin, studioId, titularId);
  const ids = aCargo.map((x) => x.id).slice(0, MAX_A_CARGO);
  if (ids.length === 0) return [];
  const ahora = new Date().toISOString();
  const [res, sus] = await Promise.all([
    admin.from('reservas').select('id, socio_id, estado, sesiones!inner(inicio, cancelada, tipos_clase(nombre))')
      .eq('studio_id', studioId).in('socio_id', ids).in('estado', ESTADOS_VIVOS)
      .gte('sesiones.inicio', ahora).order('creado_en', { ascending: true }).limit(200),
    admin.from('suscripciones').select('id, socio_id, plan_id, sesiones_restantes, fecha_fin')
      .eq('studio_id', studioId).in('socio_id', ids).eq('estado', 'ACTIVA'),
  ]);
  if (res.error) throw new Error(res.error.message);
  if (sus.error) throw new Error(sus.error.message);
  const planIds = [...new Set((sus.data ?? []).map((s) => s.plan_id as string | null).filter((x): x is string => !!x))];
  const planes = new Map<string, string>();
  if (planIds.length > 0) {
    const { data, error } = await admin.from('planes_tarifa').select('id, nombre').eq('studio_id', studioId).in('id', planIds);
    if (error) throw new Error(error.message);
    for (const pl of data ?? []) planes.set(pl.id as string, pl.nombre as string);
  }
  type FilaReserva = { id: string; socio_id: string; estado: string; sesiones: { inicio: string; cancelada: boolean | null; tipos_clase: { nombre: string } | null } };
  const reservas = ((res.data ?? []) as unknown as FilaReserva[]).filter((r) => r.sesiones && r.sesiones.cancelada !== true);
  return aCargo.map((persona) => ({
    ...persona,
    reservas: reservas.filter((r) => r.socio_id === persona.id)
      .map((r) => ({ id: r.id, inicio: r.sesiones.inicio, clase: r.sesiones.tipos_clase?.nombre ?? 'Clase', estado: r.estado }))
      .sort((a, b) => a.inicio.localeCompare(b.inicio)),
    packs: (sus.data ?? []).filter((s) => s.socio_id === persona.id).map((s) => ({
      id: s.id as string,
      nombre: (s.plan_id && planes.get(s.plan_id as string)) || 'Plan',
      sesionesRestantes: (s.sesiones_restantes as number | null) ?? null,
      vence: (s.fecha_fin as string | null) ?? null,
    })),
  }));
}
