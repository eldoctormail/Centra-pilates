import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esCuotasMaxValida, metodosDePago, normalizarCuotasMax, textoCuotas } from './cuotas.ts';

test('sin máximo: solo excluye los cupones de efectivo, como antes', () => {
  assert.deepEqual(metodosDePago(null), { excluded_payment_types: [{ id: 'ticket' }] });
  assert.deepEqual(metodosDePago(undefined), { excluded_payment_types: [{ id: 'ticket' }] });
});

test('con máximo: lo manda como installments', () => {
  assert.deepEqual(metodosDePago(6), { excluded_payment_types: [{ id: 'ticket' }], installments: 6 });
  assert.deepEqual(metodosDePago(1), { excluded_payment_types: [{ id: 'ticket' }], installments: 1 });
});

test('un valor raro de la base no llega a Mercado Pago', () => {
  assert.equal(normalizarCuotasMax(5), null);
  assert.equal(normalizarCuotasMax(0), null);
  assert.equal(normalizarCuotasMax('12'), 12);
  assert.equal(normalizarCuotasMax(''), null);
  assert.deepEqual(metodosDePago(24), { excluded_payment_types: [{ id: 'ticket' }] });
});

test('validación al guardar', () => {
  assert.equal(esCuotasMaxValida(null), true);
  assert.equal(esCuotasMaxValida(3), true);
  assert.equal(esCuotasMaxValida(4), false);
  assert.equal(esCuotasMaxValida(undefined), false);
});

test('textos en voseo y sin jerga', () => {
  assert.equal(textoCuotas(null), 'Las que ofrezca Mercado Pago');
  assert.equal(textoCuotas(1), 'Un solo pago');
  assert.equal(textoCuotas(12), 'Hasta 12 cuotas');
});
