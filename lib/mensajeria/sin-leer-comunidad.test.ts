import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisosComunidadSinLeer, esAvisoComunidad } from './sin-leer-comunidad.ts';

test('un comentario de Comunidad sin leer cuenta para el globito de Mensajería', () => {
  const items = [
    { id: 'a', eventType: 'comunidad.comentario_nuevo', readAt: null },
    { id: 'b', eventType: 'comunidad.comentario_nuevo', readAt: '2026-12-19T10:00:00Z' },
    { id: 'c', eventType: 'mensaje.recibido', readAt: null },
    { id: 'd', eventType: 'reserva.creada', readAt: null },
  ];
  assert.deepEqual(avisosComunidadSinLeer(items).map(n => n.id), ['a']);
});

test('solo los avisos del tablón son de Comunidad', () => {
  assert.equal(esAvisoComunidad({ eventType: 'comunidad.comentario_nuevo', readAt: null }), true);
  assert.equal(esAvisoComunidad({ eventType: 'mensaje.recibido', readAt: null }), false);
});
