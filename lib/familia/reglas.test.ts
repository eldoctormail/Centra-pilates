import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_A_CARGO, esRelacion, personaParaActuar, rechazoAlVincular, type VinculoFamilia } from './reglas.ts';

const v = (titularId: string, aCargoId: string): VinculoFamilia => ({ titularId, aCargoId });

test('se puede poner a la hija a cargo de la mamá', () => {
  assert.equal(rechazoAlVincular([], 'mama', 'hija'), null);
  assert.equal(rechazoAlVincular([v('mama', 'hijo')], 'mama', 'hija'), null);
});

test('no se vincula a una persona consigo misma', () => {
  assert.equal(rechazoAlVincular([], 'mama', 'mama'), 'misma-persona');
});

test('una persona a cargo tiene una sola titular', () => {
  assert.equal(rechazoAlVincular([v('papa', 'hija')], 'mama', 'hija'), 'ya-a-cargo');
});

test('sin cadenas: la titular no puede estar a cargo de nadie', () => {
  assert.equal(rechazoAlVincular([v('abuela', 'mama')], 'mama', 'hija'), 'titular-a-cargo');
});

test('sin cadenas: quien tiene gente a cargo no queda a cargo de otra', () => {
  assert.equal(rechazoAlVincular([v('mama', 'hija')], 'abuela', 'mama'), 'a-cargo-con-gente');
});

test('tope de personas a cargo', () => {
  const muchos = Array.from({ length: MAX_A_CARGO }, (_, i) => v('mama', `h${i}`));
  assert.equal(rechazoAlVincular(muchos, 'mama', 'otra'), 'tope');
  assert.equal(rechazoAlVincular(muchos.slice(1), 'mama', 'otra'), null);
});

test('sin pedido, o pidiendo por sí misma, actúa por ella', () => {
  assert.equal(personaParaActuar([], 'mama', undefined), 'mama');
  assert.equal(personaParaActuar([], 'mama', null), 'mama');
  assert.equal(personaParaActuar([], 'mama', ''), 'mama');
  assert.equal(personaParaActuar([], 'mama', 'mama'), 'mama');
});

test('por una persona a cargo suya, sí', () => {
  assert.equal(personaParaActuar([v('mama', 'hija')], 'mama', 'hija'), 'hija');
  assert.equal(personaParaActuar([v('mama', 'hija')], 'mama', ' hija '), 'hija');
});

test('por cualquier otra, no: ni ajena ni la titular de ella', () => {
  assert.equal(personaParaActuar([v('mama', 'hija')], 'mama', 'vecina'), null);
  assert.equal(personaParaActuar([v('otra', 'vecina')], 'mama', 'vecina'), null);
  // La hija no actúa por la mamá.
  assert.equal(personaParaActuar([v('mama', 'hija')], 'hija', 'mama'), null);
});

test('relaciones válidas', () => {
  assert.equal(esRelacion('Hija'), true);
  assert.equal(esRelacion('Jefa'), false);
  assert.equal(esRelacion(3), false);
});
