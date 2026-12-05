import { NextRequest, NextResponse } from 'next/server';
import { verificarSesionStaff } from '@/lib/auth-server';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { puedeMoverDinero } from '@/lib/permisos-reglas';
import { estudioCobraConMercadoPago } from '@/lib/mercadopago/cuenta';
import { appUrl } from '@/lib/app-url';
import { errorInterno } from '@/lib/errores-servidor';
import { enlacePagosEnLaApp } from '@/lib/cobros/mensaje-deuda';

export const dynamic = 'force-dynamic';

// ¿Puede la alumna pagar lo que debe desde su app? Lo pregunta la ficha de «Quién me debe»
// para poner, en el WhatsApp ya escrito, el enlace a «Pagos» de la app. Solo si el estudio
// cobra online (Mercado Pago, o Stripe donde lo haya): sin eso, el mensaje sigue mandando a
// recepción, como siempre. La cuenta de Mercado Pago solo la lee la propietaria
// (`/api/mercadopago/configuracion`); esto devuelve un sí o un no, nunca la cuenta.
export async function GET(req: NextRequest) {
  const sesion = await verificarSesionStaff(req);
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!puedeMoverDinero(sesion.rol)) return NextResponse.json({ error: 'Sin permiso' }, { status: 403 });
  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ enlace: null });
  try {
    const { data: estudio, error } = await admin
      .from('studios').select('slug, stripe_account_id').eq('id', sesion.studioId).maybeSingle();
    if (error) throw error;
    if (!estudio?.slug) return NextResponse.json({ enlace: null });
    const cobraOnline = Boolean(estudio.stripe_account_id) || await estudioCobraConMercadoPago(admin, sesion.studioId);
    return NextResponse.json({ enlace: cobraOnline ? enlacePagosEnLaApp(appUrl(), estudio.slug) : null });
  } catch (err) {
    return errorInterno('cobros/pago-en-la-app', err, 'No se pudo comprobar el pago desde la app.');
  }
}
