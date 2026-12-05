// Débito automático de la cuota con Mercado Pago: lo que toca la base de datos y la API. Las reglas viven en
// `debito-cuota-reglas.ts`; esto solo las aplica.
//
//   · `procesarPagoDebito`: un cobro del débito (lo llama `procesarPago`, así que vale igual desde el webhook que desde el
//     conciliador). Da por cobrada la renovación que se debe con `confirmarCobroRecibo` y lo anota en
//     `pagos_mercadopago`, idempotente por el id del pago.
//   · `completarReferenciasDebito`: un cobro de una suscripción puede llegar sin `external_reference` y con el id de la
//     suscripción en `metadata.preapproval_id`; se le pone la referencia de su débito antes de procesarlo.
//   · `sincronizarDebito`: el aviso de «Planes y suscripciones» (y el barrido): relee la suscripción en Mercado Pago y
//     pone al día la fila de `debitos_cuota`.
//   · `barrerDebitos`: una vez al día, cancela, pausa, reanuda o cambia el importe de los débitos según su cuota.
//
// ⚠️ El estado de un débito NUNCA se cree de lo que diga un aviso o el navegador: se relee de Mercado Pago.

import 'server-only';
import * as Sentry from '@sentry/nextjs';
import type { SupabaseClient } from '@supabase/supabase-js';
import { confirmarCobroRecibo } from '../billing/confirmar-cobro.ts';
import { actualizarSuscripcion, cancelarSuscripcion, leerSuscripcion } from '../billing/mp-plataforma/api.ts';
import type { Preapproval } from '../billing/mp-plataforma/reglas.ts';
import { MONEDA } from '../moneda.ts';
import { hoyEnEstudio } from '../utils.ts';
import type { PagoMercadoPago } from './api.ts';
import { configDelEstudio } from './cuenta.ts';
import {
  decidirBarridoDebito, decidirCobroDebito, esEstadoDebito, ESTADOS_VIVOS, type EstadoDebito, type ReciboRenovacion,
} from './debito-cuota-reglas.ts';
import { anotar, loAplicoOtroProceso, resp, type ResultadoProceso } from './procesar-pago.ts';
import { importeCoincide, leerReferencia, referenciaDeDebito } from './referencia.ts';

const etiquetas = { area: 'cobros', pasarela: 'mercadopago', flujo: 'debito-cuota' } as const;
const ID_PREAPPROVAL = /^[A-Za-z0-9]{1,64}$/;

export interface FilaDebito {
  preapproval_id: string;
  studio_id: string;
  socio_id: string;
  suscripcion_id: string;
  estado: EstadoDebito;
  importe: number | string;
  moneda: string;
  frecuencia_meses: number;
  url_autorizar: string | null;
}
export const COLUMNAS_DEBITO = 'preapproval_id, studio_id, socio_id, suscripcion_id, estado, importe, moneda, frecuencia_meses, url_autorizar';

/** El id de la suscripción de Mercado Pago que trae un cobro, si lo trae. */
export function preapprovalDelPago(pago: Pick<PagoMercadoPago, 'metadata'>): string | null {
  const id = pago.metadata?.preapproval_id;
  return typeof id === 'string' && ID_PREAPPROVAL.test(id) ? id : null;
}

/**
 * A los cobros sin referencia de Centra que vienen de un débito nuestro, se les pone la referencia del débito. Los
 * demás, tal cual. Si la lectura falla, se devuelven tal cual (el siguiente aviso o el conciliador lo reintenta).
 */
export async function completarReferenciasDebito<T extends PagoMercadoPago>(admin: SupabaseClient, pagos: readonly T[]): Promise<T[]> {
  const sueltos = pagos.filter((p) => !leerReferencia(p.external_reference) && preapprovalDelPago(p));
  if (sueltos.length === 0) return [...pagos];
  const ids = [...new Set(sueltos.map((p) => preapprovalDelPago(p)!))];
  const { data, error } = await admin.from('debitos_cuota').select('preapproval_id, studio_id, suscripcion_id').in('preapproval_id', ids);
  if (error) {
    Sentry.captureMessage('[debito-cuota] no se pudieron leer los débitos de unos cobros', { level: 'warning', tags: etiquetas, extra: { error: error.message } });
    return [...pagos];
  }
  const porId = new Map(((data ?? []) as Pick<FilaDebito, 'preapproval_id' | 'studio_id' | 'suscripcion_id'>[]).map((f) => [f.preapproval_id, f]));
  return pagos.map((p) => {
    const pre = preapprovalDelPago(p);
    const f = pre && !leerReferencia(p.external_reference) ? porId.get(pre) : undefined;
    return f ? { ...p, external_reference: referenciaDeDebito(f.studio_id, f.suscripcion_id) } : p;
  });
}

