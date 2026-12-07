import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  admiteOferta, paraCatalogoPublico, errorDeOferta, ofertaVigente, precioVigente, rebajaPorcentaje,
} from './oferta.ts';

const pack = { precio: 40000, tipo: 'BONO' as const, precioOferta: 32000, ofertaHasta: '2026-12-12' };

test('la oferta vale hasta su último día incluido y vuelve sola al precio normal', () => {
  assert.equal(precioVigente(pack, '2026-12-07'), 32000);
  assert.equal(precioVigente(pack, '2026-12-12'), 32000);
  assert.equal(precioVigente(pack, '2026-12-13'), 40000);
});

test('sin precio de oferta, la fecha es solo el recordatorio de siempre', () => {
  assert.equal(precioVigente({ ...pack, precioOferta: null }, '2026-12-07'), 40000);
  assert.equal(ofertaVigente({ ...pack, precioOferta: null }, '2026-12-07'), false);
});

test('una oferta que no rebaja, o en una suelta o la clase de prueba, no cuenta', () => {
  assert.equal(precioVigente({ ...pack, precioOferta: 45000 }, '2026-12-07'), 40000);
  assert.equal(precioVigente({ ...pack, tipo: 'PUNTUAL' as const }, '2026-12-07'), 40000);
  assert.equal(precioVigente({ ...pack, esPrueba: true }, '2026-12-07'), 40000);
  assert.equal(admiteOferta({ tipo: 'MENSUAL' }), true);
});

test('al catálogo de la alumna llega el precio de hoy, y el normal solo con oferta en marcha', () => {
  const enOferta = paraCatalogoPublico(pack, '2026-12-07');
  assert.equal(enOferta.precio, 32000);
  assert.equal(enOferta.precioNormal, 40000);
  const terminada = paraCatalogoPublico(pack, '2026-12-13');
  assert.equal(terminada.precio, 40000);
  assert.equal(terminada.precioNormal, null);
  assert.equal(terminada.precioOferta, null);
});

test('rebaja en porcentaje, hacia abajo', () => {
  assert.equal(rebajaPorcentaje(40000, 32000), 20);
  assert.equal(rebajaPorcentaje(30000, 20000), 33);
  assert.equal(rebajaPorcentaje(40000, 40000), null);
});

test('el formulario rechaza lo mismo que el CHECK de la base', () => {
  const base = { tipo: 'BONO', precio: 40000, precioOferta: 32000, ofertaHasta: '2026-12-12', hoyISO: '2026-12-07' };
  assert.equal(errorDeOferta(base), null);
  assert.match(errorDeOferta({ ...base, precioOferta: 40000 }) ?? '', /menor/);
  assert.match(errorDeOferta({ ...base, ofertaHasta: null }) ?? '', /hasta qué día/);
  // Una oferta ya terminada no bloquea editar la tarifa.
  assert.equal(errorDeOferta({ ...base, ofertaHasta: '2026-12-01' }), null);
  assert.match(errorDeOferta({ ...base, tipo: 'PUNTUAL' }) ?? '', /cuotas y packs/);
});

test('SQL y TS dicen lo mismo: el último día es inclusive y se cuenta en el día del estudio', () => {
  const sql = readFileSync(new URL('../../supabase/migrations/20261207200000_ofertas_relampago.sql', import.meta.url), 'utf8');
  assert.match(sql, /p_oferta_hasta >= public\.hoy_estudio\(\)/);
  assert.match(sql, /tipo in \('BONO', 'MENSUAL'\)/);
  // La Caja cobra el precio vigente.
  assert.match(sql, /SELECT pt\.nombre, public\.precio_vigente_plan\(pt\.precio, pt\.precio_oferta, pt\.oferta_hasta\)/);
});
