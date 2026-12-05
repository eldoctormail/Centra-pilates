import { NextRequest, NextResponse } from 'next/server';
import { socioAutenticado } from '@/lib/db/supabase-data-admin';
import { verificarUsuarioSupabase } from '@/lib/auth-server';
import { enforceRateLimit } from '@/lib/rate-limit';
import { errorInterno } from '@/lib/errores-servidor';
import { ejerciciosCasaDeAlumna } from '@/lib/datos-salud/ejercicios-casa-servidor';

// Los ejercicios para casa que le dejaron a la alumna en sus notas de sesión.
//
// Mismo criterio que `public/historial`: sesión real de la alumna y la identidad
// sale del token verificado, NUNCA del body. Es dato de salud: con el `socioId`
// del cliente, cualquiera leería los de otra alumna del estudio.
//
// POST y no GET para que el `studioId` no acabe en la URL ni en los logs del CDN.
// No muta nada.
export async function POST(req: NextRequest) {
  const limited = await enforceRateLimit(req, 'public-ejercicios-casa', { max: 30, windowSeconds: 60 });
  if (limited) return limited;

  const body = await req.json().catch(() => null) as { studioId?: string } | null;
  if (!body?.studioId || typeof body.studioId !== 'string') {
    return NextResponse.json({ error: 'Falta el estudio' }, { status: 400 });
  }

  const user = await verificarUsuarioSupabase(req);
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const socioId = await socioAutenticado(user.userId, body.studioId);
  if (!socioId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  try {
    return NextResponse.json(await ejerciciosCasaDeAlumna(body.studioId, socioId));
  } catch (err) {
    return errorInterno('public/ejercicios-casa:POST', err,
      'No pudimos cargar tus ejercicios. Volvé a intentarlo.');
  }
}
