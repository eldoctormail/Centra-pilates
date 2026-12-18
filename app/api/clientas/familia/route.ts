import { NextRequest, NextResponse } from 'next/server';
import { verificarSesionStaff } from '@/lib/auth-server';
import { puedeGestionarClientas } from '@/lib/permisos-reglas';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { enforceRateLimit } from '@/lib/rate-limit';
import { errorInterno } from '@/lib/errores-servidor';
import { desvincularFamilia, familiaDeClienta, vincularFamilia } from '@/lib/familia/servidor';
import { esRelacion } from '@/lib/familia/reglas';

export const dynamic = 'force-dynamic';

// Cuentas familiares desde la ficha de una clienta (lib/familia/reglas.ts).
//
// La tabla `socios_familia` es solo service_role: el estudio sale SIEMPRE de la
// sesión de staff, nunca del body, y las dos fichas se buscan dentro de ese estudio.
// Ver y cambiar la familia es trabajo de mostrador (`puedeGestionarClientas`), como
// dar de alta o editar una clienta.

const texto = (x: unknown) => (typeof x === 'string' && x.trim().length > 0 && x.length <= 100 ? x.trim() : null);

export async function GET(req: NextRequest) {
  const sesion = await verificarSesionStaff(req);
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!puedeGestionarClientas(sesion.rol)) return NextResponse.json({ error: 'No tenés permiso para ver la familia' }, { status: 403 });
  const socioId = texto(req.nextUrl.searchParams.get('socioId'));
  if (!socioId) return NextResponse.json({ error: 'Falta la clienta' }, { status: 400 });
  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: 'Servidor no configurado' }, { status: 503 });
  try {
    return NextResponse.json(await familiaDeClienta(admin, sesion.studioId, socioId));
  } catch (err) {
    return errorInterno('clientas/familia:GET', err, 'No se pudo leer la familia.');
  }
}

export async function POST(req: NextRequest) {
  const limited = await enforceRateLimit(req, 'clientas-familia', { max: 30, windowSeconds: 60 });
  if (limited) return limited;
  const sesion = await verificarSesionStaff(req);
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!puedeGestionarClientas(sesion.rol)) return NextResponse.json({ error: 'No tenés permiso para cambiar la familia' }, { status: 403 });
  const body = (await req.json().catch(() => null)) as { accion?: unknown; titularId?: unknown; aCargoId?: unknown; relacion?: unknown } | null;
  const aCargoId = texto(body?.aCargoId);
  if (!aCargoId) return NextResponse.json({ error: 'Falta la persona a cargo' }, { status: 400 });
  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: 'Servidor no configurado' }, { status: 503 });
  try {
    if (body?.accion === 'quitar') {
      await desvincularFamilia(admin, { studioId: sesion.studioId, aCargoId });
      return NextResponse.json({ ok: true });
    }
    if (body?.accion === 'vincular') {
      const titularId = texto(body.titularId);
      if (!titularId) return NextResponse.json({ error: 'Falta la titular' }, { status: 400 });
      const relacion = body.relacion == null ? null : esRelacion(body.relacion) ? body.relacion : undefined;
      if (relacion === undefined) return NextResponse.json({ error: 'Relación no válida' }, { status: 400 });
      const r = await vincularFamilia(admin, { studioId: sesion.studioId, titularId, aCargoId, relacion, creadoPor: sesion.userId });
      if ('error' in r) return NextResponse.json({ error: r.error }, { status: r.status });
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: 'Acción no válida' }, { status: 400 });
  } catch (err) {
    return errorInterno('clientas/familia:POST', err, 'No se pudo guardar la familia.');
  }
}
