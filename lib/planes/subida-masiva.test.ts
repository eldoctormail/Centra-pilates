import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cuotasConPocoAviso, leerPorcentaje, planDeSubida, precioSubido } from './subida-masiva.ts';

test('sube el porcentaje y redondea al múltiplo más cercano', () => {
  assert.equal(precioSubido(30000, 8, 100), 32400);
  assert.equal(precioSubido(27500, 7, 500), 29500); // 29425 → 29500
  assert.equal(precioSubido(27500, 7, 1000), 29000); // 29425 → 29000
  assert.equal(precioSubido(1234.5, 10, 0), 1357.95);
});

test('si el redondeo la deja igual o más baja, esa tarifa no se toca', () => {
  const [f] = planDeSubida([{ id: 'a', nombre: 'Clase suelta', precio: 900 }], 3, 100); // 927 → 900
  assert.equal(f.sinCambio, true);
  const [g] = planDeSubida([{ id: 'b', nombre: 'Mensual', precio: 30000 }], 10, 1000);
  assert.deepEqual(g, { id: 'b', nombre: 'Mensual', antes: 30000, despues: 33000, sinCambio: false });
});

test('las tarifas gratis (precio 0) quedan fuera', () => {
  assert.equal(planDeSubida([{ id: 'p', nombre: 'Prueba', precio: 0 }], 10, 100).length, 0);
});

test('el porcentaje se lee con coma o punto, con %, y con tope', () => {
  assert.equal(leerPorcentaje('8'), 8);
  assert.equal(leerPorcentaje('7,5'), 7.5);
  assert.equal(leerPorcentaje(' 12 % '), 12);
  assert.equal(leerPorcentaje('0'), null);
  assert.equal(leerPorcentaje('-5'), null);
  assert.equal(leerPorcentaje('abc'), null);
  assert.equal(leerPorcentaje('500'), null);
});

test('cuotasConPocoAviso: solo las activas de esas tarifas que renuevan dentro de la ventana', () => {
  const planes = new Set(['cuota']);
  const sus = [
    { planId: 'cuota', estado: 'ACTIVA', fechaFin: '2026-12-05' },
    { planId: 'cuota', estado: 'ACTIVA', fechaFin: '2026-12-12' },
    { planId: 'cuota', estado: 'ACTIVA', fechaFin: '2026-12-13' },
    { planId: 'cuota', estado: 'ACTIVA', fechaFin: '2026-12-04' },
    { planId: 'cuota', estado: 'ACTIVA', fechaFin: '2026-12-08', bajaAlVencer: true },
    { planId: 'cuota', estado: 'PAUSADA', fechaFin: '2026-12-08' },
    { planId: 'otra', estado: 'ACTIVA', fechaFin: '2026-12-08' },
    { planId: 'cuota', estado: 'ACTIVA', fechaFin: null },
  ];
  assert.equal(cuotasConPocoAviso(sus, planes, '2026-12-05', '2026-12-12'), 2);
});
