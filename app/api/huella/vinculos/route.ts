import { NextRequest, NextResponse } from 'next/server';
import { verificarSesionStaff } from '@/lib/auth-server';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { errorInterno, errorPeticion } from '@/lib/errores-servidor';
import { puedeGestionarClientas } from '@/lib/permisos-reglas';
import { normalizarPin } from '@/lib/huella/adms';

// Qué ID de usuario del lector es qué clienta. Lo hace quien da de alta clientas
// (propietaria, gerencia, recepción): la huella se registra en el mostrador.
//
//   POST   { pin, socioId } → vincular (reemplaza el ID anterior de esa clienta).
//   DELETE ?pin=…           → desvincular.

async function sesionMostrador(req: NextRequest) {
  const sesion = await verificarSesionStaff(req);
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!puedeGestionarClientas(sesion.rol)) return errorPeticion('No tenés permiso para esto', 403);
  return sesion;
}

export async function POST(req: NextRequest) {
  const sesion = await sesionMostrador(req);
  if (sesion instanceof Response) return sesion;
  const body = (await req.json().catch(() => null)) as { pin?: unknown; socioId?: unknown } | null;
  const pin = normalizarPin(typeof body?.pin === 'string' || typeof body?.pin === 'number' ? String(body.pin) : null);
  if (!pin) return errorPeticion('El ID del lector son solo números (o letras y números), como figura en el equipo.', 400);
  if (typeof body?.socioId !== 'string' || !body.socioId) return errorPeticion('Elegí a qué cliente corresponde.', 400);

  const admin = getSupabaseAdmin();
  if (!admin) return errorInterno('huella/vinculos', new Error('sin service-role'), 'No pudimos vincular la huella.');
  // La clienta tiene que ser de ESTE estudio: el id llega del navegador.
  const { data: socia, error: eS } = await admin.from('socios').select('id, borrado_en')
    .eq('id', body.socioId).eq('studio_id', sesion.studioId).maybeSingle();
  if (eS) return errorInterno('huella/vinculos:POST', eS, 'No pudimos vincular la huella.');
  if (!socia || socia.borrado_en) return errorPeticion('No encontramos a ese cliente.', 404);

  const { data: ocupado } = await admin.from('huella_vinculos').select('socio_id')
    .eq('studio_id', sesion.studioId).eq('pin', pin).maybeSingle();
  if (ocupado && ocupado.socio_id !== body.socioId) {
    return errorPeticion(`El ID ${pin} ya es de otro cliente. Desvinculalo primero.`, 409);
  }
  // Una clienta, un ID: si ya tenía otro, se cambia.
  const { error: eDel } = await admin.from('huella_vinculos').delete()
    .eq('studio_id', sesion.studioId).eq('socio_id', body.socioId).neq('pin', pin);
  if (eDel) return errorInterno('huella/vinculos:POST', eDel, 'No pudimos vincular la huella.');
  const { error } = await admin.from('huella_vinculos')
    .upsert({ studio_id: sesion.studioId, pin, socio_id: body.socioId }, { onConflict: 'studio_id,pin' });
  if (error) {
    if (error.code === '23505') return errorPeticion(`El ID ${pin} ya es de otro cliente.`, 409);
    return errorInterno('huella/vinculos:POST', error, 'No pudimos vincular la huella.');
  }
  return NextResponse.json({ ok: true, pin });
}

export async function DELETE(req: NextRequest) {
  const sesion = await sesionMostrador(req);
  if (sesion instanceof Response) return sesion;
  const pin = normalizarPin(req.nextUrl.searchParams.get('pin'));
  if (!pin) return errorPeticion('Falta el ID', 400);
  const admin = getSupabaseAdmin();
  if (!admin) return errorInterno('huella/vinculos', new Error('sin service-role'), 'No pudimos desvincular la huella.');
  const { error } = await admin.from('huella_vinculos').delete().eq('studio_id', sesion.studioId).eq('pin', pin);
  if (error) return errorInterno('huella/vinculos:DELETE', error, 'No pudimos desvincular la huella.');
  return NextResponse.json({ ok: true });
}
