import { NextRequest, NextResponse } from 'next/server';
import { verificarSesionStaff } from '@/lib/auth-server';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { errorInterno, errorPeticion } from '@/lib/errores-servidor';
import { puedeGestionarCalendario } from '@/lib/permisos-reglas';
import { hoyEnEstudio } from '@/lib/utils';
import { estadoHuella } from '@/lib/huella/config-servidor';

// Asistencia con lector de huellas: lo que ve el panel y el interruptor.
//
//   GET ?dia=YYYY-MM-DD → estado, lectores, vínculos, ID sin vincular y marcaciones del día.
//                          Quien gestiona el calendario (propietaria, gerencia, recepción).
//   PUT { activa }       → encender o apagar. Solo la propietaria.

export async function GET(req: NextRequest) {
  const sesion = await verificarSesionStaff(req);
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!puedeGestionarCalendario(sesion.rol)) return errorPeticion('No tenés permiso para esto', 403);
  const diaPedido = req.nextUrl.searchParams.get('dia');
  const dia = diaPedido && /^\d{4}-\d{2}-\d{2}$/.test(diaPedido) ? diaPedido : hoyEnEstudio();
  const admin = getSupabaseAdmin();
  if (!admin) return errorInterno('huella/config', new Error('sin service-role'), 'No pudimos cargar la asistencia con huella.');
  try {
    const estado = await estadoHuella(admin, sesion.studioId, dia);
    return NextResponse.json({ ...estado, puedeConfigurar: sesion.rol === 'PROPIETARIO' });
  } catch (err) {
    return errorInterno('huella/config:GET', err, 'No pudimos cargar la asistencia con huella.');
  }
}

export async function PUT(req: NextRequest) {
  const sesion = await verificarSesionStaff(req);
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (sesion.rol !== 'PROPIETARIO') return errorPeticion('Solo la dueña del estudio puede activarla.', 403);
  const body = (await req.json().catch(() => null)) as { activa?: unknown } | null;
  if (typeof body?.activa !== 'boolean') return errorPeticion('Falta si se activa o no', 400);
  const admin = getSupabaseAdmin();
  if (!admin) return errorInterno('huella/config', new Error('sin service-role'), 'No pudimos guardar el cambio.');
  const { error } = await admin.from('studios').update({ asistencia_huella: body.activa }).eq('id', sesion.studioId);
  if (error) return errorInterno('huella/config:PUT', error, 'No pudimos guardar el cambio.');
  return NextResponse.json({ activa: body.activa });
}
