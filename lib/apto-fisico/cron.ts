// Apto físico (5-dic-2026): aviso a la alumna y al mostrador DIAS_AVISO días antes
// de que venza su apto físico y el mismo día. Lo llama el cron del despliegue
// (deploy/crontab, `apto-fisico`) una vez al día. Regla de negocio, no de reloj: si
// un día no corre, ese aviso no sale, pero el panel sigue enseñando la pastilla con
// el estado real (`estadoApto`), que no depende de este cron. El dedupKey por
// alumna, fecha y momento evita repetirlo si corre dos veces.
import type { SupabaseClient } from '@supabase/supabase-js';
import { emitirAptoFisicoVence } from '@/lib/notifications/emit';
import { hoyEnEstudio, masDias } from '@/lib/utils';
import { cuandoVence, diasDeAviso } from './reglas.ts';

interface FilaApto {
  id: string;
  studio_id: string;
  nombre: string | null;
  apto_fisico_vence: string;
}

export async function barrerAptosFisicos(admin: SupabaseClient): Promise<{ revisadas: number; avisadas: number; errores: number }> {
  const hoy = hoyEnEstudio();
  const dias = diasDeAviso(hoy, masDias);
  const { data, error } = await admin.from('socios')
    .select('id, studio_id, nombre, apto_fisico_vence')
    .in('apto_fisico_vence', [dias.antes, dias.hoy])
    .eq('activo', true)
    .is('borrado_en', null)
    .limit(5000);
  if (error) throw new Error(`apto físico: ${error.message}`);
  const filas = (data ?? []) as FilaApto[];
  if (filas.length === 0) return { revisadas: 0, avisadas: 0, errores: 0 };

  const estudios = [...new Set(filas.map((f) => f.studio_id))];
  const { data: sts, error: e2 } = await admin.from('studios').select('id, slug').in('id', estudios);
  if (e2) throw new Error(`apto físico (estudios): ${e2.message}`);
  const slugDe = new Map((sts ?? []).map((s: { id: string; slug: string | null }) => [s.id, s.slug ?? '']));

  let avisadas = 0;
  let errores = 0;
  for (const f of filas) {
    const momento = f.apto_fisico_vence === dias.hoy ? 'hoy' : 'antes';
    try {
      const ok = await emitirAptoFisicoVence(admin, {
        studioId: f.studio_id,
        socioId: f.id,
        socia: (f.nombre ?? '').trim() || 'una alumna',
        slug: slugDe.get(f.studio_id) ?? '',
        vence: f.apto_fisico_vence,
        momento,
        cuando: cuandoVence(momento, f.apto_fisico_vence),
      });
      if (ok) avisadas++;
    } catch {
      errores++;
    }
  }
  return { revisadas: filas.length, avisadas, errores };
}
