// QR de Mercado Pago en la Caja: lo llama el cron del despliegue (deploy/crontab)
// cada 5 minutos con `Authorization: Bearer <CRON_SECRET>`. Cierra (o anula) las
// ventas cobradas con QR que la Caja dejó de mirar (lib/pos/barrido-qr-mp.ts).

import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { secretoValido } from '@/lib/salud/secreto';
import { barrerQrMercadoPago } from '@/lib/pos/barrido-qr-mp';
import { errorInterno } from '@/lib/errores-servidor';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: 'CRON_SECRET no configurado' }, { status: 503 });
  if (!secretoValido(req.headers.get('authorization'), secret)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: 'Persistencia no disponible' }, { status: 503 });
  try {
    const r = await barrerQrMercadoPago(admin);
    return NextResponse.json(r, { status: r.errores > 0 ? 207 : 200 });
  } catch (err) {
    Sentry.captureException(err, { tags: { cron: 'mp-qr-caja' } });
    return errorInterno('cron/mp-qr-caja:GET', err, 'Error repasando los cobros con QR de Mercado Pago.');
  }
}
