'use client';

// «Mi familia» (cuentas familiares, lib/familia/reglas.ts): el cliente de la app de la alumna.
//
// Leer va por `/api/public/familia`. Reservar, cancelar y comprar van por las rutas de
// SIEMPRE con `paraSocioId`, que vuelven a comprobar en el servidor que esa persona esté
// a cargo de quien firma el JWT. Aquí nada decide nada: solo se pide y se cuenta qué pasó.

import { portalAuthHeader } from '@/lib/student/api-publica';
import type { PersonaACargoPortal } from '@/lib/familia/servidor';

export type { PersonaACargoPortal };

type Resultado = { ok: true } | { ok: false; error: string; sesionCaducada?: boolean };

async function post(url: string, cuerpo: Record<string, unknown>): Promise<{ status: number; datos: Record<string, unknown> | null }> {
  const auth = await portalAuthHeader();
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...auth }, body: JSON.stringify(cuerpo) });
  return { status: res.status, datos: (await res.json().catch(() => null)) as Record<string, unknown> | null };
}

const textoError = (d: Record<string, unknown> | null, porDefecto: string) => (typeof d?.error === 'string' ? d.error : porDefecto);

/** Lanza si falla, como el resto de lecturas de `useAsync`. */
export async function getFamilia(studioId: string): Promise<PersonaACargoPortal[]> {
  const r = await post('/api/public/familia', { studioId });
  if (r.status !== 200) throw new Error(textoError(r.datos, 'No pudimos leer tu familia'));
  return Array.isArray(r.datos?.personas) ? (r.datos.personas as PersonaACargoPortal[]) : [];
}

export async function reservarPara(studioId: string, paraSocioId: string, sesionId: string): Promise<Resultado> {
  try {
    const r = await post('/api/public/reserva', { accion: 'crear', studioId, sesionId, paraSocioId });
    if (r.status === 401) return { ok: false, error: 'Tu sesión venció. Volvé a entrar.', sesionCaducada: true };
    if (r.status !== 200 || (r.datos && 'error' in r.datos)) return { ok: false, error: textoError(r.datos, 'No se pudo reservar.') };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Sin conexión. Probá de nuevo.' };
  }
}

export async function cancelarPara(studioId: string, paraSocioId: string, reservaId: string): Promise<Resultado> {
  try {
    const r = await post('/api/public/reserva', { accion: 'cancelar', studioId, reservaId, paraSocioId });
    if (r.status === 401) return { ok: false, error: 'Tu sesión venció. Volvé a entrar.', sesionCaducada: true };
    if (r.status !== 200 || (r.datos && 'error' in r.datos)) return { ok: false, error: textoError(r.datos, 'No se pudo cancelar.') };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Sin conexión. Probá de nuevo.' };
  }
}

/** Abre el pago de Mercado Pago de un pack PARA esa persona. Devuelve la URL a la que ir. */
export async function comprarPara(
  studioId: string, paraSocioId: string, planId: string, aceptaCondiciones: boolean,
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  try {
    // `aceptaCondiciones` es la casilla que marcó la titular en la pantalla: nunca se manda en true por defecto.
    const r = await post('/api/mercadopago/checkout', { studioId, planId, paraSocioId, origen: 'portal', aceptaCondiciones });
    const url = typeof r.datos?.url === 'string' ? r.datos.url : null;
    if (r.status === 200 && url) return { ok: true, url };
    return { ok: false, error: textoError(r.datos, 'No se pudo iniciar el pago. No se te cobró nada.') };
  } catch {
    return { ok: false, error: 'Sin conexión. No se te cobró nada.' };
  }
}
