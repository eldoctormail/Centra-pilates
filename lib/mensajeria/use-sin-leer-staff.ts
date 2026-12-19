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
import { fetchNotificaciones } from '@/lib/notifications/client';
import { avisosComunidadSinLeer } from '@/lib/mensajeria/sin-leer-comunidad';

// 30 s y no 120 (7-dic-2026, Centra autoalojado): el dueño pidió ver el globito
// sin recargar cuando le escribe una alumna. Aquí no hay plan Nano que cuidar
// (el servidor es propio) y, además, lo inmediato llega por la campana: cuando
// Realtime trae un mensaje nuevo, ella pide el recuento (`EVENTO_SIN_LEER`) y
// el globito se enciende al momento. El tic es la red por si Realtime no llega.
const SONDEO_MS = 30_000;

/** Lo pendiente de Mensajería, separado por de dónde vino. */
export interface SinLeerMensajeria {
  /** Conversaciones con algo sin leer. */
  conversaciones: number;
  /** Avisos de Comunidad (comentarios de clientes) sin leer. */
  comunidad: number;
}

const NADA: SinLeerMensajeria = { conversaciones: 0, comunidad: 0 };

/**
 * El globito de Mensajería: conversaciones sin leer + comentarios de Comunidad
 * sin ver (19-dic-2026: el dueño pidió que un comentario en el tablón también
 * encienda el globito, no solo la campana).
 */
export function useMensajesSinLeerStaff(activo: boolean): number {
  const { conversaciones, comunidad } = useSinLeerMensajeriaStaff(activo);
  return conversaciones + comunidad;
}

/** Lo mismo, separado: la página de Mensajería pone un punto en la pestaña de donde vino. */
export function useSinLeerMensajeriaStaff(activo: boolean): SinLeerMensajeria {
  const { user } = useAuth();
  const authUserId = user?.id ?? null;
  const [estado, setEstado] = useState<SinLeerMensajeria>(NADA);
  // Al cambiar de pantalla también se recuenta: es justo cuando se mira el menú.
  const pathname = usePathname();

  const cargar = useCallback(async () => {
    if (!authUserId) { setEstado(NADA); return; }
    const [conversaciones, comunidad] = await Promise.all([
      (async () => {
        try {
          const res = await fetch('/api/mensajeria/conversaciones', { headers: await authHeader() });
          if (!res.ok) return null;
          const { conversaciones } = await res.json() as { conversaciones: ConversacionConResumen[] };
          return conversaciones.filter(c => tieneSinLeer(c, authUserId, 'equipo')).length;
        } catch {
          // Silencioso: un badge que no se actualiza esta vez no es un error que
          // deba interrumpir a nadie — se corrige solo en el próximo tick.
          return null;
        }
      })(),
      // Los avisos del ámbito staff: el mismo listado que la campana.
      fetchNotificaciones(authHeader, { ambito: 'staff' }).then(({ items }) => avisosComunidadSinLeer(items).length),
    ]);
    // Si una de las dos lecturas falló, se conserva lo que había de esa parte.
    setEstado(prev => ({ conversaciones: conversaciones ?? prev.conversaciones, comunidad }));
  }, [authUserId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- apaga el badge al desmontar/ocultar, no es un valor derivado.
    if (!activo) { setEstado(NADA); return; }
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

  return estado;
}
