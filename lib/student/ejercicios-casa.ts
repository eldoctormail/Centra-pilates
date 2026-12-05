'use client';

import { portalAuthHeader } from '@/lib/student/api-publica';
import type { EjercicioParaCasa } from '@/lib/datos-salud/ejercicios-casa';

// Sus ejercicios para casa (`POST /api/public/ejercicios-casa`). Lanza si no se
// pudo leer: la pantalla dice que no cargó, no «no tenés ejercicios».
export type EjerciciosVista =
  | { consentimiento: 'SIN_CONSENTIMIENTO' }
  | { consentimiento: 'VIGENTE'; ejercicios: EjercicioParaCasa[] };

export async function getEjerciciosCasa(studioId: string): Promise<EjerciciosVista> {
  const auth = await portalAuthHeader();
  if (!auth.Authorization) throw new Error('Sin sesión');
  const res = await fetch('/api/public/ejercicios-casa', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...auth },
    body: JSON.stringify({ studioId }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const d = (await res.json().catch(() => null)) as EjerciciosVista | null;
  if (d?.consentimiento === 'SIN_CONSENTIMIENTO') return d;
  if (d?.consentimiento === 'VIGENTE' && Array.isArray(d.ejercicios)) return d;
  throw new Error('Respuesta inesperada');
}
