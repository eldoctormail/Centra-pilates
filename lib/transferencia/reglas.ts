// ─────────────────────────────────────────────────────────────────────────────
// Pago por transferencia (fork de Argentina, 5-dic-2026): las reglas, puras.
//
// El estudio carga su alias o CBU/CVU; la alumna transfiere desde su banco y AVISA
// («ya transferí», con el comprobante si quiere). El recibo NO queda cobrado con el
// aviso: queda en revisión hasta que el mostrador lo confirma en Cobros (que lo cobra
// por `confirmarCobro`, método TRANSFERENCIA) o lo rechaza con un motivo.
//
// Qué se puede pagar así: lo mismo que la alumna puede pagar ella (`leTocaPagarlaAElla`:
// desde la app o, en un estudio sin pago online, «en el estudio»). Lo que cobra su débito
// automático, una cuota en pausa o una penalización sin decidir, no.
//
// Puro y sin `@/`: lo prueba `node --test`.
// ─────────────────────────────────────────────────────────────────────────────

import { leTocaPagarlaAElla, type CobroDeReciboAlumna } from '../billing/cobro-recibo-alumna.ts';

/** Lo que la alumna ve para transferir. `null` = el estudio no cobra por transferencia. */
export interface DatosTransferencia {
  alias: string | null;
  cbu: string | null;
  titular: string;
  banco: string | null;
}

export interface FilaTransferenciaEstudio {
  transferencia_alias?: string | null;
  transferencia_cbu?: string | null;
  transferencia_titular?: string | null;
  transferencia_banco?: string | null;
}

const limpio = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/** Los datos públicos del estudio: con titular y al menos alias o CBU. Si falta algo, `null` (no se ofrece). */
export function datosTransferenciaDeFila(f: FilaTransferenciaEstudio | null | undefined): DatosTransferencia | null {
  if (!f) return null;
  const alias = limpio(f.transferencia_alias) || null;
  const cbu = limpio(f.transferencia_cbu) || null;
  const titular = limpio(f.transferencia_titular);
  if (!titular || (!alias && !cbu)) return null;
  return { alias, cbu, titular, banco: limpio(f.transferencia_banco) || null };
}

export const ALIAS_REGEX = /^[A-Za-z0-9.-]{6,20}$/;
export const MAX_TITULAR = 80;
export const MAX_BANCO = 60;

/** CBU o CVU: 22 dígitos. Se aceptan espacios y guiones al escribirlo (se quitan). */
export function normalizarCbu(v: string): string {
  return v.replace(/[\s-]/g, '');
}

/** El CBU de a bloques de 4, para leerlo y dictarlo sin errores. */
export function cbuLegible(cbu: string): string {
  return cbu.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export type ValidacionTransferencia =
  | { ok: true; datos: { alias: string | null; cbu: string | null; titular: string | null; banco: string | null } }
  | { ok: false; error: string };

/**
 * Lo que manda Configuración. Todo vacío = dejar de cobrar por transferencia (se borra).
 * Si hay algo: titular obligatorio y al menos alias o CBU, cada uno con su forma.
 */
export function validarDatosTransferencia(body: unknown): ValidacionTransferencia {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const alias = limpio(b.alias);
  const cbu = normalizarCbu(limpio(b.cbu));
  const titular = limpio(b.titular);
  const banco = limpio(b.banco);
  if (!alias && !cbu && !titular && !banco) return { ok: true, datos: { alias: null, cbu: null, titular: null, banco: null } };
  if (!alias && !cbu) return { ok: false, error: 'Poné el alias o el CBU/CVU de la cuenta.' };
  if (alias && !ALIAS_REGEX.test(alias)) {
    return { ok: false, error: 'El alias tiene entre 6 y 20 caracteres: letras, números, puntos o guiones.' };
  }
  if (cbu && !/^\d{22}$/.test(cbu)) return { ok: false, error: 'El CBU o CVU tiene 22 números.' };
  if (!titular) return { ok: false, error: 'Poné a nombre de quién está la cuenta, para que tus alumnas lo comprueben al transferir.' };
  if (titular.length > MAX_TITULAR) return { ok: false, error: `El titular puede tener hasta ${MAX_TITULAR} caracteres.` };
  if (banco.length > MAX_BANCO) return { ok: false, error: `El banco puede tener hasta ${MAX_BANCO} caracteres.` };
  return { ok: true, datos: { alias: alias || null, cbu: cbu || null, titular, banco: banco || null } };
}

/** ¿Puede avisar que pagó ESTE recibo por transferencia? Lo que le toca pagar a ella, y nada más. */
export function sePuedePagarPorTransferencia(cobro: CobroDeReciboAlumna | null | undefined, datos: DatosTransferencia | null): boolean {
  return !!datos && leTocaPagarlaAElla(cobro);
}

// ── El comprobante ───────────────────────────────────────────────────────────

export const MAX_COMPROBANTE_BYTES = 10 * 1024 * 1024;
export const MAX_NOTA = 300;
export const MAX_MOTIVO_RECHAZO = 300;

/** Tipos que acepta el bucket (`comprobantes-transferencia`), con la extensión con la que se guarda. */
export const TIPOS_COMPROBANTE: Readonly<Record<string, string>> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
};