// ── Un cobro ─────────────────────────────────────────────────────────────────

export async function procesarPagoDebito(
  admin: SupabaseClient, pago: PagoMercadoPago, studioId: string, suscripcionId: string,
): Promise<ResultadoProceso> {
  const [cuotaRes, recibosRes] = await Promise.all([
    admin.from('suscripciones').select('id, socio_id, estado, fecha_fin, planes_tarifa(nombre, precio, periodicidad_meses)')
      .eq('id', suscripcionId).eq('studio_id', studioId).maybeSingle(),
    admin.from('recibos').select('id, estado, importe, fecha_vencimiento')
      .eq('studio_id', studioId).eq('suscripcion_id', suscripcionId).eq('es_renovacion', true)
      .in('estado', ['PENDIENTE', 'FALLIDO']).order('fecha_vencimiento', { ascending: true, nullsFirst: true }),
  ]);
  if (cuotaRes.error || recibosRes.error) return resp({ error: 'Base de datos no disponible' }, { status: 503 });
  const cuota = cuotaRes.data as { id: string; socio_id: string; estado: string | null; fecha_fin: string | null; planes_tarifa: unknown } | null;
  const plan = (Array.isArray(cuota?.planes_tarifa) ? cuota?.planes_tarifa[0] : cuota?.planes_tarifa) as
    { nombre?: string; precio?: number | string; periodicidad_meses?: number | null } | null | undefined;
  const ahora = new Date();
  const decision = decidirCobroDebito({
    pago, moneda: MONEDA,
    cuota: cuota ? {
      id: cuota.id, estado: cuota.estado, fechaFin: cuota.fecha_fin, precio: Number(plan?.precio), frecuenciaMeses: plan?.periodicidad_meses ?? 1,
    } : null,
    recibos: (recibosRes.data ?? []) as ReciboRenovacion[],
    hoy: hoyEnEstudio(ahora),
  });

  if (decision.accion === 'pendiente') {
    const ok = await anotar(admin, pago, studioId, null, 'pendiente', 'débito automático');
    return ok ? resp({ recibido: true, estado: pago.status }) : resp({ error: 'No anotado' }, { status: 503 });
  }
  if (decision.accion === 'rechazar' || decision.accion === 'sobrante') {
    Sentry.captureMessage('[debito-cuota] cobro del débito automático que no se aplica: revisar y devolver en Mercado Pago', {
      level: 'error', tags: etiquetas, extra: { paymentId: pago.id, studioId, suscripcionId, detalle: decision.detalle },
    });
    await anotar(admin, pago, studioId, null, decision.accion === 'rechazar' ? 'rechazado' : 'no_aplicable', `débito automático: ${decision.detalle}. Devolver en Mercado Pago.`);
    return resp({ recibido: true, aplicado: false, motivo: decision.detalle });
  }

  let reciboId: string;
  if (decision.accion === 'confirmar') {
    reciboId = decision.reciboId;
  } else {
    // El cobro llegó antes que el cron de renovaciones (mismo id que el cron, para que choquen por PK) o antes del
    // vencimiento tras una pausa (id por vencimiento). Ver `idReciboDebito`.
    reciboId = decision.reciboId;
    const { error: insErr } = await admin.from('recibos').insert({
      id: reciboId, studio_id: studioId, socio_id: cuota!.socio_id, suscripcion_id: suscripcionId,
      concepto: `Renovación ${plan?.nombre ?? 'cuota'}`, importe: decision.importe, estado: 'PENDIENTE', es_renovacion: true,
      fecha_vencimiento: cuota!.fecha_fin, fecha_cobro: null, fecha_devolucion: null, intentos_reintento: 0, proximo_reintento: null,
    });
    if (insErr && insErr.code !== '23505') return resp({ error: 'No se pudo crear la renovación' }, { status: 503 });
    if (insErr) {
      // Ya existía (el cron o un aviso anterior): solo vale si se debe y por este importe.
      const { data: previo, error } = await admin.from('recibos').select('estado, importe').eq('id', reciboId).eq('studio_id', studioId).maybeSingle();
      if (error) return resp({ error: 'Base de datos no disponible' }, { status: 503 });
      if (!previo || !['PENDIENTE', 'FALLIDO'].includes(previo.estado as string) || !importeCoincide(Number(previo.importe), decision.importe)) {
        // Lo creó y cobró este mismo pago desde el otro camino (aviso y conciliador a la vez): no es un cobro de más.
        if (await loAplicoOtroProceso(admin, pago.id)) return resp({ recibido: true, yaAplicado: true });
        Sentry.captureMessage('[debito-cuota] cobro del débito con una renovación que ya no se debe: revisar y devolver', {
          level: 'error', tags: etiquetas, extra: { paymentId: pago.id, studioId, reciboId, estado: previo?.estado },
        });
        await anotar(admin, pago, studioId, reciboId, 'no_aplicable', 'débito automático: esa renovación ya no se debe. Devolver en Mercado Pago.');
        return resp({ recibido: true, aplicado: false });
      }
    }
  }

  const r = await confirmarCobroRecibo(admin, { studioId, reciboId, metodoCobro: 'MERCADOPAGO', paymentIntentId: null, fuente: 'webhook' });
  if (!r.ok) {
    Sentry.captureMessage('[debito-cuota] no se pudo confirmar el cobro; se reintentará', {
      level: 'error', tags: etiquetas, extra: { paymentId: pago.id, studioId, reciboId, error: r.error, codigo: r.codigo },
    });
    return resp({ error: 'No se pudo confirmar' }, { status: 500 });
  }
  if (r.actualizado) {
    const ok = await anotar(admin, pago, studioId, reciboId, 'aplicado', 'débito automático');
    return resp({ recibido: true, aplicado: true, anotado: ok });
  }
  if (await loAplicoOtroProceso(admin, pago.id)) return resp({ recibido: true, yaAplicado: true });
  Sentry.captureMessage('[debito-cuota] cobro del débito de una renovación que ya no estaba pendiente: posible doble cobro, devolver', {
    level: 'error', tags: etiquetas, extra: { paymentId: pago.id, studioId, reciboId },
  });
  await anotar(admin, pago, studioId, reciboId, 'no_aplicable', 'débito automático: la renovación ya estaba cobrada. Devolver en Mercado Pago.');
  return resp({ recibido: true, aplicado: false });
}

