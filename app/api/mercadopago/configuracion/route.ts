import { NextRequest, NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { verificarSesionStaff } from '@/lib/auth-server';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { errorInterno } from '@/lib/errores-servidor';
import * as Sentry from '@sentry/nextjs';
import { leerUsuario } from '@/lib/mercadopago/api';
import { cancelarDebitosDelEstudio } from '@/lib/mercadopago/debito-cuota';
import { ESTADOS_VIVOS } from '@/lib/mercadopago/debito-cuota-reglas';
import { esCuotasMaxValida, normalizarCuotasMax } from '@/lib/mercadopago/cuotas';
import { cuotasMaxDelEstudio } from '@/lib/mercadopago/cuotas-servidor';
import { apagarQrCaja, encenderQrCaja, qrCajaActivo } from '@/lib/mercadopago/qr-caja-servidor';
import {
  MercadoPagoNoDisponible, configDelEstudio, cuentaPublica, guardarCuenta, quitarCuenta, validarCuenta,
} from '@/lib/mercadopago/cuenta';

export const dynamic = 'force-dynamic';

// La cuenta de Mercado Pago del estudio (Apps e integraciones › Mercado Pago).
// SOLO la propietaria: es SU cuenta, donde entra el dinero. El token y la clave
// del webhook entran por aquí, se comprueban con Mercado Pago y se guardan
// cifrados; nunca vuelven a salir del servidor.

/** La cuenta (sin secretos), si el estudio ofrece el débito automático de la cuota, hasta cuántas cuotas con tarjeta y si cobra con QR en la Caja. */
async function respuesta(admin: SupabaseClient, studioId: string) {
  const [cuenta, estudio, cuotasMax, qrCaja] = await Promise.all([
    cuentaPublica(admin, studioId),
    admin.from('studios').select('debito_cuota_mp').eq('id', studioId).maybeSingle(),
    cuotasMaxDelEstudio(admin, studioId),
    qrCajaActivo(admin, studioId),
  ]);
  if (estudio.error) throw new Error(estudio.error.message);
  return { ...cuenta, debitoCuota: estudio.data?.debito_cuota_mp === true, cuotasMax, qrCaja };
}

/**
 * Antes de quitar la cuenta o cambiarla por OTRA (`cuentaNuevaId`, null = quitar): los débitos automáticos de las
 * alumnas viven en la cuenta de ahora. Con otra cuenta, o sin ninguna, Centra ya no vería sus cobros, Mercado Pago
 * seguiría cobrándoles y la renovación quedaría sin pagar (y a los 12 días se les pediría pagarla otra vez). Así que se
 * cancelan antes, con el token de la cuenta de ahora; si Mercado Pago no deja cancelar alguno, no se cambia nada.
 * Las alumnas lo pueden volver a activar con la cuenta nueva desde Mi plan.
 */
async function soltarDebitosAntesDeCambiar(
  admin: SupabaseClient, studioId: string, cuentaNuevaId: string | null,
): Promise<{ status: number; error: string } | null> {
  const { count, error } = await admin.from('debitos_cuota').select('preapproval_id', { count: 'exact', head: true })
    .eq('studio_id', studioId).in('estado', ESTADOS_VIVOS as string[]);
  if (error) throw new Error(error.message);
  if (!count) return null;
  let vieja: Awaited<ReturnType<typeof configDelEstudio>>;
  try {
    vieja = await configDelEstudio(admin, studioId);
  } catch (err) {
    // La cuenta de ahora no se puede descifrar: tampoco se pueden cancelar sus débitos. No se deja al estudio atascado
    // sin poder cambiarla, pero que se vea: hay que cancelarlos a mano en Mercado Pago.
    Sentry.captureMessage('[debito-cuota] se cambia una cuenta de Mercado Pago con débitos vivos que no se pudieron cancelar', {
      level: 'error', tags: { area: 'cobros', pasarela: 'mercadopago' }, extra: { studioId, debitos: count, error: String(err) },
    });
    return null;
  }
  if (!vieja.ok) return null;
  if (cuentaNuevaId) {
    // ¿Es la misma cuenta (otro token, la clave del webhook nueva)? Entonces los débitos siguen sirviendo.
    const pub = await cuentaPublica(admin, studioId);
    const idVieja = pub.origen === 'panel' ? pub.cuentaId : await leerUsuario(vieja.accessToken).then((u) => (u.ok ? String(u.datos.id) : null));
    if (idVieja === cuentaNuevaId) return null;
  }
  const r = await cancelarDebitosDelEstudio(admin, studioId, vieja.accessToken);
  if (!r.ok) {
    return {
      status: 502,
      error: `Mercado Pago no dejó dar de baja ${r.pendientes === 1 ? '1 débito automático' : `${r.pendientes} débitos automáticos`} de tus clientes. `
        + 'Probá de nuevo en unos minutos: hasta entonces no cambiamos la cuenta, para que no se les cobre sin que lo veamos.',
    };
  }
  return null;
}

async function sesionPropietaria(req: NextRequest) {
  const sesion = await verificarSesionStaff(req);
  if (!sesion) return { error: NextResponse.json({ error: 'No autorizado' }, { status: 401 }) };
  if (sesion.rol !== 'PROPIETARIO') {
    return { error: NextResponse.json({ error: 'Solo el propietario conecta la cuenta de Mercado Pago.' }, { status: 403 }) };
  }
  const admin = getSupabaseAdmin();
  if (!admin) return { error: NextResponse.json({ error: 'Servidor sin service-role configurada' }, { status: 503 }) };
  return { sesion, admin };
}

export async function GET(req: NextRequest) {
  const s = await sesionPropietaria(req);
  if ('error' in s) return s.error;
  try {
    return NextResponse.json(await respuesta(s.admin, s.sesion.studioId));
  } catch (err) {
    return errorInterno('mercadopago/configuracion:GET', err, 'No se pudo leer la cuenta de Mercado Pago.');
  }
}

export async function POST(req: NextRequest) {
  const s = await sesionPropietaria(req);
  if ('error' in s) return s.error;
  const { admin, sesion } = s;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  try {
    if (body?.accion === 'guardar') {
      const v = validarCuenta(body);
      if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
      // La caja del QR vive en la cuenta de ahora: con OTRA cuenta no existe. Se apaga y se vuelve a activar.
      const cuentaAntes = (await cuentaPublica(admin, sesion.studioId)).cuentaId;
      const r = await guardarCuenta(admin, {
        studioId: sesion.studioId, userId: sesion.userId ?? null, accessToken: v.accessToken, webhookSecret: v.webhookSecret,
        antesDeGuardar: (cuentaNuevaId) => soltarDebitosAntesDeCambiar(admin, sesion.studioId, cuentaNuevaId),
      });
      if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
      if ((await cuentaPublica(admin, sesion.studioId)).cuentaId !== cuentaAntes) await apagarQrCaja(admin, sesion.studioId);
    } else if (body?.accion === 'quitar') {
      const frena = await soltarDebitosAntesDeCambiar(admin, sesion.studioId, null);
      if (frena) return NextResponse.json({ error: frena.error }, { status: frena.status });
      await quitarCuenta(admin, sesion.studioId);
      await apagarQrCaja(admin, sesion.studioId);
    } else if (body?.accion === 'probar') {
      const c = await configDelEstudio(admin, sesion.studioId);
      if (!c.ok) return NextResponse.json({ error: c.motivo }, { status: 409 });
      const u = await leerUsuario(c.accessToken);
      if (!u.ok) {
        const error = u.status === 401 || u.status === 403
          ? 'Mercado Pago ya no acepta ese Access Token: volvé a copiarlo de tu aplicación y guardalo.'
          : 'Mercado Pago no contestó. Probá de nuevo en unos minutos.';
        return NextResponse.json({ error }, { status: 502 });
      }
      return NextResponse.json({ ...(await respuesta(admin, sesion.studioId)), prueba: { cuenta: u.datos.nickname ?? String(u.datos.id) } });
    } else if (body?.accion === 'debito') {
      // Ofrecer (o no) el débito automático de la cuota a las alumnas. Apagarlo no cancela los que ya están activos.
      if (typeof body.activo !== 'boolean') return NextResponse.json({ error: 'Falta activo' }, { status: 400 });
      if (body.activo) {
        const c = await configDelEstudio(admin, sesion.studioId);
        if (!c.ok) return NextResponse.json({ error: 'Primero conectá tu cuenta de Mercado Pago.' }, { status: 409 });
      }
      const { error } = await admin.from('studios').update({ debito_cuota_mp: body.activo }).eq('id', sesion.studioId);
      if (error) throw new Error(error.message);
    } else if (body?.accion === 'cuotas') {
      // Hasta cuántas cuotas con tarjeta ve la alumna en el Checkout (null = lo que ofrezca Mercado Pago).
      if (!body || !('max' in body) || !esCuotasMaxValida(body.max)) {
        return NextResponse.json({ error: 'Elegí 1, 3, 6, 9 o 12 cuotas, o lo que ofrezca Mercado Pago.' }, { status: 400 });
      }
      const { error } = await admin.from('studios').update({ mp_cuotas_max: normalizarCuotasMax(body.max) }).eq('id', sesion.studioId);
      if (error) throw new Error(error.message);
    } else if (body?.accion === 'qr') {
      // Cobrar con el QR de Mercado Pago en la Caja. Encender deja lista la caja (POS) en su cuenta.
      if (typeof body.activo !== 'boolean') return NextResponse.json({ error: 'Falta activo' }, { status: 400 });
      if (body.activo) {
        const r = await encenderQrCaja(admin, sesion.studioId);
        if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
      } else {
        await apagarQrCaja(admin, sesion.studioId);
      }
    } else {
      return NextResponse.json({ error: 'Acción no válida' }, { status: 400 });
    }
    return NextResponse.json(await respuesta(admin, sesion.studioId));
  } catch (err) {
    if (err instanceof MercadoPagoNoDisponible) return NextResponse.json({ error: err.message }, { status: 409 });
    return errorInterno('mercadopago/configuracion:POST', err, 'No se pudo guardar la cuenta de Mercado Pago.');
  }
}
