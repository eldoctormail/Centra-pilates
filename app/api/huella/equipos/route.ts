import { NextRequest, NextResponse } from 'next/server';
import { verificarSesionStaff } from '@/lib/auth-server';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { errorInterno, errorPeticion } from '@/lib/errores-servidor';
import { uuidV4 } from '@/lib/utils';
import { normalizarSerie } from '@/lib/huella/adms';
import { aEquipo, COLS_EQUIPO, hashToken, nuevoToken } from '@/lib/huella/equipos-servidor';

// Los lectores de huellas del estudio. Solo la propietaria: dar de alta un
// número de serie es decir «de este equipo me creo las marcaciones».
//
//   POST   { numeroSerie, nombre?, conToken? } → alta (el token, si se pide, se enseña UNA vez).
//   PATCH  { id, activo?, nombre?, nuevoToken? } → pausar/reanudar, renombrar, cambiar el token.
//   DELETE ?id=… → baja. Sus marcaciones se quedan en el historial.

async function propietaria(req: NextRequest) {
  const sesion = await verificarSesionStaff(req);
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (sesion.rol !== 'PROPIETARIO') return errorPeticion('Solo la dueña del estudio puede gestionar los lectores.', 403);
  return sesion;
}

const nombreValido = (v: unknown) => typeof v === 'string' && v.trim().length >= 1 && v.trim().length <= 60 ? v.trim() : null;

export async function POST(req: NextRequest) {
  const sesion = await propietaria(req);
  if (sesion instanceof Response) return sesion;
  const body = (await req.json().catch(() => null)) as { numeroSerie?: unknown; nombre?: unknown; conToken?: unknown } | null;
  const sn = normalizarSerie(typeof body?.numeroSerie === 'string' ? body.numeroSerie : null);
  if (!sn) return errorPeticion('El número de serie no es válido: son letras y números, como figura en la etiqueta del equipo.', 400);
  const nombre = body?.nombre === undefined ? 'Lector de huellas' : nombreValido(body.nombre);
  if (!nombre) return errorPeticion('El nombre tiene que tener entre 1 y 60 caracteres.', 400);
  const token = body?.conToken === true ? nuevoToken() : null;

  const admin = getSupabaseAdmin();
  if (!admin) return errorInterno('huella/equipos', new Error('sin service-role'), 'No pudimos dar de alta el lector.');
  const { data, error } = await admin.from('huella_equipos').insert({
    id: `zk-${uuidV4()}`, studio_id: sesion.studioId, numero_serie: sn, nombre, token_hash: token ? hashToken(token) : null,
  }).select(COLS_EQUIPO).single();
  if (error) {
    // Mismo mensaje sea de este estudio o de otro: no se confirma dónde está un equipo ajeno.
    if (error.code === '23505') return errorPeticion('Ese número de serie ya está dado de alta.', 409);
    return errorInterno('huella/equipos:POST', error, 'No pudimos dar de alta el lector.');
  }
  return NextResponse.json({ equipo: aEquipo(data as Parameters<typeof aEquipo>[0]), token });
}

export async function PATCH(req: NextRequest) {
  const sesion = await propietaria(req);
  if (sesion instanceof Response) return sesion;
  const body = (await req.json().catch(() => null)) as { id?: unknown; activo?: unknown; nombre?: unknown; nuevoToken?: unknown } | null;
  if (typeof body?.id !== 'string') return errorPeticion('Falta el lector', 400);
  const cambios: Record<string, unknown> = {};
  if (typeof body.activo === 'boolean') cambios.activo = body.activo;
  if (body.nombre !== undefined) {
    const n = nombreValido(body.nombre);
    if (!n) return errorPeticion('El nombre tiene que tener entre 1 y 60 caracteres.', 400);
    cambios.nombre = n;
  }
  const token = body.nuevoToken === true ? nuevoToken() : null;
  if (token) cambios.token_hash = hashToken(token);
  if (body.nuevoToken === false) cambios.token_hash = null;
  if (Object.keys(cambios).length === 0) return errorPeticion('No hay nada que cambiar', 400);

  const admin = getSupabaseAdmin();
  if (!admin) return errorInterno('huella/equipos', new Error('sin service-role'), 'No pudimos guardar el cambio.');
  const { data, error } = await admin.from('huella_equipos').update(cambios)
    .eq('id', body.id).eq('studio_id', sesion.studioId).select(COLS_EQUIPO).maybeSingle();
  if (error) return errorInterno('huella/equipos:PATCH', error, 'No pudimos guardar el cambio.');
  if (!data) return errorPeticion('No encontramos ese lector.', 404);
  return NextResponse.json({ equipo: aEquipo(data as Parameters<typeof aEquipo>[0]), token });
}

export async function DELETE(req: NextRequest) {
  const sesion = await propietaria(req);
  if (sesion instanceof Response) return sesion;
  const id = req.nextUrl.searchParams.get('id');
  if (!id) return errorPeticion('Falta el lector', 400);
  const admin = getSupabaseAdmin();
  if (!admin) return errorInterno('huella/equipos', new Error('sin service-role'), 'No pudimos quitar el lector.');
  const { data, error } = await admin.from('huella_equipos').delete().eq('id', id).eq('studio_id', sesion.studioId).select('id');
  if (error) return errorInterno('huella/equipos:DELETE', error, 'No pudimos quitar el lector.');
  if (!data?.length) return errorPeticion('No encontramos ese lector.', 404);
  return NextResponse.json({ ok: true });
}
