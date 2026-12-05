// Qué cuotas de una alumna tienen el débito automático de Mercado Pago autorizado. Sin `server-only` ni `@/`: lo usa
// `contextoCobroAlumna` (lib/billing/cobro-recibo-alumna-servidor.ts), que se prueba con `node --test`.

import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Lectura tolerante: ante un error (o sin la migración aplicada), ninguna. Así una tabla que falta no deja a la alumna
 * sin poder pagar; lo peor es que se le ofrezca pagar a mano y el cobro del débito quede como sobrante (se avisa y se
 * devuelve).
 */
export async function cuotasConDebito(admin: SupabaseClient, studioId: string, socioId: string): Promise<Set<string>> {
  try {
    const { data, error } = await admin.from('debitos_cuota').select('suscripcion_id')
      .eq('studio_id', studioId).eq('socio_id', socioId).eq('estado', 'authorized');
    if (error) return new Set();
    return new Set(((data ?? []) as { suscripcion_id: string }[]).map((f) => f.suscripcion_id));
  } catch {
    return new Set();
  }
}
