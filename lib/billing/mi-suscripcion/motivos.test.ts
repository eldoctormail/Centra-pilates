import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ayudaDeBaja, motivoDeBaja } from './motivos.ts';

test('un motivo desconocido o sin elegir cuenta como «prefiero no responder»', () => {
  assert.equal(motivoDeBaja('precio').codigo, 'precio');
  for (const v of [undefined, '', 'texto libre con datos', 3]) assert.equal(motivoDeBaja(v).codigo, 'sin_respuesta');
});

test('en «El precio» sale el texto aprobado, sin oferta económica ni promesa de cambiar de plan', () => {
  assert.equal(ayudaDeBaja('precio'),
    'Si necesitás ajustar tu plan o resolver el coste, podés contactar con soporte. También podés continuar con la baja.');
});

test('la ayuda por motivo no ofrece descuentos, pausas ni cambios de plan', () => {
  assert.equal(ayudaDeBaja('sin_respuesta'), null);
  assert.equal(ayudaDeBaja(''), null);
  for (const c of ['precio', 'falta_funcion', 'dificil', 'otra_herramienta', 'cierro']) {
    assert.doesNotMatch(ayudaDeBaja(c)!, /descuento|gratis|pausa|ahorrás|meses|bajar de plan/i);
  }
});
