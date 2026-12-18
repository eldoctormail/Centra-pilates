// Lee el máximo de cuotas del estudio para la preferencia de Mercado Pago.
// Si la lectura falla (p. ej. un servidor que todavía no corrió la migración
// 20261218120000), el pago sigue como antes: lo que ofrezca Mercado Pago.

import type { SupabaseClient } from '@supabase/supabase-js';
import { normalizarCuotasMax, type CuotasMax } from './cuotas.ts';

export async function cuotasMaxDelEstudio(admin: SupabaseClient, studioId: string): Promise<CuotasMax | null> {
  try {
    const { data, error } = await admin.from('studios').select('mp_cuotas_max').eq('id', studioId).maybeSingle();
    if (error || !data) return null;
    return normalizarCuotasMax((data as { mp_cuotas_max: unknown }).mp_cuotas_max);
  } catch {
    return null;
  }
}
