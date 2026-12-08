// El protocolo «ADMS» / «Push» de los lectores ZKTeco, sin I/O.
//
// El lector habla HTTP con un servidor propio (en el equipo: Menú › Comunicación
// › Configuración de servidor en la nube / ADMS). Lo que usa Centra:
//
//   GET  /iclock/cdata?SN=…&options=all   → el equipo pide su configuración.
//   POST /iclock/cdata?SN=…&table=ATTLOG  → manda marcaciones, una por línea:
//        PIN \t AAAA-MM-DD HH:MM:SS \t estado \t verificación \t …
//   POST /iclock/cdata?SN=…&table=OPERLOG → altas, huellas, operaciones del
//        menú: NO se guarda (la huella vive solo en el lector); se contesta OK
//        para que no la reenvíe.
//   GET  /iclock/getrequest?SN=…          → «¿hay órdenes para mí?»: nunca.
//   POST /iclock/devicecmd?SN=…           → resultado de una orden: OK.
//
// La hora de la marcación viene SIN zona: es la hora del reloj del equipo, que
// se configura en la hora del estudio. Se convierte con la zona del estudio.
//
// Import relativo con extensión `.ts`: lo prueba `node --test`.

import { instanteEnEstudio, TZ_ESTUDIO } from '../utils.ts';

/** Número de serie normalizado, o `null` si no tiene forma de uno. */
export function normalizarSerie(sn: string | null | undefined): string | null {
  const s = (sn ?? '').trim().toUpperCase();
  return /^[A-Z0-9_-]{4,40}$/.test(s) ? s : null;
}

/** ID de usuario del lector («No. de usuario», el PIN). */
export function normalizarPin(pin: string | null | undefined): string | null {
  const p = (pin ?? '').trim();
  if (!/^[0-9A-Za-z]{1,24}$/.test(p)) return null;
  // «0007» y «7» son el mismo usuario en el lector numérico.
  return /^\d+$/.test(p) ? String(Number(p)) : p;
}

/** «2026-12-08 09:58:12» (hora del estudio) → instante ISO, o `null` si no es una fecha. */
export function horaDelEquipoAInstante(texto: string, tz: string = TZ_ESTUDIO): string | null {
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(texto.trim());
  if (!m) return null;
  const base = instanteEnEstudio(m[1], `${m[2]}:${m[3]}`, tz);
  if (!base) return null;
  const seg = Number(m[4] ?? 0);
  if (seg > 59) return null;
  return new Date(Date.parse(base) + seg * 1000).toISOString();
}

export interface MarcacionLeida {
  pin: string;
  /** Instante ISO. */
  marcadaEn: string;
}

/**
 * Las líneas de un POST `table=ATTLOG`. Formato clásico separado por
 * tabuladores (`PIN\thora\t…`); algunos firmwares mandan `PIN=1\tTime=…` y
 * también se aceptan. Lo que no se entiende se cuenta como descartado y no
 * rompe el resto.
 */
export function leerAttlog(cuerpo: string, tz: string = TZ_ESTUDIO): { marcaciones: MarcacionLeida[]; descartadas: number } {
  const marcaciones: MarcacionLeida[] = [];
  let descartadas = 0;
  for (const cruda of cuerpo.split(/\r?\n/)) {
    const linea = cruda.trim();
    if (!linea) continue;
    let pinTxt: string | undefined;
    let horaTxt: string | undefined;
    if (/\bPIN=/i.test(linea)) {
      const kv = new Map(linea.split(/\t+/).map(par => {
        const i = par.indexOf('=');
        return [par.slice(0, i).trim().toUpperCase(), par.slice(i + 1).trim()] as const;
      }));
      pinTxt = kv.get('PIN');
      horaTxt = kv.get('TIME') ?? kv.get('DATETIME');
    } else {
      const partes = linea.split('\t');
      pinTxt = partes[0];
      horaTxt = partes[1];
    }
    const pin = normalizarPin(pinTxt);
    const marcadaEn = horaTxt ? horaDelEquipoAInstante(horaTxt, tz) : null;
    if (!pin || !marcadaEn) { descartadas++; continue; }
    marcaciones.push({ pin, marcadaEn });
  }
  return { marcaciones, descartadas };
}

