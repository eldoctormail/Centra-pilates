import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { buscarCaja, buscarSucursales, crearCaja, leerUsuario } from './api.ts';
import { configDelEstudio } from './cuenta.ts';
import { cajaExternaDelEstudio, esCajaExternaValida } from './qr-caja.ts';

// Encender y apagar el QR de Mercado Pago en la Caja (Apps e integraciones ›
// Mercado Pago). Encender = dejar lista en la cuenta del estudio la caja (POS) a
// la que se cuelgan las orders QR, y guardar su `external_id` en
// `studios.mp_qr_caja`. El id es fijo por estudio: encender dos veces usa la
// misma caja, no crea otra.

export type ResultadoQrCaja = { ok: true } | { ok: false; status: number; error: string };

/** ¿Tiene el estudio el QR encendido? */
export async function qrCajaActivo(admin: SupabaseClient, studioId: string): Promise<boolean> {
  const { data, error } = await admin.from('studios').select('mp_qr_caja').eq('id', studioId).maybeSingle();
  if (error) throw new Error(error.message);
  return esCajaExternaValida((data as { mp_qr_caja?: unknown } | null)?.mp_qr_caja);
}

export async function apagarQrCaja(admin: SupabaseClient, studioId: string): Promise<void> {
  const { error } = await admin.from('studios').update({ mp_qr_caja: null }).eq('id', studioId);
  if (error) throw new Error(error.message);
}

export async function encenderQrCaja(admin: SupabaseClient, studioId: string): Promise<ResultadoQrCaja> {
  const cfg = await configDelEstudio(admin, studioId);
  if (!cfg.ok) return { ok: false, status: 409, error: 'Primero conectá tu cuenta de Mercado Pago.' };
  const token = cfg.accessToken;
  const externa = cajaExternaDelEstudio(studioId);

  const noContesta = (status: number): ResultadoQrCaja => (status === 401 || status === 403
    ? { ok: false, status: 502, error: 'Mercado Pago no acepta el Access Token: volvé a copiarlo de tu aplicación y guardalo.' }
    : { ok: false, status: 502, error: 'Mercado Pago no contestó. Probá de nuevo en unos minutos.' });

  // ¿Ya existe (se encendió antes, con esta misma cuenta)?
  const existente = await buscarCaja(token, externa);
  if (!existente.ok && (existente.status === 0 || existente.status >= 500 || existente.status === 401 || existente.status === 403)) {
    return noContesta(existente.status);
  }
  const yaEsta = existente.ok && (existente.datos.results ?? []).some((c) => c.external_id === externa);

  if (!yaEsta) {
    const usuario = await leerUsuario(token);
    if (!usuario.ok) return noContesta(usuario.status);
    const sucursales = await buscarSucursales(token, String(usuario.datos.id));
    if (!sucursales.ok) return noContesta(sucursales.status);
    const sucursal = (sucursales.datos.results ?? [])[0];
    if (!sucursal) {
      return {
        ok: false, status: 409,
        error: 'Tu cuenta de Mercado Pago no tiene ninguna sucursal. Creá una en la app de Mercado Pago (Tu negocio › Sucursales y cajas) y volvé a tocar Activar.',
      };
    }
    const caja = await crearCaja(token, { storeId: String(sucursal.id), externalId: externa, nombre: 'Caja Centra' }, `caja-${externa}`);
    if (!caja.ok) {
      console.error('[mercadopago/qr-caja] no se pudo crear la caja', caja.status, caja.error);
      if (caja.status === 0 || caja.status >= 500 || caja.status === 401 || caja.status === 403) return noContesta(caja.status);
      return { ok: false, status: 502, error: 'Mercado Pago no dejó crear la caja para el QR. Probá de nuevo o escribinos.' };
    }
  }

  const { error } = await admin.from('studios').update({ mp_qr_caja: externa }).eq('id', studioId);
  if (error) throw new Error(error.message);
  return { ok: true };
}
