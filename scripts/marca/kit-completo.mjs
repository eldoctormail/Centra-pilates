// Pasa a Centra el kit de docs/marca (los SVG que usan los scripts de iconos y de
// redes) y los dos logos sueltos de public/assets.
//
//   node scripts/marca/kit-completo.mjs
//   node scripts/exportar-redes.mjs      (PNG de docs/marca/redes)
//   node scripts/iconos-ios.mjs          (icono y arranque de la app de iPhone)
//
// Los archivos conservan el nombre `tentare-…` porque los scripts y las
// sincronizaciones con el original los buscan así. De cada SVG se aprovecha el
// encuadre, la placa y el nombre del producto; la figura y la palabra salen de
// docs/marca-centra/trazados.json. Se puede correr las veces que haga falta.
//
// Tras un sync: los SVG del original se descartan (`git checkout HEAD -- docs/marca`).
// Solo si trae un archivo NUEVO hace falta volver a correr esto.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { FRANJAS, COLORES, H, V } = JSON.parse(fs.readFileSync(path.join(REPO, 'docs/marca-centra/trazados.json'), 'utf8'));
const CLASES = ['t-hoja-i', 't-hoja-d', 't-disco', 't-tallo', 't-franja-5'];

// Los mismos colores que components/marca/logo-tentare.tsx.
const una = (color) => Array(5).fill(color);
const TINTA = { figura: una('#3B3020'), palabra: '#3B3020', producto: '#6E6250' };
const COLOR = { figura: COLORES, palabra: '#3B3020', producto: '#6E6250' };
const BLANCO = { figura: una('#FFFFFF'), palabra: '#FFFFFF', producto: '#FFFFFF' };
const NEGATIVO = { figura: ['#F2A46B', '#CDB57E', '#A6D4C9', '#E0887A', '#C9C77E'], palabra: '#FFFFFF', producto: '#C9C0B0' };
const CREMA = '#FBF6EE';
const OLIVA = '#58481C';

/** Colores y placa de cada archivo, según su nombre. */
function aspecto(nombre) {
  if (nombre === 'tentare-icono-color') return { ...BLANCO, placa: OLIVA };
  if (nombre === 'tentare-icono-oscuro' || nombre === 'tentare-favicon-placa') return { ...COLOR, placa: CREMA };
  if (nombre === 'tentare-marca-agua') return { ...COLOR, figura: una('#DDD5C6') };
  if (nombre === 'tentare-isotipo-magenta') return { ...COLOR, figura: una(COLORES[3]) };
  if (nombre.endsWith('isotipo-turquesa')) return { ...COLOR, figura: una(COLORES[2]) };
  if (nombre === 'tentare-sello') return { ...TINTA, placa: CREMA };
  if (nombre.endsWith('negativo')) return NEGATIVO;
  if (nombre.endsWith('blanco')) return BLANCO;
  if (nombre.endsWith('tinta') || nombre === 'tentare-favicon' || nombre === 'tentare-firma-correo') return TINTA;
  return { ...COLOR, placa: CREMA };
}

function aCentra(svg, nombre) {
  const a = aspecto(nombre);
  const encuadre = svg.match(/viewBox="([^"]*)"/)[1];
  const lienzo = svg.match(/^<svg[^>]*>/)[0].replace('Tentare', 'Centra');
  const radio = svg.match(/<rect\b[^>]*\brx="([^"]*)"/)?.[1];
  const lugar = svg.match(/<g transform="([^"]*)">/)?.[1];
  const producto = svg.match(/<path class="t-producto"[^>]*\sd="([^"]*)"/)?.[1];
  const palabra = { '0 0 400 148': H, '0 0 236 232': V }[encuadre];
  const franjas = FRANJAS.map((d, i) => `    <path class="${CLASES[i]}" fill="${a.figura[i]}" d="${d}"></path>`).join('\n');
  return [
    lienzo,
    radio && `  <rect width="120" height="120" rx="${radio}" fill="${a.placa}"></rect>`,
    '  <g class="t-marca">',
    `  <g${lugar ? ` transform="${lugar}"` : ''}>`,
    franjas,
    '  </g>',
    '  </g>',
    palabra && `  <path class="t-palabra" fill="${a.palabra}" d="${palabra}"></path>`,
    producto && `  <path class="t-producto" fill="${a.producto}" d="${producto}"></path>`,
    '</svg>',
    '',
  ].filter((l) => l !== undefined).join('\n');
}

const archivos = fs.readdirSync(path.join(REPO, 'docs/marca'), { recursive: true })
  .filter((f) => f.endsWith('.svg') && !f.startsWith('redes'))
  .map((f) => path.join('docs/marca', f));
for (const f of [...archivos, 'public/assets/isotipo-turquesa.svg', 'public/assets/logo-h-blanco.svg']) {
  const ruta = path.join(REPO, f);
  fs.writeFileSync(ruta, aCentra(fs.readFileSync(ruta, 'utf8'), path.basename(f, '.svg')));
}
console.log(`${archivos.length + 2} logos en Centra`);