/** Cuántas líneas trae un POST (para contestar `OK: N` a lo que no se procesa). */
export function contarLineas(cuerpo: string): number {
  return cuerpo.split(/\r?\n/).filter(l => l.trim()).length;
}

/** Horas de diferencia con UTC de la zona del estudio ahora mismo (Argentina: -3). */
export function desfaseHoras(ahora: Date = new Date(), tz: string = TZ_ESTUDIO): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(ahora).map(x => [x.type, x.value]));
  const local = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute));
  return Math.round((local - Math.floor(ahora.getTime() / 60_000) * 60_000) / 3_600_000);
}

/**
 * La configuración que se le contesta al equipo. Solo pide marcaciones
 * (`AttLog`): ni huellas ni fotos ni datos de usuarios, que no salen del lector.
 */
export function opcionesParaEquipo(sn: string, ahora: Date = new Date(), tz: string = TZ_ESTUDIO): string {
  return [
    `GET OPTION FROM: ${sn}`,
    'ATTLOGStamp=None',
    'OPERLOGStamp=9999',
    'ATTPHOTOStamp=9999',
    'ErrorDelay=30',
    'Delay=10',
    'TransTimes=00:00;14:05',
    'TransInterval=1',
    'TransFlag=TransData AttLog',
    `TimeZone=${desfaseHoras(ahora, tz)}`,
    'Realtime=1',
    'Encrypt=None',
    '',
  ].join('\n');
}

/** Qué endpoint del protocolo es la ruta: `/iclock/cdata.aspx` y `/iclock/cdata` son lo mismo. */
export type PuntoAdms = 'cdata' | 'getrequest' | 'devicecmd' | 'ping' | 'registry' | 'push' | 'otro';
export function puntoDeRuta(segmentos: string[]): PuntoAdms {
  const ultimo = (segmentos.at(-1) ?? '').toLowerCase().replace(/\.aspx$/, '');
  if (ultimo === 'cdata' || ultimo === 'getrequest' || ultimo === 'devicecmd' || ultimo === 'ping'
    || ultimo === 'registry' || ultimo === 'push') return ultimo;
  return 'otro';
}

/** Antigüedad máxima de una marcación para procesarla: lo de antes no marca asistencia. */
export const HORAS_MAXIMAS_ATRASO = 48;
/** Un reloj adelantado más que esto se corrige con la hora de llegada. */
export const MINUTOS_RELOJ_ADELANTADO = 15;

/**
 * Qué hacer con una marcación según su hora: procesarla con su hora, con la de
 * llegada (reloj del equipo adelantado) o no procesarla (vieja: el lector manda
 * todo lo que tiene guardado la primera vez que se conecta).
 */
export function horaParaProcesar(
  marcadaEn: string, ahora: Date, equipoDesde: string | null,
): { procesar: false; motivo: 'ANTIGUA' } | { procesar: true; instante: string; corregida: boolean } {
  const t = Date.parse(marcadaEn);
  const ahoraMs = ahora.getTime();
  if (t > ahoraMs + MINUTOS_RELOJ_ADELANTADO * 60_000) return { procesar: true, instante: ahora.toISOString(), corregida: true };
  if (ahoraMs - t > HORAS_MAXIMAS_ATRASO * 3_600_000) return { procesar: false, motivo: 'ANTIGUA' };
  // Lo que marcó el lector antes de darlo de alta en Centra no es de esta historia.
  if (equipoDesde && t < Date.parse(equipoDesde) - 10 * 60_000) return { procesar: false, motivo: 'ANTIGUA' };
  return { procesar: true, instante: marcadaEn, corregida: false };
}
