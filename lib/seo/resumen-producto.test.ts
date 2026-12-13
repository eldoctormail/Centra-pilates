import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resumenProducto } from './resumen-producto.ts';
import { faqPageLd } from './faq-jsonld.ts';
import { PLAN_INFO } from '../billing/entitlements.ts';
import { condicionesFoundingPublicas, GRATIS_MARGEN_DIAS, GRATIS_RESERVAS_MES, precioFoundingPago } from '../landing/founding-gratis.ts';

const RESUMEN_PRODUCTO = resumenProducto();
import { precio as formatoPrecio } from '../billing/intervalo-ui.ts';
import { articuloDe } from '../ayuda/registro.ts';

test('las respuestas y los datos estructurados comparten texto y condiciones reales del producto', () => {
  const faq = faqPageLd(RESUMEN_PRODUCTO);
  assert.deepEqual(faq.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), RESUMEN_PRODUCTO.map((q) => [q.q, q.a]));
  const precio = RESUMEN_PRODUCTO.find((q) => q.id === 'precios-y-condiciones')!;
  assert.ok(precio.a.includes(condicionesFoundingPublicas()));
  for (const cifra of [GRATIS_RESERVAS_MES, GRATIS_MARGEN_DIAS]) {
    assert.ok(precio.a.includes(String(cifra)));
  }
  // Los importes van formateados con la moneda del estudio (en pesos llevan
  // separador de miles: «45.000»), así que se buscan como los escribe precio().
  for (const importe of [precioFoundingPago(), PLAN_INFO.ESTUDIO.precioMes, PLAN_INFO.CADENA.precioMes]) {
    assert.ok(precio.a.includes(formatoPrecio(importe)), formatoPrecio(importe));
  }
});

test('cada respuesta tiene un ancla única y fuentes públicas existentes, excluyendo Network', () => {
  assert.equal(new Set(RESUMEN_PRODUCTO.map((q) => q.id)).size, RESUMEN_PRODUCTO.length);
  for (const item of RESUMEN_PRODUCTO) {
    assert.ok(item.fuentes.length);
    for (const fuente of item.fuentes) {
      assert.ok(!fuente.href.startsWith('/network'));
      if (fuente.href.startsWith('/ayuda/')) {
        const [, , categoria, slug] = fuente.href.split('/');
        assert.equal(articuloDe(categoria, slug)?.estado, 'publicado');
      } else {
        assert.ok(existsSync(`app${fuente.href}/page.tsx`), fuente.href);
      }
    }
  }
});
