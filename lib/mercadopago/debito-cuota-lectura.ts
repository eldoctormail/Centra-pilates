// Qué cuotas de una alumna tienen el débito automático de Mercado Pago autorizado. Sin `server-only` ni `@/`: lo usa
// `contextoCobroAlumna` (lib/billing/cobro-recibo-alumna-servidor.ts), que se prueba con `node --test`.

import type { SupabaseClient } from '@supabase/supabase-js';
import { finReintentosDebito, loCobraElDebito } from './debito-cuota-reglas.ts';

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

/**
 * De estos recibos, los que va a cobrar (o está reintentando) el débito automático de Mercado Pago, con el último día de
 * reintentos. Lo usa el mostrador («Marcar cobrado») para no cobrar a mano lo que ya cobra el débito. Misma regla que la
 * app (`loCobraElDebito`). Tolerante: si no se puede leer, ninguno (el cobro a mano es decisión del estudio).
 */
export async function recibosQueCobraElDebito(
  admin: SupabaseClient, studioId: string, reciboIds: readonly string[], hoy: string,
): Promise<Map<string, string | null>> {
  const fuera = new Map<string, string | null>();
  if (reciboIds.length === 0) return fuera;
  try {
    const { data: recibos, error } = await admin.from('recibos')
      .select('id, estado, es_renovacion, suscripcion_id, fecha_vencimiento')
      .eq('studio_id', studioId).in('id', [...reciboIds]).eq('es_renovacion', true).eq('estado', 'PENDIENTE');
    if (error || !recibos?.length) return fuera;
    const filas = recibos as { id: string; estado: string; es_renovacion: boolean | null; suscripcion_id: string | null; fecha_vencimiento: string | null }[];
    const cuotas = [...new Set(filas.map((r) => r.suscripcion_id).filter((x): x is string => !!x))];
    if (cuotas.length === 0) return fuera;
    const { data: debitos, error: e2 } = await admin.from('debitos_cuota').select('suscripcion_id')
      .eq('studio_id', studioId).eq('estado', 'authorized').in('suscripcion_id', cuotas);
    if (e2) return fuera;
    const conDebito = new Set(((debitos ?? []) as { suscripcion_id: string }[]).map((d) => d.suscripcion_id));
    for (const r of filas) if (loCobraElDebito(r, conDebito, hoy)) fuera.set(r.id, finReintentosDebito(r.fecha_vencimiento));
  } catch {
    return new Map();
  }
  return fuera;
}

/**
 * De estas cuotas de un estudio, las que tienen el débito automático autorizado. Lo usa el cron de renovaciones para no
 * alinearlas al día 1 con una parte proporcional: el débito cobra la cuota entera y ese recibo parcial no lo casaría
 * (la alumna pagaría y la cuota no quedaría cobrada). Tolerante: si no se puede leer, ninguna (se alinea como siempre).
 */
export async function cuotasDelEstudioConDebito(admin: SupabaseClient, studioId: string, suscripcionIds: readonly string[]): Promise<Set<string>> {
  if (suscripcionIds.length === 0) return new Set();
  try {
    const { data, error } = await admin.from('debitos_cuota').select('suscripcion_id')
      .eq('studio_id', studioId).eq('estado', 'authorized').in('suscripcion_id', [...suscripcionIds]);
    if (error) return new Set();
    return new Set(((data ?? []) as { suscripcion_id: string }[]).map((f) => f.suscripcion_id));
  } catch {
    return new Set();
  }
}
