// deploy/scripts/aplicar-urls.mjs cambia la dirección de relleno por la del
// servidor en la app ya compilada. En el flight de React (los .rsc y los
// scripts de los .html) los textos largos llevan su largo en bytes: si se
// cambia el texto sin corregirlo, React lee basura (error #412) y la página
// queda en «Algo se rompió». Pasó el 1-dic-2026 en /precios con Docker.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reemplazarEnArchivo } from '../../deploy/scripts/reemplazo-rsc.mjs';

const VIEJA = 'http://centra-app-url.invalid';
const NUEVA = 'http://192.168.1.50:3000';
const lista = [[Buffer.from(VIEJA), Buffer.from(NUEVA)]];

/** Lee un flight como lo lee React: fila a fila, con el largo de las filas T. */
function filas(flight: string): Map<string, string> {
  const buf = Buffer.from(flight, 'utf8');
  const out = new Map<string, string>();
  let pos = 0;
  while (pos < buf.length) {
    const dos = buf.indexOf(':', pos);
    const id = buf.subarray(pos, dos).toString();
    const t = /^T([0-9a-f]+),/.exec(buf.subarray(dos + 1, dos + 20).toString('latin1'));
    if (t) {
      const ini = dos + 2 + t[1].length + 1;
      const largo = parseInt(t[1], 16);
      assert.ok(ini + largo <= buf.length, `la fila ${id} se pasa del final`);
      out.set(id, buf.subarray(ini, ini + largo).toString('utf8'));
      pos = ini + largo;
    } else {
      let fin = buf.indexOf('\n', pos);
      if (fin === -1) fin = buf.length;
      out.set(id, buf.subarray(dos + 1, fin).toString('utf8'));
      pos = fin + 1;
    }
  }
  return out;
}

function flightDePrueba(url: string): string {
  const texto = `{"@context":"https://schema.org","url":"${url}/precios","name":"Precios ñandú"}`;
  return `1:"$Sreact.fragment"\na:T${Buffer.byteLength(texto).toString(16)},${texto}2:["$","a",null,{"href":"${url}/"}]\n`;
}

test('.rsc: corrige el largo de la fila T que lleva la dirección', () => {
  const r = reemplazarEnArchivo('x/precios.rsc', Buffer.from(flightDePrueba(VIEJA)), lista);
  assert.equal(r.cambio, true);
  const salida = r.buf.toString('utf8');
  assert.equal(salida, flightDePrueba(NUEVA));
  const f = filas(salida);
  assert.match(f.get('a')!, /192\.168\.1\.50:3000\/precios/);
  assert.match(f.get('2')!, /192\.168\.1\.50:3000/);
});

test('.html: corrige el flight de los scripts aunque una fila T quede repartida', () => {
  const flight = flightDePrueba(VIEJA);
  const corte = flight.indexOf('schema.org');
  const push = (s: string) => `<script>self.__next_f.push([1,${JSON.stringify(s).replaceAll('<', '\\u003c')}])</script>`;
  const html = `<html><body><a href="${VIEJA}/">x</a>${push(flight.slice(0, corte))}${push(flight.slice(corte))}</body></html>`;
  const r = reemplazarEnArchivo('x/precios.html', Buffer.from(html), lista);
  assert.equal(r.cambio, true);
  const salida = r.buf.toString('utf8');
  assert.ok(!salida.includes(VIEJA));
  assert.ok(salida.includes(`<a href="${NUEVA}/">`));
  const trozos = [...salida.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)].map((m) => JSON.parse(m[1]));
  assert.equal(trozos.length, 2);
  assert.equal(trozos.join(''), flightDePrueba(NUEVA));
});

test('otros archivos: cambio directo, y sin la dirección no toca nada', () => {
  const js = reemplazarEnArchivo('x/a.js', Buffer.from(`fetch("${VIEJA}/api")`), lista);
  assert.equal(js.buf.toString(), `fetch("${NUEVA}/api")`);
  const nada = reemplazarEnArchivo('x/b.rsc', Buffer.from(flightDePrueba('https://otra.example')), lista);
  assert.equal(nada.cambio, false);
});
