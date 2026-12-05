import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIAS_AVISO, cuandoVence, diasDeAviso, diasEntre, estadoApto, textoPastillaApto } from './reglas.ts';
import { masDias } from '../utils.ts';

test('diasEntre cuenta días de calendario, también al cruzar de mes y de año', () => {
  assert.equal(diasEntre('2026-12-30', '2027-01-02'), 3);
  assert.equal(diasEntre('2027-03-01', '2027-02-27'), -2);
});

test('estadoApto: sin fecha, vigente, por vencer, hoy y vencido', () => {
  assert.deepEqual(estadoApto(null, '2026-12-05'), { estado: 'sin-dato' });
  assert.deepEqual(estadoApto('basura', '2026-12-05'), { estado: 'sin-dato' });
  assert.equal(estadoApto('2027-06-01', '2026-12-05').estado, 'vigente');
  assert.deepEqual(estadoApto('2026-12-20', '2026-12-05'), { estado: 'por-vencer', dias: DIAS_AVISO });
  assert.deepEqual(estadoApto('2026-12-05', '2026-12-05'), { estado: 'vence-hoy', dias: 0 });
  assert.deepEqual(estadoApto('2026-12-01', '2026-12-05'), { estado: 'vencido', dias: 4 });
});

test('la pastilla solo aparece cuando hay algo que avisar', () => {
  assert.equal(textoPastillaApto(estadoApto('2027-06-01', '2026-12-05')), null);
  assert.equal(textoPastillaApto(estadoApto(null, '2026-12-05')), null);
  assert.equal(textoPastillaApto(estadoApto('2026-12-06', '2026-12-05')), 'Apto físico: vence mañana');
  assert.equal(textoPastillaApto(estadoApto('2026-12-10', '2026-12-05')), 'Apto físico: vence en 5 días');
  assert.equal(textoPastillaApto(estadoApto('2026-12-01', '2026-12-05')), 'Apto físico vencido');
});

test('el aviso dice la fecha antes y «hoy» el día', () => {
  assert.equal(cuandoVence('antes', '2026-12-20'), 'vence el 20/12/2026');
  assert.equal(cuandoVence('hoy', '2026-12-05'), 'vence hoy');
});

test('el cron mira DIAS_AVISO días adelante y hoy', () => {
  assert.deepEqual(diasDeAviso('2026-12-25', masDias), { antes: '2027-01-09', hoy: '2026-12-25' });
});
