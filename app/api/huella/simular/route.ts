import { NextRequest, NextResponse } from 'next/server';
import { verificarSesionStaff } from '@/lib/auth-server';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { errorInterno, errorPeticion } from '@/lib/errores-servidor';
import { enforceRateLimit } from '@/lib/rate-limit';
import { puedeGestionarCalendario } from '@/lib/permisos-reglas';
import { normalizarPin } from '@/lib/huella/adms';
import { FUENTE_SIMULADOR, procesarMarcacion } from '@/lib/huella/procesar';

// Modo de prueba: hace lo mismo que una marcación del lector, sin lector. Pasa
// por el mismo camino (vínculo, reserva, asistencia, historial), así que con un
// 🟢 MARCA LA ASISTENCIA DE VERDAD: la pantalla lo avisa. Funciona aunque la
// función esté apagada, para poder probar antes de conectar el equipo.
//
//   POST { pin } → el resultado, como lo vería recepción.

export async function POST(req: NextRequest) {
  const sesion = await verificarSesionStaff(req);
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!puedeGestionarCalendario(sesion.rol)) return errorPeticion('No tenés permiso para esto', 403);
  const limited = await enforceRateLimit(req, 'huella-simular', { max: 30, windowSeconds: 60 }, sesion.userId);
  if (limited) return limited;
  const body = (await req.json().catch(() => null)) as { pin?: unknown } | null;
  const pin = normalizarPin(typeof body?.pin === 'string' || typeof body?.pin === 'number' ? String(body.pin) : null);
  if (!pin) return errorPeticion('Escribí el ID del lector (el número de usuario).', 400);

  const admin = getSupabaseAdmin();
  if (!admin) return errorInterno('huella/simular', new Error('sin service-role'), 'No pudimos probar la marcación.');
  try {
    // Segundos con milisegundos: dos pruebas seguidas no chocan con la clave de duplicados.
    const r = await procesarMarcacion(admin, { studioId: sesion.studioId, fuente: FUENTE_SIMULADOR, pin, marcadaEn: new Date().toISOString() });
    return NextResponse.json(r);
  } catch (err) {
    return errorInterno('huella/simular', err, 'No pudimos probar la marcación.');
  }
}
