import { NextRequest, NextResponse } from 'next/server';
import { verificarSesionStaff } from '@/lib/auth-server';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { puedeGestionarClientas } from '@/lib/permisos-reglas';
import { enforceRateLimit } from '@/lib/rate-limit';
import { errorInterno } from '@/lib/errores-servidor';
import { ajustarDebitosDeCuota } from '@/lib/mercadopago/debito-cuota';

export const dynamic = 'force-dynamic';

// Débito automático de la cuota (Mercado Pago): el panel lo pide justo después de pausar, reanudar o dar de baja una
// cuota, para que el débito de la alumna se pause, se reanude o se cancele YA y no al día siguiente con el barrido
// (`/api/cron/debitos-cuota`). No decide nada nuevo: aplica la misma regla que el barrido (`decidirBarridoDebito`),
// releyendo la cuota en la base y el débito en Mercado Pago. Sin débito, no hace nada.
//
//   POST { suscripcionId }  →  { revisados, cancelados, cambiados, errores }

export async function POST(req: NextRequest) {
  const sesion = await verificarSesionStaff(req);
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!puedeGestionarClientas(sesion.rol)) return NextResponse.json({ error: 'Tu rol no gestiona cuotas' }, { status: 403 });
  const limitado = await enforceRateLimit(req, 'mp-debito-ajustar', { max: 30, windowSeconds: 60 }, sesion.userId);
  if (limitado) return limitado;

  const body = await req.json().catch(() => null) as { suscripcionId?: unknown } | null;
  const suscripcionId = body?.suscripcionId;
  if (typeof suscripcionId !== 'string' || !/^[A-Za-z0-9_-]{1,120}$/.test(suscripcionId)) {
    return NextResponse.json({ error: 'Falta la cuota' }, { status: 400 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: 'Servidor no configurado' }, { status: 503 });
  try {
    // Solo los débitos de una cuota de SU estudio (ajustarDebitosDeCuota filtra por studio_id).
    const r = await ajustarDebitosDeCuota(admin, sesion.studioId, suscripcionId);
    return NextResponse.json(r, { status: r.errores > 0 ? 207 : 200 });
  } catch (err) {
    return errorInterno('mercadopago/debito-cuota/ajustar', err, 'No se pudo ajustar el débito automático.');
  }
}
