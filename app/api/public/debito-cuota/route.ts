import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { socioAutenticado } from '@/lib/db/supabase-data-admin';
import { verificarUsuarioSupabase } from '@/lib/auth-server';
import { enforceRateLimit } from '@/lib/rate-limit';
import { errorInterno } from '@/lib/errores-servidor';
import { paginaCerradaParaPeticion } from '@/lib/publico/pagina-cerrada-peticion';
import { appUrl } from '@/lib/app-url';
import { MONEDA } from '@/lib/moneda';
import { configDelEstudio } from '@/lib/mercadopago/cuenta';
import { crearSuscripcion, leerSuscripcion } from '@/lib/billing/mp-plataforma/api';
import { referenciaDeDebito } from '@/lib/mercadopago/referencia';
import { cancelarDebito, COLUMNAS_DEBITO, sincronizarDebito, type FilaDebito } from '@/lib/mercadopago/debito-cuota';
import {
  cuerpoPreapprovalDebito, decidirAltaDebito, ESTADOS_VIVOS, inicioDelDebito, type CuotaParaDebito, type EstadoDebitoAlumna,
} from '@/lib/mercadopago/debito-cuota-reglas';

export const dynamic = 'force-dynamic';

// Débito automático de la cuota con Mercado Pago, desde la app de la alumna (Mi plan). Exige su sesión real (JWT
// verificado) y la cuota se busca en servidor entre las SUYAS; nunca se fía del cuerpo.
//
//   GET  ?studioId&suscripcionId                         ¿lo ofrece el estudio? ¿lo tiene? (releído de Mercado Pago)
//   POST { studioId, suscripcionId, accion: 'activar', email }   crea la suscripción en la cuenta del estudio → url
//   POST { studioId, suscripcionId, accion: 'cancelar' }         la da de baja en Mercado Pago
//
// Activar solo devuelve la dirección de Mercado Pago: el débito cuenta cuando Mercado Pago dice que está autorizado
// (aviso `subscription_preapproval` o al volver a leerlo aquí), nunca antes.

interface Contexto {
  admin: SupabaseClient;
  studioId: string;
  socioId: string;
  suscripcionId: string;
}

async function autenticar(req: NextRequest, studioId: unknown, suscripcionId: unknown): Promise<Contexto | NextResponse> {
  if (typeof studioId !== 'string' || !studioId || typeof suscripcionId !== 'string' || !suscripcionId) {
    return NextResponse.json({ error: 'Falta el estudio o la cuota' }, { status: 400 });
  }
  const user = await verificarUsuarioSupabase(req);
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const socioId = await socioAutenticado(user.userId, studioId);
  if (!socioId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: 'Servidor no configurado' }, { status: 503 });
  return { admin, studioId, socioId, suscripcionId };
}

interface Datos {
  ofrecido: boolean;
  nombreEstudio: string;
  slug: string | null;
  cuota: (CuotaParaDebito & { nombrePlan: string }) | null;
  vivos: FilaDebito[];
  renovacionPendiente: { importe: number } | null;
}

async function leerDatos(c: Contexto): Promise<Datos> {
  const [estudioRes, cuotaRes, vivosRes, recibosRes] = await Promise.all([
    c.admin.from('studios').select('nombre, slug, debito_cuota_mp').eq('id', c.studioId).maybeSingle(),
    // La cuota tiene que ser SUYA: filtra por la socia de la sesión.
    c.admin.from('suscripciones').select('id, estado, baja_al_vencer, fecha_fin, planes_tarifa(nombre, tipo, precio, periodicidad_meses)')
      .eq('id', c.suscripcionId).eq('studio_id', c.studioId).eq('socio_id', c.socioId).maybeSingle(),
    c.admin.from('debitos_cuota').select(COLUMNAS_DEBITO)
      .eq('studio_id', c.studioId).eq('suscripcion_id', c.suscripcionId).eq('socio_id', c.socioId)
      .in('estado', ESTADOS_VIVOS as string[]).order('creado_en', { ascending: false }),
    c.admin.from('recibos').select('importe').eq('studio_id', c.studioId).eq('suscripcion_id', c.suscripcionId)
      .eq('es_renovacion', true).in('estado', ['PENDIENTE', 'FALLIDO']).order('fecha_vencimiento', { ascending: true }).limit(1),
  ]);
  for (const r of [estudioRes, cuotaRes, vivosRes, recibosRes]) if (r.error) throw new Error(r.error.message);
  const s = cuotaRes.data as Record<string, unknown> | null;
  const plan = (Array.isArray(s?.planes_tarifa) ? (s?.planes_tarifa as unknown[])[0] : s?.planes_tarifa) as
    { nombre?: string; tipo?: string; precio?: number | string; periodicidad_meses?: number | null } | null | undefined;
  const recibo = (recibosRes.data ?? [])[0] as { importe: number | string } | undefined;
  return {
    ofrecido: estudioRes.data?.debito_cuota_mp === true,
    nombreEstudio: (estudioRes.data?.nombre as string | null) ?? 'Tu estudio',
    slug: (estudioRes.data?.slug as string | null) ?? null,
    cuota: s ? {
      estado: (s.estado as string | null) ?? null, bajaAlVencer: s.baja_al_vencer === true, tipoPlan: plan?.tipo ?? null,
      fechaFin: (s.fecha_fin as string | null) ?? null, precio: Number(plan?.precio), periodicidadMeses: plan?.periodicidad_meses ?? null,
      nombrePlan: plan?.nombre ?? 'Cuota',
    } : null,
    vivos: (vivosRes.data ?? []) as FilaDebito[],
    renovacionPendiente: recibo ? { importe: Number(recibo.importe) } : null,
  };
}

