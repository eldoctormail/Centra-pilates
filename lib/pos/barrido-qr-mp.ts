import 'server-only';
import * as Sentry from '@sentry/nextjs';
import type { SupabaseClient } from '@supabase/supabase-js';
import { accionQrMp } from '@/lib/mercadopago/qr-caja';
import { prepararCobroExistente, type CobroListo } from './cobro-del-estudio.ts';
import { cerrarVentaPos } from './cerrar-cobro-pos.ts';

// ─────────────────────────────────────────────────────────────────────────────
// Repaso de las ventas de la Caja cobradas con QR de Mercado Pago que nadie
// terminó de mirar (cron mp-qr-caja, deploy/crontab, cada 5 minutos).
//
// Lo normal es que las cierre la propia Caja, que pregunta cada segundo y medio
// mientras el QR está en pantalla. Pero si la pestaña se cerró, se cortó la red
// o la alumna pagó justo al agotarse la espera, la venta queda en PENDIENTE_PAGO
// con el dinero ya en la cuenta. Sin aviso de Mercado Pago (el servidor puede no
// tener dirección pública), esto es lo que la cierra: le pregunta a Mercado Pago
// con el token del estudio y cierra con la MISMA puerta que el aviso de Stripe
// (`cerrarVentaPos`, compare-and-set: repetirse es gratis).
// ─────────────────────────────────────────────────────────────────────────────

interface FilaVenta { id: string; studio_id: string; stripe_payment_intent_id: string; realizada_en: string | null }

export interface ResultadoBarridoQr {
  revisadas: number; cerradas: number; anuladas: number; canceladas: number; a_revisar: number; errores: number;
  /** Ventas ya anuladas cuyo QR acabó cobrado: anotadas para reconciliar. */
  cobradas_tras_anular: number;
}

export async function barrerQrMercadoPago(admin: SupabaseClient, ahora = new Date()): Promise<ResultadoBarridoQr> {
  const r: ResultadoBarridoQr = { revisadas: 0, cerradas: 0, anuladas: 0, canceladas: 0, a_revisar: 0, errores: 0, cobradas_tras_anular: 0 };
  // Un minuto de margen: la que acaba de nacer la está mirando la Caja.
  const hasta = new Date(ahora.getTime() - 60_000).toISOString();
  const { data, error } = await admin.from('ventas_pos')
    .select('id, studio_id, stripe_payment_intent_id, realizada_en')
    .eq('estado', 'PENDIENTE_PAGO').like('stripe_payment_intent_id', 'mp:%')
    .lt('realizada_en', hasta)
    .order('realizada_en', { ascending: true }).limit(200);
  if (error) throw new Error(`ventas con QR en vuelo: ${error.message}`);

  const cobros = new Map<string, CobroListo | null>();
  for (const v of (data ?? []) as FilaVenta[]) {
    r.revisadas++;
    try {
      if (!cobros.has(v.studio_id)) {
        const prep = await prepararCobroExistente(admin, v.studio_id, v.stripe_payment_intent_id, 'MERCADOPAGO', { origen: '' });
        cobros.set(v.studio_id, prep.ok ? prep.cobro : null);
      }
      const cobro = cobros.get(v.studio_id);
      if (!cobro) { r.errores++; continue; }

      const est = await cobro.consultar(v.stripe_payment_intent_id);
      const minutos = v.realizada_en ? (ahora.getTime() - new Date(v.realizada_en).getTime()) / 60_000 : 0;
      switch (accionQrMp(est, v.id, minutos)) {
        case 'cerrar': {
          const cierre = await cerrarVentaPos(admin, {
            studioId: v.studio_id, ventaId: v.id, referencia: v.stripe_payment_intent_id,
            importe: (est.importeCentimos ?? 0) / 100, metodoPagoReal: null,
            concepto: 'Venta con QR de Mercado Pago', aviso: 'conciliador',
          });
          if (cierre.ok) r.cerradas++; else r.errores++;
          break;
        }
        case 'anular': {
          const { error: errFallo } = await admin.rpc('fallar_pago_venta_pos', {
            p_venta_id: v.id, p_studio_id: v.studio_id, p_pago_estado: est.estado, p_motivo: est.error ?? null,
          });
          if (errFallo) r.errores++; else r.anuladas++;
          break;
        }
        case 'cancelar':
          // Después se vuelve a preguntar: cancelar no decide nada, lo dice la consulta.
          await cobro.cancelar(v.stripe_payment_intent_id);
          r.canceladas++;
          break;
        case 'revisar':
          r.a_revisar++;
          // Una vez por hora (el cron corre cada 5 min), no en cada pasada.
          if (minutos % 60 >= 5) break;
          Sentry.captureMessage('[pos/qr-mp] venta con QR sin poder cerrar', {
            level: 'error', tags: { area: 'cobros', proveedor: 'mercadopago' },
            extra: {
              studioId: v.studio_id, ventaId: v.id, referencia: v.stripe_payment_intent_id, estado: est.estado,
              deLaOrder: est.metadata?.ventaId ?? null, minutos: Math.round(minutos),
              importeCentimos: est.importeCentimos ?? null,
            },
          });
          break;
        default:
          break;
      }
    } catch (e) {
      r.errores++;
      Sentry.captureException(e instanceof Error ? e : new Error('barrido QR Mercado Pago'), {
        level: 'warning', tags: { area: 'cobros', proveedor: 'mercadopago' },
        extra: { studioId: v.studio_id, ventaId: v.id },
      });
    }
  }
  await repasarAnuladas(admin, ahora, cobros, r);
  return r;
}

