import 'server-only';
import * as Sentry from '@sentry/nextjs';
import { cancelarOrden, crearOrdenQr, leerOrden } from '@/lib/mercadopago/api';
import {
  consultaDesdeOrden, cuerpoOrdenQr, leerReferenciaMp, referenciaMp,
} from '@/lib/mercadopago/qr-caja';
import type { ConsultaCobro } from './consulta-stripe.ts';
import type { PeticionCobro, ResultadoInicio } from './terminal.ts';

// ─────────────────────────────────────────────────────────────────────────────
// El QR de Mercado Pago en la Caja (Argentina), como proveedor de cobro.
//
// Mismo contrato que el datáfono de SumUp (lib/pos/cobro-del-estudio.ts lo
// envuelve en un `CobroListo`): la Caja empieza el cobro, enseña el QR que
// devuelve `iniciar` (`url` = el texto del QR) y pregunta con `consultar` hasta
// que Mercado Pago diga cómo acabó. La venta solo pasa a PAGADA con la order en
// `processed` y el importe cobrado igual al de la venta (lo comprueba
// `confirmar_pago_venta_pos`).
//
// Solo ventas de la Caja: la deuda de un recibo (Cobros) se sigue pagando con el
// enlace de pago de la app de la alumna.
// ─────────────────────────────────────────────────────────────────────────────

export interface ProveedorQrMp {
  iniciar(p: PeticionCobro): Promise<ResultadoInicio>;
  consultar(referencia: string): Promise<ConsultaCobro>;
  cancelar(referencia: string): Promise<void>;
}

/** El `error` de una consulta que Mercado Pago no contestó: ni pagado ni fallido. */
export const SIN_RESPUESTA_MP = 'Mercado Pago no ha contestado';

export function crearProveedorQrMp(o: { token: string; cajaExterna: string | null; studioId: string }): ProveedorQrMp {
  return {
    async iniciar(p) {
      if (!o.cajaExterna) {
        return { ok: false, cerrado: true, error: 'Activá el cobro con QR en Apps e integraciones › Mercado Pago.' };
      }
      if (!p.ref.ventaId) {
        return { ok: false, cerrado: true, error: 'El QR de Mercado Pago solo cobra ventas de la Caja.' };
      }
      const cuerpo = cuerpoOrdenQr({
        ventaId: p.ref.ventaId, importeCentimos: p.importeCentimos, concepto: p.concepto, cajaExterna: o.cajaExterna,
      });
      // La misma clave de la venta: un doble toque o un reintento tras un corte
      // devuelven la MISMA order en vez de abrir otra.
      const r = await crearOrdenQr(o.token, cuerpo, p.claveIdempotencia ?? `pos-venta-${p.ref.ventaId}`);
      if (!r.ok) {
        console.error('[pos/qr-mp:iniciar]', r.status, r.error);
        // Sin respuesta (corte, timeout) la order pudo crearse: no se da el intento
        // por cerrado. Nadie vio su QR, así que nadie la paga y vence sola.
        if (r.status === 0 || r.status >= 500) return { ok: false, error: 'Mercado Pago no respondió. Probá de nuevo en un momento.' };
        const error = r.status === 401 || r.status === 403
          ? 'Mercado Pago no acepta el Access Token del estudio: revisalo en Apps e integraciones › Mercado Pago.'
          : 'Mercado Pago no dejó crear el QR. Revisá en Apps e integraciones › Mercado Pago que el cobro con QR esté activado.';
        return { ok: false, cerrado: true, error };
      }
      const qr = r.datos.type_response?.qr_data ?? null;
      if (!r.datos.id || !qr) {
        // Una order sin QR no se puede pagar: se cancela para que no quede viva.
        if (r.datos.id) await cancelarOrden(o.token, r.datos.id, `cancelar-${r.datos.id}`).catch(() => null);
        Sentry.captureMessage('[pos/qr-mp] order sin qr_data', {
          level: 'error', tags: { area: 'cobros', proveedor: 'mercadopago' },
          extra: { studioId: o.studioId, ventaId: p.ref.ventaId, orderId: r.datos.id ?? null },
        });
        return { ok: false, error: 'Mercado Pago no devolvió el código QR. Probá de nuevo.' };
      }
      return { ok: true, referencia: referenciaMp(r.datos.id), url: qr, estado: 'PENDIENTE' };
    },

    async consultar(referencia) {
      const id = leerReferenciaMp(referencia);
      if (!id) return { estado: 'ERROR', error: 'La referencia del cobro no es de Mercado Pago.' };
      const r = await leerOrden(o.token, id);
      // No contestó, o no la encuentra (otra cuenta, o más de 3 meses): no se sabe
      // nada. Ni pagado ni fallido: se sigue preguntando.
      if (!r.ok) return { estado: 'PROCESANDO', error: SIN_RESPUESTA_MP };
      return { ...consultaDesdeOrden(r.datos), paymentIntentId: referencia };
    },

    async cancelar(referencia) {
      const id = leerReferenciaMp(referencia);
      if (!id) return;
      // Solo se puede con la order en `created`. Si ya se pagó, Mercado Pago dice
      // que no y manda lo que conteste la consulta de después: cancelar no puede
      // deshacer un cobro real.
      const r = await cancelarOrden(o.token, id, `cancelar-${id}`);
      if (!r.ok) console.error('[pos/qr-mp:cancelar]', r.status, r.error);
    },
  };
}
