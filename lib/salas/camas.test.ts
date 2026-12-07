import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  avisoCamasEnUso, camasParaEditar, cambiarCama, diferenciasDeCamas, hayCambios, ponerCama,
  problemaDeCamas, puedeQuitarColumna, puedeQuitarFila, sacarCama, siguienteNumero, tamanoInicial,
  type Cama,
} from './camas.ts';

const cama = (id: string, fila: number, columna: number, numero: number, extra: Partial<Cama> = {}): Cama => ({
  id, numero, nombre: String(numero), fila, columna, tipo: 'REFORMER', activo: true, ...extra,
});

test('camasParaEditar pega las camas arriba a la izquierda y completa lo que falta', () => {
  const r = camasParaEditar([
    { id: 'a', numero: 1, nombre: null, fila: 1, columna: 2, tipo: null, activo: null },
    { id: 'b', numero: 2, nombre: ' R2 ', fila: 2, columna: 3, tipo: 'MAT', activo: false },
  ]);
  assert.deepEqual(r, [
    { id: 'a', numero: 1, nombre: '1', fila: 0, columna: 0, tipo: 'OTRO', activo: true },
    { id: 'b', numero: 2, nombre: 'R2', fila: 1, columna: 1, tipo: 'MAT', activo: false },
  ]);
});

test('tamanoInicial: 2×4 vacía, o lo justo para las camas', () => {
  assert.deepEqual(tamanoInicial([]), { filas: 2, columnas: 4 });
  assert.deepEqual(tamanoInicial([cama('a', 2, 0, 1), cama('b', 0, 4, 2)]), { filas: 3, columnas: 5 });
});

test('siguienteNumero rellena el primer hueco', () => {
  assert.equal(siguienteNumero([]), 1);
  assert.equal(siguienteNumero([cama('a', 0, 0, 1), cama('b', 0, 1, 3)]), 2);
});

test('ponerCama numera sola y no pisa un casillero ocupado', () => {
  let camas = ponerCama([], 0, 0, 'REFORMER', 'n1');
  camas = ponerCama(camas, 0, 1, 'MAT', 'n2');
  assert.deepEqual(camas.map(c => [c.nombre, c.tipo]), [['1', 'REFORMER'], ['2', 'MAT']]);
  assert.equal(ponerCama(camas, 0, 0, 'MAT', 'n3').length, 2);
  assert.equal(sacarCama(camas, 'n1').length, 1);
});

test('solo se quita la última fila/columna si está vacía', () => {
  const camas = [cama('a', 1, 0, 1)];
  assert.equal(puedeQuitarFila(camas, 2), false);
  assert.equal(puedeQuitarFila(camas, 3), true);
  assert.equal(puedeQuitarColumna(camas, 2), true);
  assert.equal(puedeQuitarColumna(camas, 1), false);
});

test('problemaDeCamas: sin nombre o repetidas no se guarda', () => {
  assert.equal(problemaDeCamas([cama('a', 0, 0, 1)]), null);
  assert.match(problemaDeCamas([cama('a', 0, 0, 1, { nombre: ' ' })])!, /sin número/);
  assert.match(problemaDeCamas([cama('a', 0, 0, 1), cama('b', 0, 1, 2, { nombre: '1' })])!, /«1»/);
});

test('diferenciasDeCamas separa nuevas, cambiadas y borradas', () => {
  const antes = [cama('a', 0, 0, 1), cama('b', 0, 1, 2), cama('c', 0, 2, 3)];
  let despues = sacarCama(antes, 'c');
  despues = cambiarCama(despues, 'b', { activo: false, nombre: ' Silla ' });
  despues = ponerCama(despues, 1, 0, 'SILLA', 'nuevo');
  const d = diferenciasDeCamas(antes, despues);
  assert.deepEqual(d.borradas, ['c']);
  assert.deepEqual(d.cambiadas.map(c => [c.id, c.nombre, c.activo]), [['b', 'Silla', false]]);
  assert.deepEqual(d.nuevas.map(c => [c.id, c.numero]), [['nuevo', 3]]);
  assert.equal(hayCambios(diferenciasDeCamas(antes, antes)), false);
});

test('avisoCamasEnUso nombra cada cama y qué la ocupa', () => {
  assert.equal(avisoCamasEnUso([]), null);
  const uno = avisoCamasEnUso([{ nombre: '3', reservas: 2, fijas: 1 }])!;
  assert.match(uno, /No se puede quitar la cama «3» \(2 reservas próximas y 1 clase fija\)/);
  assert.match(uno, /Fuera de uso/);
  assert.match(avisoCamasEnUso([{ nombre: '1', reservas: 1, fijas: 0 }, { nombre: '2', reservas: 0, fijas: 2 }])!, /^No se pueden quitar las camas/);
});
