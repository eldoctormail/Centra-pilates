import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_EJERCICIOS_CASA, ejerciciosParaLaAlumna } from './ejercicios-casa.ts';

const nombres = new Map([['ins-1', 'Laura']]);

test('solo las notas con ejercicios, de la más reciente a la más antigua', () => {
  const r = ejerciciosParaLaAlumna([
    { id: 'a', creada_en: '2026-12-01T10:00:00Z', ejercicios_casa: 'Puente de glúteos', instructor_id: 'ins-1' },
    { id: 'b', creada_en: '2026-12-03T10:00:00Z', ejercicios_casa: '  Respiración costal  ', instructor_id: null },
    { id: 'c', creada_en: '2026-12-04T10:00:00Z', ejercicios_casa: null, instructor_id: 'ins-1' },
    { id: 'd', creada_en: '2026-12-05T10:00:00Z', ejercicios_casa: '   ', instructor_id: 'ins-1' },
  ], nombres);
  assert.deepEqual(r.map((e) => e.id), ['b', 'a']);
  assert.equal(r[0].texto, 'Respiración costal');
  assert.equal(r[0].deQuien, null);
  assert.equal(r[1].deQuien, 'Laura');
});

test('no deja pasar nada más de la nota', () => {
  const fila = {
    id: 'a', creada_en: '2026-12-01T10:00:00Z', ejercicios_casa: 'Puente', instructor_id: 'ins-1',
    alertas: 'Hernia L5', progreso: 'Mejor', plan_proxima_sesion: 'Movilidad',
  };
  const [e] = ejerciciosParaLaAlumna([fila], nombres);
  assert.deepEqual(Object.keys(e).sort(), ['creadaEn', 'deQuien', 'id', 'texto']);
});

test('una instructora que no está en el mapa sale sin nombre, y hay tope', () => {
  const filas = Array.from({ length: MAX_EJERCICIOS_CASA + 5 }, (_, i) => ({
    id: `n${i}`, creada_en: new Date(Date.UTC(2026, 0, 1 + i)).toISOString(), ejercicios_casa: 'x', instructor_id: 'otra',
  }));
  const r = ejerciciosParaLaAlumna(filas, nombres);
  assert.equal(r.length, MAX_EJERCICIOS_CASA);
  assert.equal(r[0].deQuien, null);
  assert.equal(r[0].id, `n${MAX_EJERCICIOS_CASA + 4}`);
});
