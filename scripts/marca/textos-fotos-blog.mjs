#!/usr/bin/env node
// Los textos que van escritos DENTRO de las fotos del blog y de sus portadas (XMP/IPTC), con la marca y las palabras de Centra.
//
// El original los escribe al generar cada foto (scripts/imagenes-blog.mjs), con «Tentare» y en su castellano, desde unos
// originales que no están en el repo. Aquí se cambian en el propio fichero, sin volver a comprimir la imagen: el bloque XMP
// nuevo ocupa exactamente los mismos bytes que el de antes (el formato admite espacios de relleno).
//
//   node --experimental-strip-types scripts/marca/textos-fotos-blog.mjs           cambia
//   node --experimental-strip-types scripts/marca/textos-fotos-blog.mjs --check   sale con 1 si queda alguna sin cambiar
//
// Correrlo después de cada sync que traiga fotos nuevas y después de aplicar-marca y aplicar-voseo.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARPETA_IMAGENES, ficherosImagen } from '../../lib/recursos/imagenes.ts';
import { IMAGENES_BLOG } from '../../lib/recursos/imagenes-datos.ts';

const PUBLIC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public');
const SOLO_MIRAR = process.argv.includes('--check');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** Cambia los textos de una etiqueta `rdf:Alt`. Con un solo idioma: así cabe aunque el texto nuevo sea más largo. */
const alt = (xmp, etiqueta, texto) => xmp.replace(
  new RegExp(`<${etiqueta}><rdf:Alt>[\\s\\S]*?</rdf:Alt></${etiqueta}>`),
  () => `<${etiqueta}><rdf:Alt><rdf:li xml:lang="x-default">${esc(texto)}</rdf:li></rdf:Alt></${etiqueta}>`,
);

function conTextos(xmp, i) {
  let x = xmp.replace(/photoshop:Headline="[^"]*"/, () => `photoshop:Headline="${esc(i.titulo)}"`);
  x = alt(x, 'dc:title', i.titulo);
  x = alt(x, 'dc:description', `${i.descripcion} ${i.compuesta ? 'Fotografía con el fondo creado con IA.' : 'Imagen creada con IA.'}`);
  x = alt(x, 'Iptc4xmpCore:AltTextAccessibility', i.alt);
  return x.replace(/<dc:subject><rdf:Bag>[\s\S]*?<\/rdf:Bag>/, () => `<dc:subject><rdf:Bag>${i.claves.map((c) => `<rdf:li>${esc(c)}</rdf:li>`).join('')}</rdf:Bag>`);
}

/** La marca, y sin la dirección de la web del original. */
const conMarca = (xmp) => xmp.replace(/\s*xmpRights:WebStatement="https:\/\/www\.tentare\.app\/legal"/, '').replaceAll('Tentare', 'Centra');

let cambiadas = 0;
function reescribir(ruta, i) {
  const b = fs.readFileSync(ruta);
  const desde = b.indexOf('<x:xmpmeta');
  const cierre = b.indexOf('<?xpacket end=', desde);
  if (desde < 0 || cierre < 0) return;
  const antes = b.subarray(desde, cierre).toString('utf8');
  const nuevo = conMarca(i ? conTextos(antes, i) : antes).trimEnd();
  const hueco = cierre - desde - Buffer.byteLength(nuevo);
  if (hueco < 1) throw new Error(`${path.relative(PUBLIC, ruta)}: los textos nuevos no caben (${-hueco} bytes de más)`);
  const bloque = Buffer.from(`${nuevo}${' '.repeat(hueco - 1)}\n`);
  if (bloque.equals(b.subarray(desde, cierre))) return;
  cambiadas += 1;
  if (SOLO_MIRAR) { console.log(`sin cambiar: ${path.relative(PUBLIC, ruta)}`); return; }
  bloque.copy(b, desde);
  fs.writeFileSync(ruta, b);
}

for (const i of IMAGENES_BLOG) {
  for (const { fichero } of ficherosImagen(i)) reescribir(path.join(PUBLIC, CARPETA_IMAGENES, fichero), i);
}
for (const carpeta of ['producto/portadas', 'compartir']) {
  for (const f of fs.readdirSync(path.join(PUBLIC, carpeta))) if (/\.(avif|webp|jpg)$/.test(f)) reescribir(path.join(PUBLIC, carpeta, f), null);
}
console.log(SOLO_MIRAR ? `${cambiadas} sin cambiar` : `${cambiadas} imágenes con los textos de Centra`);
if (SOLO_MIRAR && cambiadas) process.exit(1);
