import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aVocabularioGeneral as v } from './vocabulario.mjs';

test('cambia el nombre con su concordancia', () => {
  assert.equal(v('La alumna nueva'), 'El cliente nuevo');
  assert.equal(v('a la socia le llega el aviso'), 'al cliente le llega el aviso');
  assert.equal(v('el horario de la instructora'), 'el horario del instructor');
  assert.equal(v('Tus alumnas activas'), 'Tus clientes activos');
  assert.equal(v('cada nueva alumna'), 'cada nuevo cliente');
  assert.equal(v('Una propietaria registrada'), 'Un propietario registrado');
});

test('no toca rutas, claves, variables de plantilla ni constantes', () => {
  for (const t of ['/recursos/cuanto-cobra-una-instructora-de-pilates', 'network:alumna:resenas:POST', 'Hola {socia}', '?pestana=clientas', 'Socia.Suprimida@example.com', 'SOCIA', 'la entrada']) {
    assert.equal(v(t), t);
  }
});

test('no toca valores de atributos en selectores', () => {
  assert.equal(v('[data-icono="instructoras"]'), '[data-icono="instructoras"]');
});
