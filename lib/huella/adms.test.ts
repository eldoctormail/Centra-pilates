import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  contarLineas, horaDelEquipoAInstante, horaParaProcesar, leerAttlog, normalizarPin, normalizarSerie,
  opcionesParaEquipo, puntoDeRuta,
} from './adms.ts';

// Los tests fijan la zona en Madrid (scripts/register-test-hooks.mjs); acá se
// pasa la del estudio explícita para probar lo que pasa en Argentina.
const AR = 'America/Argentina/Buenos_Aires';

test('número de serie: mayúsculas, sin espacios, y nada raro', () => {
  assert.equal(normalizarSerie(' cn3k123456 '), 'CN3K123456');
  assert.equal(normalizarSerie('ABC'), null);
  assert.equal(normalizarSerie("X'; drop table"), null);
  assert.equal(normalizarSerie(null), null);
});

test('ID del lector: «0007» y «7» son el mismo', () => {
  assert.equal(normalizarPin('0007'), '7');
  assert.equal(normalizarPin(' 23 '), '23');
  assert.equal(normalizarPin('A12'), 'A12');
  assert.equal(normalizarPin(''), null);
  assert.equal(normalizarPin('1 2'), null);
});

test('la hora del equipo es la del estudio, no la de UTC', () => {
  assert.equal(horaDelEquipoAInstante('2026-12-08 09:58:12', AR), '2026-12-08T12:58:12.000Z');
  assert.equal(horaDelEquipoAInstante('2026-12-08T21:30:00', AR), '2026-12-09T00:30:00.000Z');
  assert.equal(horaDelEquipoAInstante('2026-02-31 10:00:00', AR), null);
  assert.equal(horaDelEquipoAInstante('ayer', AR), null);
});

test('ATTLOG: formato con tabuladores, con claves, y líneas que no se entienden', () => {
  const cuerpo = [
    '23\t2026-12-08 09:58:12\t0\t1\t0\t0\t0',
    '0007\t2026-12-08 10:01:00\t0\t1',
    'PIN=5\tTime=2026-12-08 10:02:03\tStatus=0',
    'basura',
    '',
  ].join('\n');
  const r = leerAttlog(cuerpo, AR);
  assert.deepEqual(r.marcaciones, [
    { pin: '23', marcadaEn: '2026-12-08T12:58:12.000Z' },
    { pin: '7', marcadaEn: '2026-12-08T13:01:00.000Z' },
    { pin: '5', marcadaEn: '2026-12-08T13:02:03.000Z' },
  ]);
  assert.equal(r.descartadas, 1);
  assert.equal(contarLineas(cuerpo), 4);
});

test('la configuración solo pide marcaciones, nunca huellas ni usuarios', () => {
  const o = opcionesParaEquipo('CN3K123456', new Date('2026-12-08T12:00:00Z'), AR);
  assert.match(o, /^GET OPTION FROM: CN3K123456\n/);
  assert.match(o, /\nTransFlag=TransData AttLog\n/);
  assert.match(o, /\nTimeZone=-3\n/);
  assert.doesNotMatch(o, /EnrollFP|ChgFP|UserPic|EnrollUser/);
});

test('rutas del protocolo, con y sin .aspx', () => {
  assert.equal(puntoDeRuta(['cdata']), 'cdata');
  assert.equal(puntoDeRuta(['cdata.aspx']), 'cdata');
  assert.equal(puntoDeRuta(['getrequest']), 'getrequest');
  assert.equal(puntoDeRuta(['algo', 'raro']), 'otro');
});

test('qué hora se usa: la del equipo, la de llegada o ninguna', () => {
  const ahora = new Date('2026-12-08T13:00:00Z');
  assert.deepEqual(horaParaProcesar('2026-12-08T12:58:00.000Z', ahora, null), { procesar: true, instante: '2026-12-08T12:58:00.000Z', corregida: false });
  // Reloj adelantado: se procesa con la hora de llegada.
  assert.deepEqual(horaParaProcesar('2026-12-08T14:00:00.000Z', ahora, null), { procesar: true, instante: ahora.toISOString(), corregida: true });
  // Lo de hace días (lo que el lector tenía guardado) no marca asistencia.
  assert.deepEqual(horaParaProcesar('2026-12-05T12:00:00.000Z', ahora, null), { procesar: false, motivo: 'ANTIGUA' });
  // Ni lo de antes de dar de alta el equipo en Centra.
  assert.deepEqual(horaParaProcesar('2026-12-08T10:00:00.000Z', ahora, '2026-12-08T12:00:00Z'), { procesar: false, motivo: 'ANTIGUA' });
});