/**
 * Red de seguridad: una venta con QR ya ANULADA (venció, se canceló, se dio por
 * rechazada) cuya order, aun así, acabó cobrada. Mira las de las últimas 24 h que
 * no estén ya anotadas para reconciliar; si Mercado Pago dice cobrada y es de esa
 * venta, `cerrarVentaPos` la anota en `reconciliaciones_pos` (y avisa a Sentry):
 * el dinero entró y hay que devolverlo o entregar lo vendido, a mano.
 */
async function repasarAnuladas(
  admin: SupabaseClient, ahora: Date, cobros: Map<string, CobroListo | null>, r: ResultadoBarridoQr,
): Promise<void> {
  const desde = new Date(ahora.getTime() - 24 * 3600_000).toISOString();
  const { data, error } = await admin.from('ventas_pos')
    .select('id, studio_id, stripe_payment_intent_id, realizada_en')
    .eq('estado', 'ANULADA').like('stripe_payment_intent_id', 'mp:%')
    .gte('realizada_en', desde)
    .order('realizada_en', { ascending: false }).limit(100);
  if (error) { r.errores++; return; }
  const ventas = (data ?? []) as FilaVenta[];
  if (!ventas.length) return;
  const { data: anotadas, error: errAnot } = await admin.from('reconciliaciones_pos')
    .select('payment_intent_id').in('payment_intent_id', ventas.map(v => v.stripe_payment_intent_id));
  if (errAnot) { r.errores++; return; }
  const yaAnotadas = new Set((anotadas ?? []).map(a => a.payment_intent_id as string));

  for (const v of ventas) {
    if (yaAnotadas.has(v.stripe_payment_intent_id)) continue;
    try {
      if (!cobros.has(v.studio_id)) {
        const prep = await prepararCobroExistente(admin, v.studio_id, v.stripe_payment_intent_id, 'MERCADOPAGO', { origen: '' });
        cobros.set(v.studio_id, prep.ok ? prep.cobro : null);
      }
      const cobro = cobros.get(v.studio_id);
      if (!cobro) continue;
      const est = await cobro.consultar(v.stripe_payment_intent_id);
      if (accionQrMp(est, v.id, 0) !== 'cerrar') continue;
      // La venta está ANULADA: el RPC no la cierra y la anota para reconciliar.
      const cierre = await cerrarVentaPos(admin, {
        studioId: v.studio_id, ventaId: v.id, referencia: v.stripe_payment_intent_id,
        importe: (est.importeCentimos ?? 0) / 100, metodoPagoReal: null,
        concepto: 'QR de Mercado Pago cobrado sobre una venta anulada', aviso: 'conciliador',
      });
      if (cierre.ok) r.cobradas_tras_anular++; else r.errores++;
    } catch (e) {
      r.errores++;
      Sentry.captureException(e instanceof Error ? e : new Error('barrido QR Mercado Pago (anuladas)'), {
        level: 'warning', tags: { area: 'cobros', proveedor: 'mercadopago' },
        extra: { studioId: v.studio_id, ventaId: v.id },
      });
    }
  }
}
