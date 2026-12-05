import 'server-only';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { estadoConsentimientoSalud } from './consentimiento';
import { MAX_EJERCICIOS_CASA, ejerciciosParaLaAlumna, type EjercicioParaCasa, type FilaNotaConEjercicios } from './ejercicios-casa';

// Los ejercicios para casa de UNA alumna, para su app.
//
// Service-role: la RLS de `notas_progreso` es de personal (PROPIETARIO /
// INSTRUCTOR) y la alumna no tiene grant. Por eso quien llama tiene que haber
// sacado `socioId` de la SESIÓN de la alumna (`socioAutenticado`), nunca del
// cuerpo de la petición, y aquí se filtra siempre por estudio y socia.
//
// `SIN_CONSENTIMIENTO`: mismo criterio que `tiene_consentimiento_salud()`; sin
// él la pantalla lo dice en vez de enseñar una lista vacía que mentiría.
export type EjerciciosDeLaAlumna =
  | { consentimiento: 'SIN_CONSENTIMIENTO' }
  | { consentimiento: 'VIGENTE'; ejercicios: EjercicioParaCasa[] };

export async function ejerciciosCasaDeAlumna(studioId: string, socioId: string): Promise<EjerciciosDeLaAlumna> {
  const admin = getSupabaseAdmin();
  if (!admin) throw new Error('Sin base de datos');

  const { data: socia, error: eSocia } = await admin.from('socios')
    .select('consentimiento_salud_fecha, consentimiento_salud_revocado_en')
    .eq('id', socioId).eq('studio_id', studioId).maybeSingle();
  if (eSocia) throw eSocia;
  const estado = estadoConsentimientoSalud({
    fecha: (socia?.consentimiento_salud_fecha as string | null) ?? null,
    revocadoEn: (socia?.consentimiento_salud_revocado_en as string | null) ?? null,
  });
  if (estado !== 'VIGENTE') return { consentimiento: 'SIN_CONSENTIMIENTO' };

  const { data, error } = await admin.from('notas_progreso')
    .select('id, creada_en, ejercicios_casa, instructor_id')
    .eq('studio_id', studioId)
    .eq('socio_id', socioId)
    .not('ejercicios_casa', 'is', null)
    .order('creada_en', { ascending: false })
    .limit(MAX_EJERCICIOS_CASA);
  if (error) throw error;
  const filas = (data ?? []) as FilaNotaConEjercicios[];

  const ids = [...new Set(filas.map((f) => f.instructor_id).filter((x): x is string => !!x))];
  const nombres = new Map<string, string>();
  if (ids.length > 0) {
    const { data: ins, error: eIns } = await admin.from('instructores')
      .select('id, nombre').eq('studio_id', studioId).in('id', ids);
    if (eIns) throw eIns;
    for (const i of (ins ?? []) as { id: string; nombre: string | null }[]) {
      // Solo el nombre de pila: es lo que ella conoce y no expone el apellido de nadie.
      const pila = (i.nombre ?? '').trim().split(/\s+/)[0];
      if (pila) nombres.set(i.id, pila);
    }
  }

  return { consentimiento: 'VIGENTE', ejercicios: ejerciciosParaLaAlumna(filas, nombres) };
}
