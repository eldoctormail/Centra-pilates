import { NextRequest } from 'next/server';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { enforceRateLimit } from '@/lib/rate-limit';
import {
  contarLineas, leerAttlog, normalizarSerie, opcionesParaEquipo, puntoDeRuta,
} from '@/lib/huella/adms';
import { anotarContacto, equipoAutorizadoPorSerie } from '@/lib/huella/equipos-servidor';
import { procesarMarcacion } from '@/lib/huella/procesar';

// El servidor «ADMS» / «Push» para los lectores de huellas ZKTeco
// (lib/huella/adms.ts explica el protocolo). En el equipo se pone como servidor
// la dirección de Centra (IP o dominio) y su puerto; el equipo llama solo a
// /iclock/cdata, /iclock/getrequest y /iclock/devicecmd.
//
// Seguridad: el protocolo no lleva contraseña, así que solo se procesa lo que
// llega de un número de serie dado de alta y activo, en un estudio con la
// función encendida (`equipoAutorizadoPorSerie`). A cualquier otro se le
// contesta igual que a uno válido —sin decir si existe— y no se toca nada.
// Límite por IP contra quien pruebe números de serie a ciegas.
//
// Las respuestas son texto plano, como las espera el firmware.

export const dynamic = 'force-dynamic';

const texto = (cuerpo: string, status = 200) =>
  new Response(cuerpo, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

type Ctx = { params: Promise<{ ruta: string[] }> };

async function limitado(req: NextRequest) {
  return enforceRateLimit(req, 'huella-iclock', { max: 300, windowSeconds: 60 });
}

export async function GET(req: NextRequest, { params }: Ctx) {
  const lim = await limitado(req);
  if (lim) return lim;
  const punto = puntoDeRuta((await params).ruta);
  const sn = normalizarSerie(req.nextUrl.searchParams.get('SN') ?? req.nextUrl.searchParams.get('sn'));
  if (!sn) return texto('ERROR', 400);

  const admin = getSupabaseAdmin();
  if (!admin) return texto('ERROR', 503);
  let equipo = null;
  try {
    equipo = await equipoAutorizadoPorSerie(admin, sn);
  } catch (err) {
    console.error('[huella] iclock GET', err);
    return texto('ERROR', 503);
  }
  if (equipo) await anotarContacto(admin, equipo.id);

  // Lo que el equipo pide al arrancar: su configuración.
  if (punto === 'cdata') return texto(opcionesParaEquipo(sn));
  // «¿Hay órdenes?» → nunca. Ping, registro y el resto: OK.
  return texto('OK');
}

export async function POST(req: NextRequest, { params }: Ctx) {
  const lim = await limitado(req);
  if (lim) return lim;
  const punto = puntoDeRuta((await params).ruta);
  const sn = normalizarSerie(req.nextUrl.searchParams.get('SN') ?? req.nextUrl.searchParams.get('sn'));
  if (!sn) return texto('ERROR', 400);
  // Un lote de marcaciones son pocos KB; más que esto no es un lector.
  const cuerpo = (await req.text().catch(() => '')).slice(0, 512_000);
  const tabla = (req.nextUrl.searchParams.get('table') ?? '').toUpperCase();

  if (punto !== 'cdata') return texto('OK');

  const admin = getSupabaseAdmin();
  if (!admin) return texto('ERROR', 503);
  try {
    const equipo = await equipoAutorizadoPorSerie(admin, sn);
    // Desconocido o apagado: OK sin procesar (no se le dice nada a quien prueba).
    // OPERLOG (altas, huellas, operaciones del menú) y fotos: no se guardan.
    if (!equipo || tabla !== 'ATTLOG') return texto(`OK: ${contarLineas(cuerpo)}`);
    await anotarContacto(admin, equipo.id);

    const { marcaciones, descartadas } = leerAttlog(cuerpo);
    if (descartadas) console.warn(`[huella] ${descartadas} línea(s) de ATTLOG sin entender del equipo ${equipo.id}`);
    for (const m of marcaciones) {
      await procesarMarcacion(admin, {
        studioId: equipo.studioId, fuente: equipo.id, pin: m.pin, marcadaEn: m.marcadaEn, equipoDesde: equipo.creadoEn,
      });
    }
    return texto(`OK: ${marcaciones.length + descartadas}`);
  } catch (err) {
    // Sin OK el equipo vuelve a mandar el lote; lo ya procesado no se repite.
    console.error('[huella] iclock POST', err);
    return texto('ERROR', 500);
  }
}
