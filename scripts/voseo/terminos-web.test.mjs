import { test } from 'node:test';
import assert from 'node:assert/strict';
import { terminosArgentinos as t } from './terminos-web.mjs';

test('bono → pack', () => {
  assert.equal(t('Bonos y membresías'), 'Packs y membresías');
  assert.equal(t('un bono de 10 clases'), 'un pack de 10 clases');
  assert.equal(t('Cuando el bono se acaba'), 'Cuando el pack se acaba');
});

test('plaza → lugar, con lo que concuerda', () => {
  assert.equal(t('Plazas fijas'), 'Lugares fijos');
  assert.equal(t('Reservá tu plaza'), 'Reservá tu lugar');
  assert.equal(t('la plaza queda libre'), 'el lugar queda libre');
  assert.equal(t('Avisa a la primera de la lista cuando se libera una plaza'), 'Avisa a la primera de la lista cuando se libera un lugar');
  assert.equal(t('con plazo para aceptar la plaza'), 'con plazo para aceptar el lugar');
  assert.equal(t('vuelve a la plaza ofrecida'), 'vuelve al lugar ofrecido');
  assert.equal(t('Quedan 3 plazas libres'), 'Quedan 3 lugares libres');
  assert.equal(t('una plaza fija'), 'un lugar fijo');
  assert.equal(t('las últimas plazas'), 'los últimos lugares');
});

test('rutas, identificadores, mayúsculas y direcciones no se tocan', () => {
  assert.equal(t('/funcionalidades/plazas-fijas'), '/funcionalidades/plazas-fijas');
  assert.equal(t('/funcionalidades/bonos-y-membresias'), '/funcionalidades/bonos-y-membresias');
  assert.equal(t('bono.id'), 'bono.id');
  assert.equal(t('BONO'), 'BONO');
  assert.equal(t('abono mensual'), 'abono mensual');
  assert.equal(t('Plaza Mayor 3'), 'Plaza Mayor 3');
  assert.equal(t('plazo de 24 h'), 'plazo de 24 h');
});

test('plaza → lugar, con lo que concuerda más lejos', () => {
  assert.equal(t('su plaza del martes siguiente sigue intacta'), 'su lugar del martes siguiente sigue intacto');
  assert.equal(t('Le das su plaza una vez y Centra se la reserva, la pausa'), 'Le das su lugar una vez y Centra se lo reserva, lo pausa');
  assert.equal(t('Centra se la reserva sola.'), 'Centra se la reserva sola.');
  assert.equal(t('su plaza en la clase de cada semana y Centra se la reserva sola.'), 'su lugar en la clase de cada semana y Centra se lo reserva solo.');
  assert.equal(t('ese hueco y esa plaza ya no la ocupa nadie'), 'ese hueco y ese lugar ya no lo ocupa nadie');
  assert.equal(t('la plaza pasa sola a la primera de la cola'), 'el lugar pasa solo a la primera de la cola');
  assert.equal(t('Su plaza fija sigue guardada'), 'Su lugar fijo sigue guardado');
  assert.equal(t('su plaza en la clase cerrada'), 'su lugar en la clase cerrada');
});

test('relativo, dos puntos y «propia»', () => {
  assert.equal(t('el plaza que se libera pasa sola a la primera'.replace('el plaza', 'la plaza')), 'el lugar que se libera pasa solo a la primera');
  assert.equal(t('Dales su plaza una vez y olvidate: Centra se la reserva cada semana'), 'Dales su lugar una vez y olvidate: Centra se lo reserva cada semana');
  assert.equal(t('compitiendo por su propia plaza'), 'compitiendo por su propio lugar');
});

test('bono en MAYÚSCULAS y entre comillas de código', () => {
  assert.equal(t('BONO 10 SESIONES'), 'PACK 10 SESIONES');
  assert.equal(t('BONO'), 'BONO');
  assert.equal(t("tipo === 'BONO' ? x : y"), "tipo === 'BONO' ? x : y");
  assert.equal(t("'origen', 'bono'"), "'origen', 'bono'");
});

test('una palabra suelta entre comillas es código; una frase entre comillas, no', () => {
  assert.equal(t(`"BONO: 'Bono de sesiones'"`), `"BONO: 'Pack de sesiones'"`);
  assert.equal(t('"Ana Ruiz","Bono 10","100.00"'), '"Ana Ruiz","Pack 10","100.00"');
});
