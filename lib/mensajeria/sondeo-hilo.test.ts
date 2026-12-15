// Respaldo del tiempo real en el hilo del panel: un mensaje que la alumna manda
// desde la app tiene que aparecer aunque el canal de Realtime no llegue nunca
// (Supabase autoalojado por http://IP).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { hiloSondeado, intervaloSondeoHilo } from './presentacion.ts';

test('hiloSondeado: null si no cambió nada; lo del servidor si llegó o se fue algo', () => {
  const a = { id: 'a' }, b = { id: 'b' };
  assert.equal(hiloSondeado([a, b], [{ id: 'a' }, { id: 'b' }]), null);
  assert.deepEqual(hiloSondeado([a], [a, b]), [a, b]);
  assert.deepEqual(hiloSondeado([a, b], [b]), [b]);
  assert.deepEqual(hiloSondeado(null, []), []);
});

test('intervaloSondeoHilo: rápido sin canal, lento con canal', () => {
  assert.ok(intervaloSondeoHilo(false) <= 5_000);
  assert.ok(intervaloSondeoHilo(true) <= 20_000);
  assert.ok(intervaloSondeoHilo(true) > intervaloSondeoHilo(false));
});

test('el hilo del panel sondea además de escuchar el canal', () => {
  const src = readFileSync(join(import.meta.dirname, '..', '..', 'components', 'mensajeria', 'conversaciones-tab.tsx'), 'utf8');
  assert.match(src, /intervaloSondeoHilo\(canalConectadoRef\.current\)/);
  assert.match(src, /\.subscribe\(estado => \{ canalConectadoRef\.current = estado === 'SUBSCRIBED'; \}\)/);
  assert.match(src, /document\.hidden/, 'el sondeo se pausa con la pestaña oculta');
});
