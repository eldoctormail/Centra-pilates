import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enlacePack, packEnlazado, sePuedeCompartir, PARAM_PACK } from './enlace-pack.ts';

test('el link apunta a la página pública del estudio con el pack', () => {
  assert.equal(enlacePack('https://centra.app/', 'estudio-luz', 'pl-1'), 'https://centra.app/reservar/estudio-luz?pack=pl-1');
  assert.equal(PARAM_PACK, 'pack');
});

test('el slug y el id van escapados', () => {
  assert.equal(enlacePack('http://1.2.3.4:3000', 'a b', 'x&y'), 'http://1.2.3.4:3000/reservar/a%20b?pack=x%26y');
});

test('solo se comparte lo que la página vende', () => {
  assert.equal(sePuedeCompartir({ activo: true, precio: 1000 }), true);
  assert.equal(sePuedeCompartir({ activo: false, precio: 1000 }), false);
  assert.equal(sePuedeCompartir({ activo: true, precio: 0 }), false);
  assert.equal(sePuedeCompartir({ activo: true, precio: 1000, esPrueba: true }), false);
});

test('el pack del link se busca entre los que están a la venta', () => {
  const planes = [{ id: 'a' }, { id: 'b' }];
  assert.deepEqual(packEnlazado(planes, 'b'), { id: 'b' });
  assert.deepEqual(packEnlazado(planes, ' b '), { id: 'b' });
  assert.equal(packEnlazado(planes, 'otro'), null);
  assert.equal(packEnlazado(planes, ''), null);
  assert.equal(packEnlazado(planes, null), null);
});