// ── El estado de un débito ───────────────────────────────────────────────────

/**
 * Pone al día la fila de un débito con lo que dice Mercado Pago. `null` = no es un débito de Centra (o de otro
 * estudio que esta cuenta no puede tocar). Al quedar autorizado, se cancelan los demás débitos vivos de la misma cuota
 * (uno pedido antes y nunca usado, o uno viejo): nunca dos cobrando la misma cuota.
 */
export async function sincronizarDebito(
  admin: SupabaseClient, token: string, preapprovalId: string, puedeAplicar: (studioId: string) => boolean = () => true,
): Promise<{ ok: true; fila: FilaDebito | null } | { ok: false; status: number }> {
  if (!ID_PREAPPROVAL.test(preapprovalId)) return { ok: true, fila: null };
  const { data, error } = await admin.from('debitos_cuota').select(COLUMNAS_DEBITO).eq('preapproval_id', preapprovalId).maybeSingle();
  if (error) return { ok: false, status: 503 };
  const fila = data as FilaDebito | null;
  if (!fila || !puedeAplicar(fila.studio_id)) return { ok: true, fila: null };
  const leida = await leerSuscripcion(token, preapprovalId);
  if (!leida.ok) return leida.status === 404 ? { ok: true, fila } : { ok: false, status: 502 };
  const pre = leida.datos;
  const ref = leerReferencia(pre.external_reference);
  if (!ref || ref.tipo !== 'debito' || ref.studioId !== fila.studio_id || ref.suscripcionId !== fila.suscripcion_id) {
    Sentry.captureMessage('[debito-cuota] la suscripción de Mercado Pago no casa con su fila', { level: 'error', tags: etiquetas, extra: { preapprovalId } });
    return { ok: true, fila };
  }
  const nueva = await guardarEstado(admin, fila, pre);
  if (!nueva) return { ok: false, status: 503 };
  if (nueva.estado === 'authorized') await cancelarOtros(admin, token, nueva);
  return { ok: true, fila: nueva };
}

