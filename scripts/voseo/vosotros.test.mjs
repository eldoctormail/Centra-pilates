import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aVoseo } from './convertir.mjs';
import { RESTO_VOSOTROS, vosotrosAUstedes } from './vosotros.mjs';

test('Ajustes › Cobros: «Vos y recepción veis» → «ven»', () => {
  assert.equal(aVoseo('Vos y recepción veis «Devolver» en sus pagos.'), 'Vos y recepción ven «Devolver» en los pagos de cada cliente.');
  assert.equal(aVoseo('Tú y recepción veréis «Devolver» en los pagos.'), 'Vos y recepción van a ver «Devolver» en los pagos.');
});

test('verbos sueltos pasan a «ustedes», con mayúscula si la tenían', () => {
  assert.equal(vosotrosAUstedes('Anotado: lo habláis'), 'Anotado: lo hablan');
  assert.equal(vosotrosAUstedes('¿Tenéis clases para principiantes?'), '¿Tienen clases para principiantes?');
  assert.equal(vosotrosAUstedes('Sí, podéis guardarlo'), 'Sí, pueden guardarlo');
});

test('frases que piden más que el verbo', () => {
  assert.equal(vosotrosAUstedes('ninguna de las dos podréis escribir'), 'ninguna de las dos va a poder escribir');
  assert.equal(vosotrosAUstedes('Ya no podréis escribiros en esta conversación.'), 'Ya no van a poder escribirse en esta conversación.');
  assert.equal(vosotrosAUstedes('¿Os lleváis una comisión?'), '¿Se quedan con una comisión?');
  assert.equal(vosotrosAUstedes('lo que ya\n          hayáis marcado'), 'lo que ya hayas marcado');
  assert.equal(vosotrosAUstedes('La ves vos y la dirección del estudio'), 'La ven vos y la dirección del estudio');
});

test('no toca lo que no es «vosotros»', () => {
  for (const t of ['los aros y las pelotas', 'país', 'Elegís vos', 'Lo ves vos', 'macOS e iOS']) assert.equal(vosotrosAUstedes(t), t);
});

test('se puede apagar (correos de ejemplo de /interno)', () => {
  assert.equal(aVoseo('que usáis Bsport. Os escribo', { vosotros: false }).includes('Os escribo'), true);
});

test('RESTO_VOSOTROS encuentra lo que no tiene regla', () => {
  assert.ok(RESTO_VOSOTROS.test('que gestionáis las reservas'));
  assert.ok(RESTO_VOSOTROS.test('os escribo'));
  assert.ok(!RESTO_VOSOTROS.test('los aros, país, elegís'));
});

test('«Vais/Veis/Sois» con mayúscula al empezar la frase también se pasan', () => {
  assert.equal(vosotrosAUstedes('Vais juntas · Ver mi reserva'), 'Van juntas · Ver mi reserva');
  assert.equal(vosotrosAUstedes('Sois tres'), 'Son tres');
});
