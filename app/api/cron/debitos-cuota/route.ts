// Débito automático de la cuota (Mercado Pago): lo llama el cron del despliegue (deploy/crontab) una vez al día con
// `Authorization: Bearer <CRON_SECRET>`. Relee cada débito vivo en Mercado Pago y lo ajusta a su cuota: lo cancela si
// la cuota terminó, se da de baja o la alumna ya no está; lo pausa y lo reanuda con la cuota; y le pone el precio nuevo
// si el estudio lo subió. Los cobros los aplica el webhook y, si un aviso no llega, el conciliador.
// Ver lib/mercadopago/debito-cuota.ts.

import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { secretoValido } from '@/lib/salud/secreto';
import { barrerDebitos } from '@/lib/mercadopago/debito-cuota';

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
  const r = await barrerDebitos(admin);
  return NextResponse.json(r, { status: r.errores > 0 ? 207 : 200 });
}
