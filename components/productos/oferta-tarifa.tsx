'use client';

import { useEffect, useState } from 'react';
import { authHeader } from '@/lib/api-client';
import { ofertaVigente } from '@/lib/planes/oferta';
import { formatFechaLarga, hoyEnEstudio } from '@/lib/utils';
import { formatoMoneda } from '@/lib/moneda';
import type { PlanTarifa } from '@/lib/types';

// La línea de la oferta en la tarjeta de una tarifa (7-dic-2026): en marcha, con
// el precio de oferta, hasta cuándo y cuántas se vendieron; terminada, que ya se
// cobra el precio normal; sin precio de oferta, el recordatorio de siempre.

let cache: Promise<Record<string, number>> | null = null;

/** Ventas con oferta por tarifa (`/api/planes/ofertas`). Una petición por carga de la pantalla. */
export function useVentasOferta(hayOfertas: boolean): Record<string, number> {
  const [vendidas, setVendidas] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!hayOfertas) return;
    let vivo = true;
    cache ??= (async () => {
      const res = await fetch('/api/planes/ofertas', { headers: await authHeader() });
      if (!res.ok) return {};
      const json = await res.json().catch(() => ({})) as { vendidas?: Record<string, number> };
      return json.vendidas ?? {};
    })().catch(() => ({}));
    const pedida = cache;
    void pedida.then((v) => { if (vivo) setVendidas(v); });
    // Al salir de la pantalla se vuelve a pedir la próxima vez (las ventas cambian).
    return () => { vivo = false; if (cache === pedida) cache = null; };
  }, [hayOfertas]);
  return vendidas;
}

export function LineaOferta({ plan, className }: { plan: PlanTarifa; className?: string }) {
  const conPrecio = typeof plan.precioOferta === 'number' && plan.precioOferta > 0;
  // Todas las tarjetas comparten la misma petición (`cache`).
  const vendidas = useVentasOferta(conPrecio)[plan.id] ?? (conPrecio ? 0 : undefined);
  if (!plan.ofertaHasta) return null;
  const hoy = hoyEnEstudio();
  const cuantas = conPrecio && typeof vendidas === 'number'
    ? ` · ${vendidas} ${vendidas === 1 ? 'vendida' : 'vendidas'}`
    : '';
  if (conPrecio && ofertaVigente(plan, hoy)) {
    return (
      <p data-testid="oferta-tarifa" className={className ?? 'text-xs font-semibold mt-0.5'} style={{ color: 'var(--success)' }}>
        Oferta: {formatoMoneda(plan.precioOferta as number, 'auto')} hasta el {formatFechaLarga(plan.ofertaHasta)}{cuantas}
      </p>
    );
  }
  if (conPrecio) {
    return (
      <p data-testid="oferta-tarifa" className={className ?? 'text-xs mt-0.5 text-muted-foreground'}>
        La oferta terminó el {formatFechaLarga(plan.ofertaHasta)}: ya se cobra el precio normal{cuantas}
      </p>
    );
  }
  return (
    <p className={className ?? 'text-xs font-semibold mt-0.5'} style={{ color: 'var(--warning)' }}>
      Oferta hasta {formatFechaLarga(plan.ofertaHasta)}
    </p>
  );
}