export type ValidacionComprobante = { ok: true; extension: string } | { ok: false; error: string };

export function validarComprobante(f: { type: string; size: number }): ValidacionComprobante {
  const extension = TIPOS_COMPROBANTE[f.type];
  if (!extension) return { ok: false, error: 'El comprobante tiene que ser una foto o un PDF.' };
  if (f.size <= 0) return { ok: false, error: 'El archivo del comprobante está vacío.' };
  if (f.size > MAX_COMPROBANTE_BYTES) return { ok: false, error: 'El comprobante pesa demasiado (máximo 10 MB).' };
  return { ok: true, extension };
}

/** La ruta en el bucket: carpeta por estudio, nombre por aviso (nunca lo que mande el navegador). */
export function rutaComprobante(studioId: string, avisoId: string, extension: string): string {
  return `${studioId}/${avisoId}.${extension}`;
}

/** Id del aviso: uno por recibo y vez. */
export function idAvisoTransferencia(reciboId: string, ahoraMs: number, azar: string): string {
  return `transf-${reciboId}-${ahoraMs.toString(36)}${azar}`.slice(0, 120);
}

/** Una fila de «Transferencias por confirmar» en Cobros (`/api/cobros/transferencias`). */
export interface TransferenciaPorConfirmar {
  id: string;
  reciboId: string;
  socioId: string;
  socia: string;
  concepto: string;
  importe: number;
  nota: string | null;
  creadoEn: string;
  comprobanteUrl: string | null;
  /** El comprobante es un PDF (se abre aparte) o una imagen (se ve en miniatura). */
  comprobantePdf: boolean;
  /** El recibo ya no se debe (cobrado por otro lado, anulado…): solo se puede descartar el aviso. */
  yaNoSeDebe: boolean;
}

// ── Lo que se dice ───────────────────────────────────────────────────────────

export const TEXTO_EN_REVISION = 'Avisaste que lo pagaste por transferencia: tu estudio lo está revisando. No vuelvas a pagarlo.';
export const MENSAJE_YA_AVISADA = 'Ya avisaste que pagaste este recibo por transferencia: tu estudio lo está revisando.';
export const MENSAJE_NO_SE_PUEDE = 'Este recibo no se puede pagar por transferencia desde la app. Consultalo con tu estudio.';
export const MENSAJE_SIN_DATOS = 'Tu estudio no tiene cargados los datos para transferir.';
export const MENSAJE_EN_REVISION_CHECKOUT = 'Avisaste que pagaste este recibo por transferencia y tu estudio lo está revisando. Si la rechaza, vas a poder pagarlo acá.';

/** Lo que se le cuenta a la alumna cuando el estudio rechaza su aviso. */
export function textoRechazo(motivo: string | null | undefined): string {
  const m = limpio(motivo);
  return m
    ? `Tu estudio no encontró la transferencia: «${m}». Podés volver a avisar o pagarlo de otra forma.`
    : 'Tu estudio no encontró la transferencia. Podés volver a avisar o pagarlo de otra forma.';
}
