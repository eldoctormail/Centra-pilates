// ─────────────────────────────────────────────────────────────────────────────
// El WhatsApp de la ficha de «Quién me debe»: el mensaje ya escrito, con lo que
// debe y por qué, para que recepción solo tenga que enviarlo.
//
// El enlace a «Pagos» de la app (`enlaceApp`) va SOLO si el estudio cobra online
// (lo decide el servidor: `/api/cobros/pago-en-la-app`). Sin eso, la app no la deja
// pagar y prometerlo sería mentir: se la manda a recepción, como antes. Con él,
// recepción sigue como alternativa (una cuota en pausa o una penalización sin
// aprobar no se pagan desde la app). Los conceptos van enteros (no se parten por
// « — »: «Mensual ilimitado — octubre» ya se entiende).
//
// Puro: se prueba con `node --test`.
// ─────────────────────────────────────────────────────────────────────────────

import { formatEuro } from '../utils.ts';
import { rutaApp, urlAbsoluta } from '../enlaces-estudio.ts';

/** «Pagos» de la app de la alumna, en absoluto: lo que se pega en el WhatsApp. */
export function enlacePagosEnLaApp(base: string, slug: string): string {
  return urlAbsoluta(base, `${rutaApp(slug)}/pagos`);
}

export function mensajeDeudaWhatsApp(p: {
  nombre: string;
  estudio: string;
  recibos: readonly { concepto: string; importe: number }[];
  /** «Pagos» de su app, solo si el estudio cobra online. */
  enlaceApp?: string | null;
}): string {
  const pila = p.nombre.trim().split(/\s+/)[0] || p.nombre.trim();
  const total = p.recibos.reduce((t, r) => t + r.importe, 0);
  const que = p.recibos.length === 1
    ? p.recibos[0].concepto
    : p.recibos.length === 2
      ? `${p.recibos[0].concepto} y ${p.recibos[1].concepto}`
      : `${p.recibos.length} recibos`;
  const saludo = pila ? `Hola ${pila}` : 'Hola';
  const inicio = `${saludo}, te escribo de ${p.estudio}: tenés pendiente ${formatEuro(total)} (${que}).`;
  if (p.enlaceApp) return `${inicio} Lo podés pagar desde la app, en Pagos: ${p.enlaceApp} . Si preferís, también en recepción.`;
  return `${inicio} ¿Te viene bien pasarte por recepción para pagarlo?`;
}
