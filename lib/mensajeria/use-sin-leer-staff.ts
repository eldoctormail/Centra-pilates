'use client';

// Contador de conversaciones sin leer para el badge del menú lateral —
// existía ya el cálculo (`sinLeerTotal` dentro de ConversacionesTab), pero
// vivía solo dentro de la propia pestaña de Mensajería: la propietaria no
// tenía forma de saber que tenía algo pendiente sin entrar antes a mirar.
// Mismo patrón de polling que components/notifications/notification-bell.tsx
// (fetch al montar + cada 120s, pausado con la pestaña oculta) — sin Realtime
// propio aquí porque el Sidebar vive en TODAS las páginas del panel, no solo
// en Mensajería, y no vale la pena mantener un canal por conversación abierto
// en todo momento solo para un contador.

import { useCallback, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { authHeader } from '@/lib/api-client';
import { tieneSinLeer, type ConversacionConResumen } from '@/lib/mensajeria/presentacion';
import { useAuth } from '@/lib/auth-context';
import { EVENTO_SIN_LEER } from '@/lib/mensajeria/sin-leer-eventos';

// 30 s y no 120 (7-dic-2026, Centra autoalojado): el dueño pidió ver el globito
// sin recargar cuando le escribe una alumna. Aquí no hay plan Nano que cuidar
// (el servidor es propio) y, además, lo inmediato llega por la campana: cuando
// Realtime trae un mensaje nuevo, ella pide el recuento (`EVENTO_SIN_LEER`) y
// el globito se enciende al momento. El tic es la red por si Realtime no llega.
const SONDEO_MS = 30_000;

export function useMensajesSinLeerStaff(activo: boolean): number {
  const { user } = useAuth();
  const authUserId = user?.id ?? null;
  const [total, setTotal] = useState(0);
  // Al cambiar de pantalla también se recuenta: es justo cuando se mira el menú.
  const pathname = usePathname();

  const cargar = useCallback(async () => {
    if (!authUserId) { setTotal(0); return; }
    try {
      const res = await fetch('/api/mensajeria/conversaciones', { headers: await authHeader() });
      if (!res.ok) return;
      const { conversaciones } = await res.json() as { conversaciones: ConversacionConResumen[] };
      setTotal(conversaciones.filter(c => tieneSinLeer(c, authUserId, 'equipo')).length);
    } catch {
      // Silencioso: un badge que no se actualiza esta vez no es un error que
      // deba interrumpir a nadie — se corrige solo en el próximo tick.
    }
  }, [authUserId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- apaga el badge al desmontar/ocultar, no es un valor derivado.
    if (!activo) { setTotal(0); return; }
    // Al volver a la pestaña se recarga al instante, así que el badge no se
    // queda viejo; y cuando otra pieza avisa (`pedirRecuentoSinLeer`), también.
    const t = setInterval(() => { if (!document.hidden) void cargar(); }, SONDEO_MS);
    const alVolver = () => { if (!document.hidden) void cargar(); };
    const alAviso = () => { void cargar(); };
    document.addEventListener('visibilitychange', alVolver);
    window.addEventListener(EVENTO_SIN_LEER, alAviso);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', alVolver);
      window.removeEventListener(EVENTO_SIN_LEER, alAviso);
    };
  }, [activo, cargar]);

  // La primera carga y cada cambio de pantalla.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- el setState va tras el await del fetch.
    if (activo) void cargar();
  }, [activo, cargar, pathname]);

  return total;
}
