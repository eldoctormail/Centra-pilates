import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accionAtras, accionTrasEscape, SELECTOR_MODAL_ABIERTO } from './boton-atras.ts';

test('con una hoja o un modal abierto, Atrás lo cierra antes de cambiar de página', () => {
  assert.equal(accionAtras({ hayModal: true, puedeVolver: true }), 'cerrar-modal');
  assert.equal(accionAtras({ hayModal: true, puedeVolver: false }), 'cerrar-modal');
});

test('sin modal, vuelve a la página anterior; sin anterior, la app va al fondo', () => {
  assert.equal(accionAtras({ hayModal: false, puedeVolver: true }), 'volver');
  assert.equal(accionAtras({ hayModal: false, puedeVolver: false }), 'al-fondo');
});

test('un modal que no escucha Escape no deja el botón muerto', () => {
  assert.equal(accionTrasEscape({ sigueAbierto: false, puedeVolver: true }), null);
  assert.equal(accionTrasEscape({ sigueAbierto: true, puedeVolver: true }), 'volver');
  assert.equal(accionTrasEscape({ sigueAbierto: true, puedeVolver: false }), 'al-fondo');
});

test('el selector cubre los modales de Radix abiertos y los propios con aria-modal', () => {
  assert.match(SELECTOR_MODAL_ABIERTO, /\[role="dialog"\]\[data-state="open"\]/);
  assert.match(SELECTOR_MODAL_ABIERTO, /\[role="dialog"\]\[aria-modal="true"\]/);
});