async function guardarEstado(admin: SupabaseClient, fila: FilaDebito, pre: Preapproval): Promise<FilaDebito | null> {
  const estado = esEstadoDebito(pre.status) ? pre.status : fila.estado;
  const importe = Number(pre.auto_recurring?.transaction_amount);
  const cambios = {
    estado,
    importe: Number.isFinite(importe) && importe > 0 ? importe : Number(fila.importe),
    actualizado_en: new Date().toISOString(),
  };
  if (cambios.estado === fila.estado && Number(cambios.importe) === Number(fila.importe)) return fila;
  const { error } = await admin.from('debitos_cuota').update(cambios).eq('preapproval_id', fila.preapproval_id);
  if (error) return null;
  return { ...fila, ...cambios };
}

async function cancelarOtros(admin: SupabaseClient, token: string, buena: FilaDebito): Promise<void> {
  const { data } = await admin.from('debitos_cuota').select(COLUMNAS_DEBITO)
    .eq('studio_id', buena.studio_id).eq('suscripcion_id', buena.suscripcion_id)
    .in('estado', ESTADOS_VIVOS as string[]).neq('preapproval_id', buena.preapproval_id);
  for (const otro of (data ?? []) as FilaDebito[]) await cancelarDebito(admin, token, otro, 'otro débito de la misma cuota');
}

/** Cancela un débito en Mercado Pago y, si Mercado Pago lo confirma, en la fila. */
export async function cancelarDebito(admin: SupabaseClient, token: string, fila: FilaDebito, motivo: string): Promise<boolean> {
  const r = await cancelarSuscripcion(token, fila.preapproval_id);
  if (!r.ok && r.status !== 404) {
    Sentry.captureMessage('[debito-cuota] no se pudo cancelar un débito en Mercado Pago', {
      level: 'warning', tags: etiquetas, extra: { preapprovalId: fila.preapproval_id, motivo, status: r.status, error: r.error },
    });
    return false;
  }
  const { error } = await admin.from('debitos_cuota').update({ estado: 'cancelled', actualizado_en: new Date().toISOString() })
    .eq('preapproval_id', fila.preapproval_id);
  return !error;
}

// ── Barrido diario ───────────────────────────────────────────────────────────

export interface ResumenBarrido { revisados: number; cancelados: number; cambiados: number; errores: number }

/**
 * Repasa los débitos vivos: relee cada uno en Mercado Pago y lo ajusta a su cuota (baja, pausa, precio). Lo llama el
 * cron `/api/cron/debitos-cuota` una vez al día.
 */
export async function barrerDebitos(admin: SupabaseClient): Promise<ResumenBarrido> {
  const r: ResumenBarrido = { revisados: 0, cancelados: 0, cambiados: 0, errores: 0 };
  const { data, error } = await admin.from('debitos_cuota').select(COLUMNAS_DEBITO).in('estado', ESTADOS_VIVOS as string[]).limit(2000);
  if (error) { r.errores++; return r; }
  const porEstudio = new Map<string, FilaDebito[]>();
  for (const f of (data ?? []) as FilaDebito[]) porEstudio.set(f.studio_id, [...(porEstudio.get(f.studio_id) ?? []), f]);
  for (const [studioId, filas] of porEstudio) await ajustarFilas(admin, studioId, filas, r);
  return r;
}

/**
 * Lo mismo que el barrido, ya y solo para los débitos de una cuota. Lo pide el panel justo después de pausar, reanudar
 * o dar de baja una cuota (`/api/mercadopago/debito-cuota/ajustar`): si no, entre ese momento y el barrido del día
 * siguiente Mercado Pago podía cobrar una cuota en pausa o ya terminada.
 */
export async function ajustarDebitosDeCuota(admin: SupabaseClient, studioId: string, suscripcionId: string): Promise<ResumenBarrido> {
  const r: ResumenBarrido = { revisados: 0, cancelados: 0, cambiados: 0, errores: 0 };
  const { data, error } = await admin.from('debitos_cuota').select(COLUMNAS_DEBITO)
    .eq('studio_id', studioId).eq('suscripcion_id', suscripcionId).in('estado', ESTADOS_VIVOS as string[]);
  if (error) { r.errores++; return r; }
  const filas = (data ?? []) as FilaDebito[];
  if (filas.length > 0) await ajustarFilas(admin, studioId, filas, r);
  return r;
}

