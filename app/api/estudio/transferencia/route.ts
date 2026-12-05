import { NextRequest, NextResponse } from 'next/server';
import { verificarSesionStaff } from '@/lib/auth-server';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { errorInterno } from '@/lib/errores-servidor';
import { enforceRateLimit } from '@/lib/rate-limit';
import { puedeCambiarCuentaDeCobro } from '@/lib/billing/cuenta-cobro';
import { datosTransferenciaDeFila, validarDatosTransferencia } from '@/lib/transferencia/reglas';
import { uid } from '@/lib/utils';

export const dynamic = 'force-dynamic';

// ─────────────────────────────────────────────────────────────────────────────
// Pago por transferencia (Configuración › Cobros y facturas): el alias o CBU/CVU
// que ven las alumnas para pagar un recibo desde su banco.
//
// Es la cuenta donde entra el dinero, así que la cambia SOLO la dueña (como los
// datos SEPA, `puedeCambiarCuentaDeCobro`) y por el servidor: las columnas
// `studios.transferencia_*` no son escribibles por `authenticated` (migr
// 20261205200000). Cada cambio queda en Actividad.
// ─────────────────────────────────────────────────────────────────────────────

const COLUMNAS = 'id, owner_auth_user_id, transferencia_alias, transferencia_cbu, transferencia_titular, transferencia_banco';

export async function GET(req: NextRequest) {
  const sesion = await verificarSesionStaff(req);
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: 'Servidor no configurado' }, { status: 503 });
  const { data, error } = await admin.from('studios').select(COLUMNAS).eq('id', sesion.studioId).maybeSingle();
  if (error || !data) {
    return errorInterno('estudio:transferencia:leer', error ?? new Error('sin estudio'), 'No se pudieron leer los datos de la transferencia.');
  }
  return NextResponse.json({
    datos: {
      alias: (data.transferencia_alias as string | null) ?? '',
      cbu: (data.transferencia_cbu as string | null) ?? '',
      titular: (data.transferencia_titular as string | null) ?? '',
      banco: (data.transferencia_banco as string | null) ?? '',
    },
    activa: datosTransferenciaDeFila(data) !== null,
    puedeCambiar: puedeCambiarCuentaDeCobro({ rol: sesion.rol, esDuena: data.owner_auth_user_id === sesion.userId }),
  });
}

export async function PUT(req: NextRequest) {
  const sesion = await verificarSesionStaff(req);
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const limitado = await enforceRateLimit(req, 'estudio-transferencia', { max: 20, windowSeconds: 60 }, sesion.userId);
  if (limitado) return limitado;

  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: 'Servidor no configurado' }, { status: 503 });

  // El estudio de la sesión, nunca del body.
  const { data: studio, error: errLeer } = await admin.from('studios').select(COLUMNAS).eq('id', sesion.studioId).maybeSingle();
  if (errLeer || !studio) {
    return errorInterno('estudio:transferencia:leer', errLeer ?? new Error('sin estudio'),
      'No se pudo leer tu estudio. Intentalo de nuevo en unos segundos.');
  }
  if (!puedeCambiarCuentaDeCobro({ rol: sesion.rol, esDuena: studio.owner_auth_user_id === sesion.userId })) {
    return NextResponse.json({ error: 'Solo la dueña del estudio puede cambiar la cuenta donde le transfieren.' }, { status: 403 });
  }

  const validado = validarDatosTransferencia(await req.json().catch(() => null));
  if (!validado.ok) return NextResponse.json({ error: validado.error }, { status: 400 });
  const { datos } = validado;

  const sinCambios = datos.alias === (studio.transferencia_alias ?? null)
    && datos.cbu === (studio.transferencia_cbu ?? null)
    && datos.titular === (studio.transferencia_titular ?? null)
    && datos.banco === (studio.transferencia_banco ?? null);
  const respuesta = { alias: datos.alias ?? '', cbu: datos.cbu ?? '', titular: datos.titular ?? '', banco: datos.banco ?? '' };
  if (sinCambios) return NextResponse.json({ ok: true, datos: respuesta, sinCambios: true });

  const { error: errUpd } = await admin.from('studios').update({
    transferencia_alias: datos.alias, transferencia_cbu: datos.cbu,
    transferencia_titular: datos.titular, transferencia_banco: datos.banco,
  }).eq('id', studio.id);
  if (errUpd) return errorInterno('estudio:transferencia:guardar', errUpd, 'No se pudieron guardar los datos. Volvé a intentarlo.');

  // Constancia en Actividad: quién cambió la cuenta donde transfieren las alumnas. Si falla, el cambio ya está.
  const activa = !!(datos.alias || datos.cbu);
  const cuenta = datos.alias ?? (datos.cbu ? `CBU terminado en ${datos.cbu.slice(-4)}` : '');
  const { error: errLog } = await admin.from('actividad_reciente').insert({
    id: uid(), studio_id: studio.id, tipo: 'CUENTA_COBRO_CAMBIADA',
    texto: activa ? `Datos para transferir actualizados (${cuenta})` : 'Se quitó el pago por transferencia',
    socio_id: null, enlace: '/configuracion?tab=estudio&sub=cobros', creado_en: new Date().toISOString(), actor_nombre: sesion.nombre,
  });
  if (errLog) console.error('[estudio:transferencia] no se pudo registrar la actividad', errLog.message);

  return NextResponse.json({ ok: true, datos: respuesta });
}
