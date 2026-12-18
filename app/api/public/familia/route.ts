import { NextRequest, NextResponse } from 'next/server';
import { socioAutenticado } from '@/lib/db/supabase-data-admin';
import { verificarUsuarioSupabase } from '@/lib/auth-server';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { enforceRateLimit } from '@/lib/rate-limit';
import { errorInterno } from '@/lib/errores-servidor';
import { familiaParaPortal } from '@/lib/familia/servidor';

export const dynamic = 'force-dynamic';

// «Mi familia» en la app de la alumna (cuentas familiares, lib/familia/reglas.ts): las
// personas a cargo de quien firma el JWT, con sus próximas clases y sus packs. Reservar,
// cancelar y comprar por ellas va por las rutas de siempre con `paraSocioId`
// (/api/public/reserva y /api/mercadopago/checkout), que lo vuelven a autorizar.
//
// La titular sale del token, nunca del body. Sin nadie a cargo, la lista viene vacía.
export async function POST(req: NextRequest) {
  const limited = await enforceRateLimit(req, 'public-familia', { max: 30, windowSeconds: 60 });
  if (limited) return limited;
  const body = (await req.json().catch(() => null)) as { studioId?: unknown } | null;
  const studioId = typeof body?.studioId === 'string' ? body.studioId : '';
  if (!studioId) return NextResponse.json({ error: 'Falta el estudio' }, { status: 400 });

  const user = await verificarUsuarioSupabase(req);
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const titularId = await socioAutenticado(user.userId, studioId);
  if (!titularId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: 'Servicio no disponible' }, { status: 503 });
  try {
    return NextResponse.json({ personas: await familiaParaPortal(admin, studioId, titularId) });
  } catch (err) {
    return errorInterno('public/familia:POST', err, 'No pudimos leer tu familia.');
  }
}
