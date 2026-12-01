// node --test scripts/voseo/convertir.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aVoseo } from './convertir.mjs';

const CASOS = [
  // presente
  ['Si tienes dudas, escríbenos.', 'Si tenés dudas, escribinos.'],
  ['No tienes reservas', 'No tenés reservas'],
  ['¿Ya tienes cuenta?', '¿Ya tenés cuenta?'],
  ['No sabemos si eres tú', 'No sabemos si sos vos'],
  ['Tú decides cuándo', 'Vos decidís cuándo'],
  ['Esto es para ti', 'Esto es para vos'],
  ['¿Cómo te llamas?', '¿Cómo te llamás?'],
  // sustantivos que parecen verbo
  ['Mira las reservas que haces', 'Mirá las reservas que hacés'],
  ['Si no reservas, pierdes la clase', 'Si no reservás, perdés la clase'],
  ['solo reservas confirmadas', 'solo reservas confirmadas'],
  ['Tus facturas', 'Tus facturas'],
  // has + participio
  ['¿Has olvidado tu contraseña?', '¿Olvidaste tu contraseña?'],
  ['Te has borrado del evento.', 'Te borraste del evento.'],
  ['Todavía no has añadido ningún estudio', 'Todavía no agregaste ningún estudio'],
  // imperativo con pronombre
  ['Inténtalo de nuevo.', 'Intentalo de nuevo.'],
  ['Pídeselo a tu estudio', 'Pedíselo a tu estudio'],
  ['Cuéntanos qué necesitas', 'Contanos qué necesitás'],
  ['Recuérdamelo mañana', 'Recordámelo mañana'],
  ['Compruébalo', 'Comprobalo'],
  ['Ponle un nombre', 'Ponele un nombre'],
  ['Dime qué quieres', 'Decime qué querés'],
  ['Exclúyela', 'Excluila'],
  ['para dársela', 'para dársela'],
  ['¿Cuáles?', '¿Cuáles?'],
  // imperativo suelto
  ['Vuelve a intentarlo.', 'Volvé a intentarlo.'],
  ['Elige un plan y pulsa Confirmar.', 'Elegí un plan y tocá Confirmar.'],
  ['Ve a Configuración y elige qué enseñas.', 'Andá a Configuración y elegí qué enseñás.'],
  ['Si no llega, revisa tu correo.', 'Si no llega, revisá tu correo.'],
  ['Vuelve a intentarlo; si sigue fallando, recarga la página.', 'Volvé a intentarlo; si sigue fallando, recargá la página.'],
  ['Enciéndelo y comprueba que tiene conexión.', 'Encendelo y comprobá que tiene conexión.'],
  ['Reserva tu clase', 'Reservá tu clase'],
  ['Prueba con otra tarjeta', 'Probá con otra tarjeta'],
  ['Ten en cuenta que no puedes cogerla', 'Tené en cuenta que no podés tomarla'],
  // tercera persona y sustantivos: no se tocan
  ['Reserva confirmada', 'Reserva confirmada'],
  ['Prueba gratuita', 'Prueba gratuita'],
  ['La alumna elige la hora y paga.', 'La alumna elige la hora y paga.'],
  ['Vuelve a estar disponible', 'Vuelve a estar disponible'],
  ['Devuelve la sesión', 'Devuelve la sesión'],
  ['Deja de verse', 'Deja de verse'],
  ['Si no hay lugar, entra en la lista de espera.', 'Si no hay lugar, entra en la lista de espera.'],
  ['PIDE_BONO_EN_ESTUDIO', 'PIDE_BONO_EN_ESTUDIO'],
  ['constructor', 'constructor'],
  // vocabulario
  ['Añade tu móvil', 'Agregá tu celular'],
  ['Desde el ordenador', 'Desde la computadora'],
  ['Sube un fichero', 'Subí un archivo'],
  ['Otra persona la cogió antes.', 'Otra persona la tomó antes.'],
  ['Nadie apuntado aún.', 'Nadie anotado aún.'],
  ['Pulsa Enter para enviar', 'Presioná Enter para enviar'],
  ['Reserva aquí tu clase', 'Reservá acá tu clase'],
];

for (const [de, a] of CASOS) {
  test(de, () => assert.equal(aVoseo(de), a));
}

test('el trozo de plantilla que sigue a ${…} no empieza frase', () => {
  assert.equal(aVoseo(' Reserva tu clase', { inicioDeFrase: false }), ' Reserva tu clase');
});

test('un corte suave (comillas) no corta el imperativo de la frase', () => {
  assert.equal(aVoseo('Pulsa «Salas» y añade tu primera sala.'), 'Tocá «Salas» y agregá tu primera sala.');
});

test('con espacios delante también es principio de frase', () => {
  assert.equal(aVoseo('  Vuelve el lunes  '), '  Volvé el lunes  ');
});

test('«vuelve a deber» describe a la clienta: no es imperativo', () => {
  assert.equal(aVoseo('El banco lo devolvió: vuelve a deber 60 €.'), 'El banco lo devolvió: vuelve a deber 60 €.');
});

test('cita → turno, con lo que concuerda alrededor', () => {
  assert.equal(aVoseo('Nueva cita'), 'Nuevo turno');
  assert.equal(aVoseo('La cita está confirmada.'), 'El turno está confirmado.');
  assert.equal(aVoseo('Vení a la próxima cita'), 'Vení al próximo turno');
  assert.equal(aVoseo('No hay citas activas'), 'No hay turnos activos');
  assert.equal(aVoseo('Horario de citas'), 'Horario de turnos');
});

test('cita como verbo, como dirección o como producto no se toca', () => {
  assert.equal(aVoseo('El aviso cita el artículo 5.'), 'El aviso cita el artículo 5.');
  assert.equal(aVoseo('Hacienda los cita expresamente'), 'Hacienda los cita expresamente');
  assert.equal(aVoseo('/configuracion?tab=citas'), '/configuracion?tab=citas');
  assert.equal(aVoseo('Square Citas'), 'Square Citas');
  assert.equal(aVoseo('updateCita(cita.id)'), 'updateCita(cita.id)');
});
