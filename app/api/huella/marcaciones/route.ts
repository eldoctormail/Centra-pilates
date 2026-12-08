import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { errorInterno, errorPeticion } from '@/lib/errores-servidor';
import { enforceRateLimit } from '@/lib/rate-limit';
import { horaDelEquipoAInstante, normalizarPin } from '@/lib/huella/adms';
import { anotarContacto, equipoAutorizadoPorToken } from '@/lib/huella/equipos-servidor';
import { procesarMarcacion } from '@/lib/huella/procesar';

// La otra puerta para las marcaciones: un programa puente en la red del estudio
// que lee el lector (por ejemplo, un equipo sin Push, por su puerto 4370) y las
// reenvía acá. Va con el token del equipo (se genera al darlo de alta con
// «Usar token»): `Authorization: Bearer zkh_…`.
//
//   POST { marcaciones: [{ pin, hora }] }
//     hora: ISO con zona («2026-12-08T12:58:12Z») o la del equipo sin zona
//     («2026-12-08 09:58:12», hora del estudio).
//   → { procesadas, duplicadas, antiguas, invalidas }

const MAX_POR_LOTE = 500;

export async function POST(req: NextRequest) {
  const limited = await enforceRateLimit(req, 'huella-puente', { max: 120, windowSeconds: 60 });
  if (limited) return limited;
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim() ?? '';
  if (!token) return errorPeticion('Falta la cabecera Authorization: Bearer <token del lector>.', 401);

  const admin = getSupabaseAdmin();
  if (!admin) return errorInterno('huella/marcaciones', new Error('sin service-role'), 'No pudimos recibir las marcaciones.');
  let equipo;
  try {
    equipo = await equipoAutorizadoPorToken(admin, token);
  } catch (err) {
    return errorInterno('huella/marcaciones', err, 'No pudimos recibir las marcaciones.');
  }
  if (!equipo) return errorPeticion('Token no válido, lector pausado o asistencia con huella apagada.', 401);

  const body = (await req.json().catch(() => null)) as { marcaciones?: unknown } | null;
  if (!Array.isArray(body?.marcaciones)) return errorPeticion('Falta la lista de marcaciones.', 400);
  if (body.marcaciones.length > MAX_POR_LOTE) return errorPeticion(`Como mucho ${MAX_POR_LOTE} marcaciones por envío.`, 413);
  await anotarContacto(admin, equipo.id);

  const cuenta = { procesadas: 0, duplicadas: 0, antiguas: 0, invalidas: 0 };
  try {
    for (const m of body.marcaciones as { pin?: unknown; hora?: unknown }[]) {
      const pin = normalizarPin(typeof m?.pin === 'string' || typeof m?.pin === 'number' ? String(m.pin) : null);
      const hora = typeof m?.hora === 'string' ? m.hora : '';
      const instante = /[zZ]|[+-]\d{2}:?\d{2}$/.test(hora) && !Number.isNaN(Date.parse(hora))
        ? new Date(Date.parse(hora)).toISOString()
        : horaDelEquipoAInstante(hora);
      if (!pin || !instante) { cuenta.invalidas++; continue; }
      const r = await procesarMarcacion(admin, {
        studioId: equipo.studioId, fuente: equipo.id, pin, marcadaEn: instante, equipoDesde: equipo.creadoEn,
      });
      if (r.estado === 'procesada') cuenta.procesadas++;
      else if (r.estado === 'duplicada') cuenta.duplicadas++;
      else cuenta.antiguas++;
    }
  } catch (err) {
    // Lo ya procesado no se repite al reenviar el lote entero.
    return errorInterno('huella/marcaciones', err, 'No pudimos procesar todas las marcaciones. Reenviá el lote.');
  }
  return NextResponse.json(cuenta);
}