/** Relee en Mercado Pago los débitos vivos (el aviso pudo no llegar) y devuelve el que manda. */
async function releerVivos(c: Contexto, token: string, vivos: FilaDebito[]): Promise<FilaDebito | null> {
  const releidos: FilaDebito[] = [];
  for (const f of vivos) {
    const s = await sincronizarDebito(c.admin, token, f.preapproval_id);
    const fila = s.ok ? s.fila ?? f : f;
    if ((ESTADOS_VIVOS as string[]).includes(fila.estado)) releidos.push(fila);
  }
  return releidos.find((f) => f.estado === 'authorized') ?? releidos.find((f) => f.estado === 'paused') ?? releidos[0] ?? null;
}

function vista(d: Datos, vivo: FilaDebito | null): EstadoDebitoAlumna {
  if (!d.ofrecido && !vivo) return { ofrecido: false };
  const alta = decidirAltaDebito({ ofrecido: d.ofrecido, cuota: d.cuota, vivo: null, renovacionPendiente: d.renovacionPendiente, email: 'x@ejemplo.invalid' });
  const estado = !vivo ? 'sin' : vivo.estado === 'authorized' ? 'activo' : vivo.estado === 'paused' ? 'pausado' : 'pendiente';
  return {
    ofrecido: true, estado,
    url: vivo?.estado === 'pending' ? vivo.url_autorizar : null,
    importe: vivo ? Number(vivo.importe) : (alta.ok ? alta.importe : null),
    noDisponible: alta.ok ? null : alta.error,
  };
}

export async function GET(req: NextRequest) {
  const limited = await enforceRateLimit(req, 'public-debito-cuota-get', { max: 30, windowSeconds: 60 });
  if (limited) return limited;
  const sp = req.nextUrl.searchParams;
  const c = await autenticar(req, sp.get('studioId'), sp.get('suscripcionId'));
  if (c instanceof NextResponse) return c;
  try {
    const d = await leerDatos(c);
    if (!d.ofrecido && d.vivos.length === 0) return NextResponse.json({ ofrecido: false } satisfies EstadoDebitoAlumna);
    const config = await configDelEstudio(c.admin, c.studioId);
    if (!config.ok) return NextResponse.json({ ofrecido: false } satisfies EstadoDebitoAlumna);
    const vivo = await releerVivos(c, config.accessToken, d.vivos);
    return NextResponse.json(vista(d, vivo));
  } catch (err) {
    return errorInterno('public/debito-cuota:GET', err, 'No se pudo leer tu débito automático.');
  }
}

