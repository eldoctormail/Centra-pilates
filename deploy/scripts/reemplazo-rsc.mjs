// Cambiar un texto por otro dentro de la app ya compilada SIN romper el formato
// RSC (el «flight» de React). Lo usa deploy/scripts/aplicar-urls.mjs.
//
// Por qué hace falta: en el flight, los textos largos van como una fila
// `<id>:T<largo en hex>,<texto>`, y ese largo cuenta BYTES. Cambiar la dirección
// de relleno (http://centra-app-url.invalid, 29 bytes) por la de verdad
// (http://192.168.1.50:3000, 26) dentro de una de esas filas sin tocar el
// largo descoloca todo lo que viene detrás: React lee basura, la hidratación
// falla y la página queda en negro (1-dic-2026, /precios en Docker: la fila del
// JSON-LD lleva la dirección de la app). Con una cuenta o una IP del mismo
// largo no pasaba nada, por eso no saltó antes.
//
// Esto recorre las filas con los largos ORIGINALES, cambia el texto dentro de
// cada una y vuelve a escribir el largo. Sirve para los .rsc (flight a pelo) y
// para el flight que va dentro de los .html (`self.__next_f.push([1,"…"])`).

/** Cambia todas las apariciones de `a` por `b` en `buf`. Devuelve null si no había ninguna. */
export function reemplazar(buf, a, b) {
  let i = buf.indexOf(a);
  if (i === -1) return null;
  const partes = [];
  let desde = 0;
  while (i !== -1) {
    partes.push(buf.subarray(desde, i), b);
    desde = i + a.length;
    i = buf.indexOf(a, desde);
  }
  partes.push(buf.subarray(desde));
  return Buffer.concat(partes);
}

/** Aplica todos los pares [viejo, nuevo] (Buffers) en orden. */
export function reemplazarTodos(buf, lista) {
  let cambio = false;
  for (const [a, b] of lista) {
    const r = reemplazar(buf, a, b);
    if (r) {
      buf = r;
      cambio = true;
    }
  }
  return { buf, cambio };
}

const DOS_PUNTOS = 0x3a;
const COMA = 0x2c;
const SALTO = 0x0a;
const esHex = (c) => (c >= 0x30 && c <= 0x39) || (c >= 0x61 && c <= 0x66);
const esLetra = (c) => (c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a);

/**
 * Si en `pos` empieza una fila con largo (`<id>:<letra><hex>,`), devuelve dónde
 * empieza el contenido, el largo y la cabecera hasta la letra incluida.
 */
function filaConLargo(buf, pos) {
  let i = pos;
  while (i < buf.length && esHex(buf[i])) i++;
  if (i === pos || buf[i] !== DOS_PUNTOS) return null;
  const letra = i + 1;
  if (!esLetra(buf[letra])) return null;
  let j = letra + 1;
  while (j < buf.length && esHex(buf[j])) j++;
  if (j === letra + 1 || buf[j] !== COMA) return null;
  return { cabecera: buf.subarray(pos, letra + 1), largo: parseInt(buf.subarray(letra + 1, j).toString('latin1'), 16), contenido: j + 1 };
}

/**
 * Cambia los textos dentro de un flight y corrige el largo de las filas que lo
 * llevan. Devuelve los trozos de salida con la posición ORIGINAL donde empieza
 * cada uno (para repartirlos después entre los scripts de un .html).
 */
function recorrerFlight(buf, lista) {
  const trozos = [];
  let pos = 0;
  let cambio = false;
  while (pos < buf.length) {
    const fila = filaConLargo(buf, pos);
    if (fila && fila.contenido + fila.largo <= buf.length) {
      const fin = fila.contenido + fila.largo;
      const r = reemplazarTodos(buf.subarray(fila.contenido, fin), lista);
      if (r.cambio) {
        cambio = true;
        const cabecera = Buffer.concat([fila.cabecera, Buffer.from(`${r.buf.length.toString(16)},`)]);
        trozos.push({ desde: pos, buf: Buffer.concat([cabecera, r.buf]) });
      } else {
        trozos.push({ desde: pos, buf: buf.subarray(pos, fin) });
      }
      pos = fin;
      continue;
    }
    let fin = buf.indexOf(SALTO, pos);
    fin = fin === -1 ? buf.length : fin + 1;
    const r = reemplazarTodos(buf.subarray(pos, fin), lista);
    if (r.cambio) cambio = true;
    trozos.push({ desde: pos, buf: r.buf });
    pos = fin;
  }
  return { trozos, cambio };
}

/** Un .rsc: flight a pelo. */
export function reemplazarEnFlight(buf, lista) {
  const { trozos, cambio } = recorrerFlight(buf, lista);
  return { buf: cambio ? Buffer.concat(trozos.map((t) => t.buf)) : buf, cambio };
}

// `self.__next_f.push([1,"…"])`: el texto va como cadena JSON (Next escapa además
// <, >, &, U+2028 y U+2029 para que no cierre el <script>).
const PUSH = /self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g;
const escaparHtml = (s) =>
  s.replace(/[<>&\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);

/**
 * Un .html prerenderizado: corrige el flight de sus scripts y después cambia el
 * resto del documento (el HTML visible) como siempre.
 */
export function reemplazarEnHtml(buf, lista) {
  const html = buf.toString('utf8');
  const pushes = [...html.matchAll(PUSH)];
  let salida = html;
  let cambio = false;
  if (pushes.length > 0) {
    const partes = pushes.map((m) => Buffer.from(JSON.parse(m[1]), 'utf8'));
    const inicios = [];
    let acum = 0;
    for (const p of partes) {
      inicios.push(acum);
      acum += p.length;
    }
    const r = recorrerFlight(Buffer.concat(partes), lista);
    if (r.cambio) {
      cambio = true;
      // Cada fila va al script donde empezaba: el flight se lee concatenado, así
      // que da igual por dónde se corte, siempre que el orden sea el mismo.
      const nuevas = partes.map(() => []);
      for (const t of r.trozos) {
        let k = inicios.length - 1;
        while (k > 0 && inicios[k] > t.desde) k--;
        nuevas[k].push(t.buf);
      }
      let i = 0;
      salida = html.replace(PUSH, () => {
        const texto = Buffer.concat(nuevas[i++]).toString('utf8');
        return `self.__next_f.push([1,${escaparHtml(JSON.stringify(texto))}])`;
      });
    }
  }
  const r = reemplazarTodos(Buffer.from(salida, 'utf8'), lista);
  return { buf: r.buf, cambio: cambio || r.cambio };
}

/** Elige cómo cambiar según el tipo de archivo. */
export function reemplazarEnArchivo(ruta, buf, lista) {
  if (ruta.endsWith('.rsc')) return reemplazarEnFlight(buf, lista);
  if (ruta.endsWith('.html')) return reemplazarEnHtml(buf, lista);
  return reemplazarTodos(buf, lista);
}
