import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encendidaPara } from './interruptor-por-estudio.ts';

test('apagada de serie; «on» para todos; «estudios:» solo para esos', () => {
  assert.equal(encendidaPara(undefined, 'studio-1'), false);
  assert.equal(encendidaPara('', 'studio-1'), false);
  assert.equal(encendidaPara('true', 'studio-1'), false, 'solo «on» enciende para todos');
  assert.equal(encendidaPara(' on ', 'studio-1'), true);
  assert.equal(encendidaPara('estudios:studio-1, studio-2', 'studio-2'), true);
  assert.equal(encendidaPara('estudios:studio-1', 'studio-3'), false);
  assert.equal(encendidaPara('estudios:studio-1', ''), false);
});

test('el mapa de € por lugar no se enciende con la variable: está apagado en el código hasta su E2', async () => {
  const { euroPorPlazaEncendido } = await import('./interruptor-por-estudio.ts');
  const antes = process.env.INFORMES_EURO_PLAZA;
  try {
    process.env.INFORMES_EURO_PLAZA = 'on';
    assert.equal(euroPorPlazaEncendido('studio-1'), false);
  } finally {
    if (antes === undefined) delete process.env.INFORMES_EURO_PLAZA; else process.env.INFORMES_EURO_PLAZA = antes;
  }
});

test('guardia: el mapa de € por lugar lee su variable solo en el servidor', async () => {
  const { readFileSync } = await import('node:fs');
  const ruta = readFileSync(new URL('../app/api/informes/euro-plaza/route.ts', import.meta.url), 'utf8');
  assert.match(ruta, /euroPorPlazaEncendido\(sesion\.studioId\)/, 'el estudio sale de la sesión');
  assert.match(ruta, /puedeVer\(sesion\.rol, '\/informes'\)/, 'y solo para quien ve Informes');
  const cliente = readFileSync(new URL('./informes/euro-plaza-cliente.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(cliente, /process\.env|INFORMES_EURO_PLAZA/);
});

test('«Lugares libres» va encendida de serie: sin variable no rebota al Calendario; «off» la apaga', async () => {
  const { plazasLibresEncendidaPara } = await import('./interruptor-por-estudio.ts');
  assert.equal(plazasLibresEncendidaPara(undefined, 'st-1'), true);
  assert.equal(plazasLibresEncendidaPara('', 'st-1'), true);
  assert.equal(plazasLibresEncendidaPara('  ', 'st-1'), true);
  assert.equal(plazasLibresEncendidaPara('on', 'st-1'), true);
  assert.equal(plazasLibresEncendidaPara('off', 'st-1'), false);
  assert.equal(plazasLibresEncendidaPara('estudios:st-2', 'st-1'), false);
  assert.equal(plazasLibresEncendidaPara('estudios:st-1', 'st-1'), true);
});

test('el menú solo enseña «Lugares libres» a quien puede gestionar el calendario (si no, la pantalla rebota)', async () => {
  const { submenuDe } = await import('./nav-submenus.ts');
  const { puedeGestionarCalendario } = await import('./permisos-reglas.ts');
  const roles = ['PROPIETARIO', 'MANAGER', 'RECEPCION', 'INSTRUCTOR'] as const;
  for (const rol of roles) {
    const ve = submenuDe('/calendario', rol, () => true).some(f => f.href === '/calendario/plazas-libres');
    assert.equal(ve, puedeGestionarCalendario(rol), rol);
  }
});
