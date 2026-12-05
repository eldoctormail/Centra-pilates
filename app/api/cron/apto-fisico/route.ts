// Apto físico: lo llama el cron del despliegue (deploy/crontab) una vez al día con
// `Authorization: Bearer <CRON_SECRET>`. Avisa a la alumna y al mostrador de los aptos
// físicos que vencen en DIAS_AVISO días y de los que vencen hoy (lib/apto-fisico/cron.ts).

import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { secretoValido } from '@/lib/salud/secreto';
import { barrerAptosFisicos } from '@/lib/apto-fisico/cron';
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
    const r = await barrerAptosFisicos(admin);
    return NextResponse.json(r, { status: r.errores > 0 ? 207 : 200 });
  } catch (err) {
    Sentry.captureException(err, { tags: { cron: 'apto-fisico' } });
    return errorInterno('cron/apto-fisico:GET', err, 'Error avisando de aptos físicos por vencer.');
  }
}
