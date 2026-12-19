import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { mapearAnotadas, resumenAnotadas } from './anotadas-evento.ts';

test('mapearAnotadas: nombre completo, orden de llegada y embebido como objeto o lista', () => {
  const r = mapearAnotadas([
    { socio_id: 'b', creado_en: '2026-12-15T10:00:00Z', socios: [{ nombre: 'Bea', apellidos: null }] },
    { socio_id: 'a', creado_en: '2026-12-14T10:00:00Z', socios: { nombre: 'Ana', apellidos: 'Pérez' } },
    { socio_id: 'c', creado_en: '2026-12-16T10:00:00Z', socios: null },
  ]);
  assert.deepEqual(r.map(x => x.nombre), ['Ana Pérez', 'Bea', 'Cliente']);
  assert.deepEqual(mapearAnotadas(null), []);
});

test('resumenAnotadas', () => {
  assert.equal(resumenAnotadas(0, 10), 'Nadie anotada todavía');
  assert.equal(resumenAnotadas(1, null), '1 anotada');
  assert.equal(resumenAnotadas(4, null), '4 anotadas');
  assert.equal(resumenAnotadas(4, 10), '4 de 10 lugares');
});

test('las dos vistas de Comunidad del panel muestran las anotadas del evento', () => {
  const raiz = join(import.meta.dirname, '..', '..', 'components', 'comunidad');
  for (const f of ['feed-panel.tsx', 'comunidad-nueva.tsx']) {
    assert.match(readFileSync(join(raiz, f), 'utf8'), /<AnotadasEvento postId=/, `${f} no muestra las anotadas`);
  }
});
