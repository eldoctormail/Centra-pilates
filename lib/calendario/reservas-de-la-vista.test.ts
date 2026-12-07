import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unirReservasDeLaVista, faltanEnElContexto } from './reservas-de-la-vista.ts';
import type { Reserva } from '../types.ts';

const r = (id: string, socioId: string, estado: Reserva['estado'] = 'CONFIRMADA'): Reserva =>
  ({ id, studioId: 'e', sesionId: 's1', socioId, estado, spotId: null, posicionEspera: null } as unknown as Reserva);

test('la reserva hecha desde la app con el panel abierto aparece en la clase', () => {
  const unidas = unirReservasDeLaVista([], [r('nueva', 'ana')]);
  assert.deepEqual(unidas.map(x => x.id), ['nueva']);
});

test('lo del contexto manda: lleva lo optimista del mostrador', () => {
  const ctx = [r('a', 'ana', 'ASISTIDA')];
  const unidas = unirReservasDeLaVista(ctx, [r('a', 'ana', 'CONFIRMADA'), r('b', 'bea')]);
  assert.deepEqual(unidas.map(x => [x.id, x.estado]), [['a', 'ASISTIDA'], ['b', 'CONFIRMADA']]);
});

test('sin nada nuevo, la misma lista (no repinta de más)', () => {
  const ctx = [r('a', 'ana')];
  assert.equal(unirReservasDeLaVista(ctx, [r('a', 'ana')]), ctx);
  assert.equal(unirReservasDeLaVista(ctx, null), ctx);
});

test('pide recargar si falta la reserva o la alumna (alta nueva desde la app)', () => {
  assert.deepEqual(faltanEnElContexto([], new Set(), [r('n', 'nueva')]), ['r:n', 's:nueva']);
  assert.deepEqual(faltanEnElContexto([r('a', 'ana')], new Set(['ana']), [r('a', 'ana')]), []);
  assert.deepEqual(faltanEnElContexto([], new Set(['ana']), [r('x', 'ana', 'CANCELADA')]), []);
});
