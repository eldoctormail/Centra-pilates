/**
 * Apto físico (5-dic-2026): hasta qué día vale el certificado médico de la
 * alumna (`socios.apto_fisico_vence`). En Argentina los estudios lo piden para
 * entrenar; Centra solo guarda la fecha y avisa: nunca bloquea una reserva
 * (eso lo decide el estudio en el mostrador).
 *
 * Avisos: `DIAS_AVISO` días antes y el mismo día del vencimiento, a la alumna y
 * al mostrador (`apto_fisico.vence`, cron diario `apto-fisico`).
 *
 * Módulo puro: los días son 'YYYY-MM-DD' en la zona del estudio
 * (`hoyEnEstudio()`), nunca de UTC.
 */

export const DIAS_AVISO = 15;

export type EstadoApto =
  | { estado: 'sin-dato' }
  | { estado: 'vigente'; dias: number }
  | { estado: 'por-vencer'; dias: number }
  | { estado: 'vence-hoy'; dias: 0 }
  | { estado: 'vencido'; dias: number };

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Días de `desde` a `hasta` (los dos 'YYYY-MM-DD'); negativo si `hasta` ya pasó. */
export function diasEntre(desde: string, hasta: string): number {
  const a = Date.UTC(+desde.slice(0, 4), +desde.slice(5, 7) - 1, +desde.slice(8, 10));
  const b = Date.UTC(+hasta.slice(0, 4), +hasta.slice(5, 7) - 1, +hasta.slice(8, 10));
  return Math.round((b - a) / 86_400_000);
}

export function estadoApto(vence: string | null | undefined, hoy: string): EstadoApto {
  if (!vence || !FECHA.test(vence)) return { estado: 'sin-dato' };
  const dias = diasEntre(hoy, vence);
  if (dias < 0) return { estado: 'vencido', dias: -dias };
  if (dias === 0) return { estado: 'vence-hoy', dias: 0 };
  if (dias <= DIAS_AVISO) return { estado: 'por-vencer', dias };
  return { estado: 'vigente', dias };
}

/** Fecha legible corta («12/03/2027»). */
export function fechaApto(vence: string): string {
  return `${vence.slice(8, 10)}/${vence.slice(5, 7)}/${vence.slice(0, 4)}`;
}

/**
 * Lo que va detrás de «El apto físico de X …» / «Tu apto físico …» en el aviso.
 * Solo para los dos momentos en que se avisa.
 */
export function cuandoVence(momento: 'antes' | 'hoy', vence: string): string {
  return momento === 'hoy' ? 'vence hoy' : `vence el ${fechaApto(vence)}`;
}

/** Texto de la pastilla de la ficha; `null` si no hay nada que avisar. */
export function textoPastillaApto(e: EstadoApto): string | null {
  switch (e.estado) {
    case 'vencido': return 'Apto físico vencido';
    case 'vence-hoy': return 'Apto físico: vence hoy';
    case 'por-vencer': return e.dias === 1 ? 'Apto físico: vence mañana' : `Apto físico: vence en ${e.dias} días`;
    default: return null;
  }
}

/**
 * Los días en que el cron avisa, para `hoy`: el aviso previo mira las que
 * vencen dentro de `DIAS_AVISO` días y el del día, las que vencen hoy.
 */
export function diasDeAviso(hoy: string, masDias: (iso: string, n: number) => string): { antes: string; hoy: string } {
  return { antes: masDias(hoy, DIAS_AVISO), hoy };
}