/** Ajusta a su cuota los débitos vivos de UN estudio (relee cada uno en Mercado Pago). Suma en `r`. */
async function ajustarFilas(admin: SupabaseClient, studioId: string, filas: FilaDebito[], r: ResumenBarrido): Promise<void> {
  let token: string;
  try {
    const c = await configDelEstudio(admin, studioId);
    if (!c.ok) { r.errores++; return; }
    token = c.accessToken;
  } catch { r.errores++; return; }
  const [cuotasRes, sociasRes] = await Promise.all([
    admin.from('suscripciones').select('id, estado, baja_al_vencer, planes_tarifa(tipo, precio)').eq('studio_id', studioId).in('id', filas.map((f) => f.suscripcion_id)),
    admin.from('socios').select('id, activo, borrado_en').eq('studio_id', studioId).in('id', [...new Set(filas.map((f) => f.socio_id))]),
  ]);
  if (cuotasRes.error || sociasRes.error) { r.errores++; return; }
  const cuotas = new Map(((cuotasRes.data ?? []) as Record<string, unknown>[]).map((c) => [c.id as string, c]));
  const socias = new Map(((sociasRes.data ?? []) as Record<string, unknown>[]).map((s) => [s.id as string, s]));

  for (const fila of filas) {
    r.revisados++;
    const s = await sincronizarDebito(admin, token, fila.preapproval_id);
    if (!s.ok) { r.errores++; continue; }
    const actual = s.fila ?? fila;
    const c = cuotas.get(fila.suscripcion_id);
    const plan = (Array.isArray(c?.planes_tarifa) ? (c?.planes_tarifa as unknown[])[0] : c?.planes_tarifa) as { tipo?: string; precio?: number | string } | null | undefined;
    const socia = socias.get(fila.socio_id);
    const accion = decidirBarridoDebito({
      estado: actual.estado, importe: Number(actual.importe),
      cuota: c ? { estado: (c.estado as string | null) ?? null, bajaAlVencer: c.baja_al_vencer === true, tipoPlan: plan?.tipo ?? null, precio: Number(plan?.precio) } : null,
      socia: socia ? { deAlta: socia.activo !== false && !socia.borrado_en } : null,
    });
    if (accion.accion === 'nada') continue;
    if (accion.accion === 'cancelar') {
      if (await cancelarDebito(admin, token, actual, accion.motivo)) r.cancelados++; else r.errores++;
      continue;
    }
    const cambio = accion.accion === 'importe'
      ? await actualizarSuscripcion(token, actual.preapproval_id, { auto_recurring: { transaction_amount: accion.importe, currency_id: actual.moneda } })
      : await actualizarSuscripcion(token, actual.preapproval_id, { status: accion.accion === 'pausar' ? 'paused' : 'authorized' });
    if (!cambio.ok) {
      r.errores++;
      Sentry.captureMessage('[debito-cuota] no se pudo ajustar un débito en Mercado Pago', {
        level: 'warning', tags: etiquetas, extra: { preapprovalId: actual.preapproval_id, accion: accion.accion, status: cambio.status, error: cambio.error },
      });
      continue;
    }
    if (await guardarEstado(admin, actual, cambio.datos)) r.cambiados++; else r.errores++;
  }
}

// ── Cuenta de Mercado Pago del estudio ───────────────────────────────────────

/**
 * Cancela en Mercado Pago todos los débitos vivos de un estudio, con el token de la cuenta en la que se crearon. Lo
 * llama `/api/mercadopago/configuracion` ANTES de quitar o cambiar la cuenta: con otra cuenta (o sin ninguna) Centra ya
 * no ve esos cobros, Mercado Pago seguiría cobrándole a la alumna y la renovación quedaría sin pagar.
 * `pendientes`: los que Mercado Pago no dejó cancelar (entonces no se cambia la cuenta).
 */
export async function cancelarDebitosDelEstudio(
  admin: SupabaseClient, studioId: string, token: string,
): Promise<{ ok: true; cancelados: number } | { ok: false; pendientes: number }> {
  const { data, error } = await admin.from('debitos_cuota').select(COLUMNAS_DEBITO)
    .eq('studio_id', studioId).in('estado', ESTADOS_VIVOS as string[]);
  if (error) throw new Error(error.message);
  let cancelados = 0;
  let pendientes = 0;
  for (const f of (data ?? []) as FilaDebito[]) {
    if (await cancelarDebito(admin, token, f, 'el estudio quitó o cambió su cuenta de Mercado Pago')) cancelados++; else pendientes++;
  }
  return pendientes > 0 ? { ok: false, pendientes } : { ok: true, cancelados };
}
