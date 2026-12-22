// Dibuja el arte de los logos de Centra Editions: la figura de Centra con el material de cada edición.
//
//   node scripts/marca/logos-editions.mjs && node scripts/iconos-editions.mjs
//
// Deja brand/editions/logos/tentare-editions-logos.webp: un panel de 1640×1120 px por edición, en el mismo orden que
// EDICIONES_ARTE de scripts/iconos-editions.mjs, que es quien lo recorta y saca los logos y los iconos de pestaña.
// El original de EcomRodrii/pilates-saas trae ese archivo con el símbolo de Tentare: si un sync lo cambia, se vuelve a
// correr esto. Para una edición nueva: una paleta más acá y una entrada más allá.
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { FRANJAS } = JSON.parse(readFileSync(path.join(REPO, 'docs/marca-centra/figura.json'), 'utf8'));
const DESTINO = path.join(REPO, 'brand/editions/logos/tentare-editions-logos.webp');
const PANEL = { ancho: 1640, alto: 1120 };

/** Por edición, [claro, oscuro] de cada una de las cinco franjas de la figura, y cuánto oscurece el borde de abajo. */
const PALETAS = [
  { franjas: [['#6ff0dc', '#1fb8b0'], ['#8db4ff', '#3d5fe8'], ['#7fd8f5', '#2f8fe0'], ['#ff8fd0', '#b63be6'], ['#b79bff', '#6a45e0']], sombra: '#101a66' },
  { franjas: [['#eef8ff', '#a5d2f0'], ['#a9d6f5', '#4b9bd4'], ['#d3ebfb', '#7dbbe4'], ['#86c1ea', '#2f7fbd'], ['#c0e1f7', '#5fa9da']], sombra: '#0f4676' },
  { franjas: [['#4a4a50', '#1c1c20'], ['#3a3a40', '#0e0e11'], ['#54545b', '#232328'], ['#34343a', '#0a0a0c'], ['#46464d', '#17171b']], sombra: '#000000' },
];

const panel = ({ franjas, sombra }, p) => {
  const x = p * PANEL.ancho;
  const defs = franjas.map(([claro, oscuro], i) => `<linearGradient id="g${p}${i}" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="${claro}"/><stop offset="1" stop-color="${oscuro}"/></linearGradient>`).join('');
  // Volumen: una luz por arriba a la izquierda y una sombra por abajo a la derecha, las dos por dentro de cada franja.
  const volumen = `<filter id="v${p}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="1.3" result="b"/>
    <feOffset in="b" dx="-1.1" dy="-1.3" result="b1"/><feComposite in="SourceAlpha" in2="b1" operator="out" result="s"/>
    <feFlood flood-color="${sombra}" flood-opacity="0.55"/><feComposite in2="s" operator="in" result="sombra"/>
    <feOffset in="b" dx="0.9" dy="1.1" result="b2"/><feComposite in="SourceAlpha" in2="b2" operator="out" result="l"/>
    <feFlood flood-color="#fff" flood-opacity="0.6"/><feComposite in2="l" operator="in" result="luz"/>
    <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="sombra"/><feMergeNode in="luz"/></feMerge></filter>`;
  const dibujo = FRANJAS.map((d, i) => `<path d="${d}" fill="url(#g${p}${i})" filter="url(#v${p})"/>`).join('');
  // La figura ocupa 106×98 desde (7, 11): centrada en su panel, con 40 px de aire arriba y abajo.
  const e = (PANEL.alto - 80) / 98;
  return `<defs>${defs}${volumen}</defs><g transform="translate(${x + (PANEL.ancho - 106 * e) / 2} 40) scale(${e}) translate(-7 -11)">${dibujo}</g>`;
};

const ancho = PANEL.ancho * PALETAS.length;
const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: ancho, height: PANEL.alto } });
await pagina.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${PANEL.alto}" style="display:block">${PALETAS.map(panel).join('')}</svg>`);
const png = await pagina.screenshot({ omitBackground: true });
await navegador.close();
await sharp(png).webp({ quality: 92, alphaQuality: 100 }).toFile(DESTINO);
console.log(path.relative(REPO, DESTINO));
