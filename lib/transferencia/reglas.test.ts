import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cbuLegible, datosTransferenciaDeFila, idAvisoTransferencia, rutaComprobante, sePuedePagarPorTransferencia,
  textoRechazo, validarComprobante, validarDatosTransferencia,
} from './reglas.ts';

const CBU = '0110599520000001234567';

test('los datos del estudio solo se ofrecen con titular y alias o CBU', () => {
  assert.equal(datosTransferenciaDeFila(null), null);
  assert.equal(datosTransferenciaDeFila({ transferencia_alias: 'estudio.pilates', transferencia_titular: '' }), null);
  assert.equal(datosTransferenciaDeFila({ transferencia_titular: 'Estudio SRL' }), null);
  assert.deepEqual(
    datosTransferenciaDeFila({ transferencia_alias: ' estudio.pilates ', transferencia_titular: 'Estudio SRL', transferencia_banco: '' }),
    { alias: 'estudio.pilates', cbu: null, titular: 'Estudio SRL', banco: null },
  );
});

test('validar: todo vacío apaga, y si hay algo exige titular y alias o CBU bien formados', () => {
  assert.deepEqual(validarDatosTransferencia({}), { ok: true, datos: { alias: null, cbu: null, titular: null, banco: null } });
  assert.equal(validarDatosTransferencia({ titular: 'Estudio' }).ok, false);
  assert.equal(validarDatosTransferencia({ alias: 'abc', titular: 'Estudio' }).ok, false);
  assert.equal(validarDatosTransferencia({ cbu: '123', titular: 'Estudio' }).ok, false);
  assert.equal(validarDatosTransferencia({ alias: 'estudio.pilates' }).ok, false);
  const ok = validarDatosTransferencia({ cbu: '0110-5995 2000 0001 234567', titular: ' Estudio SRL ', banco: 'Banco' });
  assert.deepEqual(ok, { ok: true, datos: { alias: null, cbu: CBU, titular: 'Estudio SRL', banco: 'Banco' } });
});

test('el CBU se lee de a bloques de 4', () => {
  assert.equal(cbuLegible(CBU), '0110 5995 2000 0001 2345 67');
});

test('solo se puede avisar una transferencia de lo que le toca pagar a ella, y con datos cargados', () => {
  const datos = { alias: 'estudio.pilates', cbu: null, titular: 'Estudio', banco: null };
  assert.equal(sePuedePagarPorTransferencia({ como: 'APP' }, datos), true);
  assert.equal(sePuedePagarPorTransferencia({ como: 'ESTUDIO', motivo: 'sin-pago-online' }, datos), true);
  assert.equal(sePuedePagarPorTransferencia({ como: 'APP' }, null), false);
  assert.equal(sePuedePagarPorTransferencia({ como: 'EN_MARCHA' }, datos), false);
  assert.equal(sePuedePagarPorTransferencia({ como: 'ESTUDIO', motivo: 'transferencia-en-revision' }, datos), false);
  assert.equal(sePuedePagarPorTransferencia(null, datos), false);
});

test('el comprobante: foto o PDF, hasta 10 MB, y la ruta la pone el servidor', () => {
  assert.deepEqual(validarComprobante({ type: 'image/jpeg', size: 1000 }), { ok: true, extension: 'jpg' });
  assert.equal(validarComprobante({ type: 'text/html', size: 1000 }).ok, false);
  assert.equal(validarComprobante({ type: 'application/pdf', size: 0 }).ok, false);
  assert.equal(validarComprobante({ type: 'application/pdf', size: 11 * 1024 * 1024 }).ok, false);
  assert.equal(rutaComprobante('est-1', 'transf-x', 'pdf'), 'est-1/transf-x.pdf');
  assert.ok(idAvisoTransferencia('rec-1', 1_700_000_000_000, 'ab').startsWith('transf-rec-1-'));
});

test('el texto del rechazo lleva el motivo si lo hay', () => {
  assert.match(textoRechazo('No figura en el banco'), /«No figura en el banco»/);
  assert.doesNotMatch(textoRechazo(''), /«/);
});

test('compra por transferencia: total, lectura de la columna y concepto', async () => {
  const { compraDeFila, conceptoDeCompra, idAvisoCompra, mensajeImporteCambio, totalDeCompra } = await import('./reglas.ts');
  assert.equal(totalDeCompra({ importePlan: 1000.1, matricula: 200.2 }), 1200.3);
  const c = compraDeFila({ planNombre: 'Pack 8 clases', importePlan: 24000, matricula: 0, cupoMatriculaReservado: false, email: 'a@example.com' });
  assert.ok(c);
  assert.equal(c.codigoDescuentoId, null);
  assert.equal(conceptoDeCompra(c), 'Compra: Pack 8 clases');
  assert.equal(conceptoDeCompra({ planNombre: 'Cuota', matricula: 5000 }), 'Compra: Cuota + matrícula');
  assert.equal(compraDeFila(null), null);
  assert.equal(compraDeFila({ planNombre: 'X', importePlan: 0 }), null);
  assert.equal(compraDeFila({ importePlan: 10 }), null);
  // Los ids de la entrega salen de los 24 primeros caracteres: el aviso cabe entero.
  const id = idAvisoCompra(1_764_000_000_000, 'abc123');
  assert.ok(id.length <= 24 && id.startsWith('tc-'));
  assert.notEqual(idAvisoCompra(1_764_000_000_000, 'abc123'), idAvisoCompra(1_764_000_000_001, 'abc123'));
  assert.match(mensajeImporteCambio(1500, (n) => `$ ${n}`), /\$ 1500/);
});
