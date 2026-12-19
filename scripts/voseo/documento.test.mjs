import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aDocumentoArgentino as d } from './documento.mjs';

test('el del estudio es el CUIT', () => {
  assert.equal(d('Falta el NIF del estudio: sin él tus cobros no sacan factura'), 'Falta el CUIT del estudio: sin él tus cobros no sacan factura');
  assert.equal(d('Razón social y NIF, más tarde'), 'Razón social y CUIT, más tarde');
  assert.equal(d('NIF / CIF'), 'CUIT');
});

test('el del cliente es su DNI o CUIT', () => {
  assert.equal(d('NIF'), 'DNI/CUIT');
  assert.equal(d('NIF (opcional)'), 'DNI/CUIT (opcional)');
  assert.equal(d('NIF / DNI'), 'DNI/CUIT');
  assert.equal(d('Buscar por número, receptor o NIF...'), 'Buscar por número, receptor o DNI/CUIT...');
  assert.equal(d('Falta el NIF.', 'app/api/socios/[id]/nif/route.ts'), 'Falta el DNI/CUIT.');
});

test('sin NIF no cambia nada', () => {
  assert.equal(d('NIFTY nada'), 'NIFTY nada');
});

test('en Configuración y la ayuda, el rótulo corto es el del estudio', () => {
  assert.equal(d('NIF', 'components/configuracion/tab-datos-fiscales.tsx'), 'CUIT');
  assert.equal(d('NIF: 12345678Z (de la ficha)'), 'DNI/CUIT: 12345678Z (de la ficha)');
});