export async function POST(req: NextRequest) {
  const limited = await enforceRateLimit(req, 'public-debito-cuota', { max: 6, windowSeconds: 60 });
  if (limited) return limited;
  const body = await req.json().catch(() => null) as { studioId?: unknown; suscripcionId?: unknown; accion?: unknown; email?: unknown } | null;
  const c = await autenticar(req, body?.studioId, body?.suscripcionId);
  if (c instanceof NextResponse) return c;
  if (body?.accion !== 'activar' && body?.accion !== 'cancelar') return NextResponse.json({ error: 'Acción no válida' }, { status: 400 });

  try {
    const config = await configDelEstudio(c.admin, c.studioId);
    if (!config.ok) return NextResponse.json({ error: 'Tu estudio no cobra con Mercado Pago ahora.' }, { status: 409 });
    const d = await leerDatos(c);

    if (body.accion === 'cancelar') {
      // Darse de baja siempre se puede (aunque el estudio ya no lo ofrezca o la página esté cerrada).
      for (const f of d.vivos) {
        if (!(await cancelarDebito(c.admin, config.accessToken, f, 'el cliente lo dio de baja'))) {
          return NextResponse.json({ error: 'Mercado Pago no contestó. Probá de nuevo en unos minutos; tu débito sigue activo.' }, { status: 502 });
        }
      }
      return NextResponse.json(vista(d, null));
    }

    // Activar es comprometer cobros: la misma puerta que comprar en la app.
    const cerrada = await paginaCerradaParaPeticion(req, c.studioId);
    if (cerrada) return cerrada;

    const vivo = await releerVivos(c, config.accessToken, d.vivos);
    const alta = decidirAltaDebito({
      ofrecido: d.ofrecido, cuota: d.cuota, vivo, renovacionPendiente: d.renovacionPendiente, email: body.email,
    });
    if (!alta.ok) return NextResponse.json({ error: alta.error }, { status: alta.status });

    // Uno pendiente de autorizar con el mismo importe: se reutiliza (dos toques no abren dos). Si no, se cancela.
    if (vivo?.estado === 'pending') {
      if (Number(vivo.importe) === alta.importe && vivo.url_autorizar) {
        const pre = await leerSuscripcion(config.accessToken, vivo.preapproval_id);
        const mismoCorreo = pre.ok && (pre.datos.payer_email ?? '').toLowerCase() === String(body.email).trim().toLowerCase();
        if (mismoCorreo) return NextResponse.json({ url: vivo.url_autorizar });
      }
      await cancelarDebito(c.admin, config.accessToken, vivo, 'se pidió otro');
    }

    const base = appUrl().replace(/\/+$/, '');
    const backUrl = d.slug ? `${base}/portal/${encodeURIComponent(d.slug)}/bonos?debito=1` : base;
    const cuerpo = cuerpoPreapprovalDebito({
      referencia: referenciaDeDebito(c.studioId, c.suscripcionId),
      nombreEstudio: d.nombreEstudio, nombrePlan: d.cuota!.nombrePlan, importe: alta.importe, moneda: MONEDA,
      frecuenciaMeses: alta.frecuenciaMeses, email: String(body.email), backUrl,
      inicio: inicioDelDebito({ fechaFin: d.cuota!.fechaFin, hayRenovacionPendiente: !!d.renovacionPendiente, ahora: new Date() }),
    });
    // Un doble toque en el mismo minuto no crea dos suscripciones. Con el correo y el importe en la clave: si cambian en
    // ese minuto, el de antes ya se canceló arriba, y con la misma clave Mercado Pago devolvería ESE (cancelado).
    const huella = createHash('sha256').update(`${String(body.email).trim().toLowerCase()}|${alta.importe}`).digest('hex').slice(0, 16);
    const idem = `deb-${c.studioId}-${c.suscripcionId}-${Math.floor(Date.now() / 60_000)}-${huella}`;
    const creada = await crearSuscripcion(config.accessToken, cuerpo, idem);
    if (!creada.ok || !creada.datos.id || !creada.datos.init_point) {
      const correo = creada.ok ? false : /payer_email|email/i.test(creada.error);
      Sentry.captureMessage('[debito-cuota] Mercado Pago no creó la suscripción', {
        level: 'warning', tags: { area: 'cobros', pasarela: 'mercadopago' },
        extra: { studioId: c.studioId, status: creada.ok ? 200 : creada.status, error: creada.ok ? 'sin init_point' : creada.error },
      });
      return NextResponse.json({
        error: correo
          ? 'Mercado Pago no aceptó ese correo. Tiene que ser el de tu cuenta de Mercado Pago.'
          : 'Mercado Pago no contestó. Probá de nuevo en unos minutos. No se te cobró nada.',
      }, { status: 502 });
    }
    const { error: insErr } = await c.admin.from('debitos_cuota').upsert({
      preapproval_id: creada.datos.id, studio_id: c.studioId, socio_id: c.socioId, suscripcion_id: c.suscripcionId,
      estado: 'pending', importe: alta.importe, moneda: MONEDA, frecuencia_meses: alta.frecuenciaMeses,
      url_autorizar: creada.datos.init_point, actualizado_en: new Date().toISOString(),
    }, { onConflict: 'preapproval_id' });
    if (insErr) {
      // Sin la fila no se sabría a qué cuota aplicar los cobros: se cancela en Mercado Pago antes de que autorice.
      await cancelarDebito(c.admin, config.accessToken, {
        preapproval_id: creada.datos.id, studio_id: c.studioId, socio_id: c.socioId, suscripcion_id: c.suscripcionId,
        estado: 'pending', importe: alta.importe, moneda: MONEDA, frecuencia_meses: alta.frecuenciaMeses, url_autorizar: null,
      }, 'no se pudo guardar');
      throw new Error(insErr.message);
    }
    return NextResponse.json({ url: creada.datos.init_point });
  } catch (err) {
    return errorInterno('public/debito-cuota:POST', err, 'No se pudo preparar el débito automático. No se te cobró nada.');
  }
}
