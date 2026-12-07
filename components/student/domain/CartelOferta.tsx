'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { useAsync } from '@/lib/student/useAsync';
import { getProductosTienda } from '@/lib/student/datos';
import { ofertaDeTienda, precioDeTienda, productosEnOferta } from '@/lib/student/tienda';
import { Icono } from '@/components/student/ui/Icono';

// El cartel de una oferta relámpago en Inicio (7-dic-2026): «Pack 8 clases a
// $32.000 (antes $40.000), hasta el 12 de diciembre». Sale del mismo catálogo que
// la tienda (sin petición nueva) y el servidor solo manda la oferta en marcha hoy:
// al terminar, el cartel desaparece solo en la siguiente carga.
//
// Sin oferta NO se pinta nada, como el mensaje destacado: una franja vacía no suma.
// Con varias, la que más rebaja va primero y el resto se resume («y 2 más»).

export function CartelOferta({ slug, hrefTienda }: { slug: string; hrefTienda: string }) {
  const cargar = useCallback(() => getProductosTienda(slug), [slug]);
  const { data, estado } = useAsync(cargar);
  if (estado !== 'ready' || !data) return null;
  const enOferta = productosEnOferta(data)
    .map((p) => ({ p, o: ofertaDeTienda(p)! }))
    .sort((a, b) => (b.o.rebaja ?? 0) - (a.o.rebaja ?? 0));
  if (enOferta.length === 0) return null;
  const { p, o } = enOferta[0];
  const mas = enOferta.length - 1;
  return (
    <div className="px a-up" style={{ marginTop: 14 }}>
      <Link
        href={hrefTienda}
        data-testid="cartel-oferta"
        style={{
          display: 'flex', gap: 10, alignItems: 'flex-start', textDecoration: 'none',
          padding: '12px 14px', borderRadius: 'var(--radius-card)',
          background: 'var(--card)', border: '1px solid var(--border)', borderLeft: '3px solid var(--brand)',
          boxShadow: 'var(--shadow-card)', color: 'var(--foreground)', fontSize: 'var(--t-small)', lineHeight: 1.45,
        }}
      >
        <span aria-hidden style={{ display: 'flex', flexShrink: 0, marginTop: 1, color: 'var(--brand)' }}>
          <Icono nombre="bolsa" tamano={18} />
        </span>
        <span style={{ minWidth: 0 }}>
          <strong style={{ display: 'block', fontWeight: 700 }}>
            {o.rebaja !== null ? `Oferta −${o.rebaja} %: ` : 'Oferta: '}{p.nombre}
          </strong>
          <span>
            {precioDeTienda(p)} <s style={{ color: 'var(--muted-foreground)' }}>{o.antes}</s> · {o.hasta.replace('Oferta hasta', 'hasta')}
            {mas > 0 ? ` · y ${mas} ${mas === 1 ? 'oferta más' : 'ofertas más'}` : ''}
          </span>
        </span>
      </Link>
    </div>
  );
}
