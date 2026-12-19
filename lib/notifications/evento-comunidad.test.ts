import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { EVENTOS, REGLAS, plantillaDe, render } from './catalog.ts';
import { textoCupo, tituloEvento } from './evento-comunidad.ts';

test('evento del tablón: la anotada avisa al mostrador solo en la campana', () => {
  const r = REGLAS[EVENTOS.EVENTO_COMUNIDAD_APUNTADA];
  assert.equal(r.audiencia, 'mostrador');
  assert.deepEqual(r.canales, []);
});

test('evento del tablón: el aviso se pinta entero con los datos del emisor', () => {
  for (const rol of ['PROPIETARIO', 'RECEPCION', 'MANAGER'] as const) {
    const p = plantillaDe(EVENTOS.EVENTO_COMUNIDAD_APUNTADA, rol);
    assert.ok(p, `sin plantilla para ${rol}`);
    const datos = { socia: 'Ana Pérez', evento: tituloEvento('Brunch de fin de año\nTraé algo rico'), cupo: textoCupo(3, 10) };
    assert.equal(render(p.body, datos), 'Ana Pérez se anotó a «Brunch de fin de año» (3 de 10 lugares).');
    assert.equal(p.deepLink?.(datos), '/mensajeria?tab=comunidad');
  }
});

test('evento del tablón: los huecos de la plantilla son los que manda el emisor', () => {
  const p = plantillaDe(EVENTOS.EVENTO_COMUNIDAD_APUNTADA, 'PROPIETARIO')!;
  const huecos = [...`${p.title} ${p.body}`.matchAll(/\{(\w+)\}/g)].map(m => m[1]);
  const emit = readFileSync(join(import.meta.dirname, 'emit.ts'), 'utf8');
  const bloque = emit.slice(emit.indexOf('export async function emitirEventoComunidadApuntada'));
  for (const h of huecos) assert.match(bloque.slice(0, 1500), new RegExp(`\\b${h}\\b`), `falta {${h}} en el emisor`);
});

test('tituloEvento y textoCupo', () => {
  assert.equal(tituloEvento(null), 'un evento');
  assert.equal(tituloEvento('   \n  '), 'un evento');
  assert.ok(tituloEvento('x'.repeat(100)).endsWith('…»'));
  assert.equal(textoCupo(0, 10), '');
  assert.equal(textoCupo(null, null), '');
  assert.equal(textoCupo(1, null), ' (1 anotada)');
  assert.equal(textoCupo(2, null), ' (2 anotadas)');
});

test('la ruta de anotarse dispara el aviso después de responder', () => {
  const ruta = readFileSync(join(import.meta.dirname, '..', '..', 'app', 'api', 'public', 'comunidad', 'posts', '[id]', 'asistentes', 'route.ts'), 'utf8');
  const post = ruta.slice(ruta.indexOf('export async function POST'), ruta.indexOf('export async function DELETE'));
  assert.match(post, /after\(\(\) => emitirEventoComunidadApuntada\(/);
});

test('comentario en el tablón: el aviso va al mostrador, solo en la campana, con lo que escribió', () => {
  const r = REGLAS[EVENTOS.COMENTARIO_COMUNIDAD_NUEVO];
  assert.equal(r.audiencia, 'mostrador');
  assert.deepEqual(r.canales, []);
  for (const rol of ['PROPIETARIO', 'RECEPCION', 'MANAGER'] as const) {
    const p = plantillaDe(EVENTOS.COMENTARIO_COMUNIDAD_NUEVO, rol);
    assert.ok(p, `sin plantilla para ${rol}`);
    assert.equal(render(p.body, { socia: 'Lucía M.', previsualizacion: ': «¡Me encantó la clase!»' }), 'Lucía M. comentó: «¡Me encantó la clase!»');
    assert.equal(p.deepLink?.({}), '/mensajeria?tab=comunidad');
  }
  const emit = readFileSync(join(import.meta.dirname, 'emit.ts'), 'utf8');
  const bloque = emit.slice(emit.indexOf('export async function emitirComentarioComunidadNuevo')).slice(0, 1500);
  for (const h of ['socia', 'previsualizacion']) assert.match(bloque, new RegExp(`\\b${h}\\b`));
});

test('el comentario de un cliente dispara el aviso (después de responder)', () => {
  const ruta = readFileSync(join(import.meta.dirname, '../../app/api/public/comunidad/comentarios/route.ts'), 'utf8');
  assert.match(ruta, /after\(\(\) => emitirComentarioComunidadNuevo\(/);
});
