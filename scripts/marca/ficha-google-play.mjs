// Las cinco imágenes de la ficha de la app Centra en Google Play (también las enseña la home, sección «Tu estudio,
// en su celular»). Diseño propio de Centra: fondo crema, los colores de la figura del logo y las pantallas REALES
// de la app de la alumna, sacadas de e2e/landing-capturas.spec.ts con el estudio de muestra («Estudio Alma»).
//
//   1. Capturas crudas (ver la cabecera de scripts/capturas-landing.mjs), con la marca de Centra:
//        TZ=America/Argentina/Buenos_Aires CAPTURAS_IMPORTE=45000 E2E_COLOR_PRIMARIO=#58481C \
//        E2E_PORTADA_URL=/landing/fotos/sala-pilates-reformers-madera-cierre-1280.webp \
//        CAPTURAS_LANDING=<carpeta> E2E_PORT=3219 npx playwright test e2e/landing-capturas.spec.ts --project=chromium --workers=1
//   2. node scripts/marca/ficha-google-play.mjs <carpeta>
//
// Deja public/landing/google-play/<n>-480.webp y -720.webp (y los PNG de 1080 px para subir a Play Console en
// <carpeta>/google-play/). En la nube, Chromium está en /opt/pw-browsers/chromium (CHROMIUM_PATH lo pisa).
import { chromium } from 'playwright';
import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const CRUDO = process.argv[2];
if (!CRUDO) { console.error('Uso: node scripts/marca/ficha-google-play.mjs <carpeta con las capturas crudas>'); process.exit(1); }
const RAIZ = new URL('../../', import.meta.url).pathname;
const SALIDA = join(RAIZ, 'public/landing/google-play');
const PLAY = join(CRUDO, 'google-play');
const archivo = (p) => pathToFileURL(join(RAIZ, p)).href;
const crudo = (n) => pathToFileURL(join(CRUDO, `${n}.png`)).href;
const isotipo = await readFile(join(RAIZ, 'docs/marca-centra/icono-app/tentare-icono-oscuro.svg'), 'utf8');

const C = { crema: '#FBF6EE', tinta: '#3B3020', oliva: '#58481C', naranja: '#E67C36', agua: '#80B29E', bordo: '#883426', olivaClaro: '#88863E' };

const telefono = (src, { giro = 0, x = 0, y = 0, ancho = 470 } = {}) => `
  <div class="tel" style="width:${ancho}px; transform: translate(${x}px, ${y}px) rotate(${giro}deg)">
    <div class="isla"></div><img src="${src}" alt="">
  </div>`;

const ficha = (cuerpo, { arriba, abajo }) => `
  <div class="lienzo">
    <div class="mancha m1"></div><div class="mancha m2"></div><div class="mancha m3"></div>
    <svg class="trazo" viewBox="0 0 720 1565" preserveAspectRatio="none"><path d="M-40 560 C 180 420, 300 700, 520 520 S 760 380, 780 470" /></svg>
    <h1>${arriba}<br><em>${abajo}</em></h1>
    ${cuerpo}
    <div class="firma">${isotipo}<span>centra</span></div>
  </div>`;

const tarjeta = (html, estilo) => `<div class="tarjeta" style="${estilo}">${html}</div>`;

const mosaico = [
  ['foto', 'Clases', archivo('public/landing/fotos/sala-pilates-reformers-madera-cierre-1280.webp')],
  ['foto', 'Reservas', archivo('public/landing/fotos/alumna-sonriente-caja-reformer-estudio-pilates-heroe-1280.webp')],
  ['color', 'Packs', C.naranja, '<rect x="8" y="16" width="48" height="34" rx="8"/><path d="M8 28h48"/><path d="M18 40h12"/>'],
  ['foto', 'Comunidad', archivo('public/landing/fotos/sala-pilates-espejos-arco-anoche-840.webp')],
  ['color', 'Créditos', C.agua, '<circle cx="32" cy="32" r="22"/><text x="32" y="41.5" text-anchor="middle" font-size="27" font-weight="700" stroke="none" fill="#FBF6EE" font-family="Inter, sans-serif">$</text>'],
  ['color', 'Mensajes', C.bordo, '<path d="M10 14h44v28H28l-12 10V42h-6z"/>'],
].map(([tipo, nombre, v, icono]) => tipo === 'foto'
  ? `<div class="baldosa" style="background-image:url('${v}')"><span>${nombre}</span></div>`
  : `<div class="baldosa plana" style="background:${v}"><svg viewBox="0 0 64 64">${icono}</svg><span>${nombre}</span></div>`).join('');

const FICHAS = {
  '1-reserva': ficha(
    telefono(crudo('app-horario-manana'), { giro: -5, x: 150, y: 470 }) +
      tarjeta(`<b>24 h</b><small>reservá cuando quieras</small>`, `left:52px; top:1240px; background:${C.oliva}; color:${C.crema}`),
    { arriba: 'Reservá', abajo: 'tus clases' }),
  '2-lugar': ficha(
    telefono(crudo('app-elegir-reformer-4'), { x: 125, y: 440 }) +
      tarjeta(`<small>Reformer Flow · mañana</small><b>Lugar 4</b><small>junto al espejo</small>`, `right:40px; top:600px; background:${C.naranja}; color:#fff`),
    { arriba: 'Elegí', abajo: 'tu lugar' }),
  '3-todo': ficha(`<div class="mosaico">${mosaico}</div>`, { arriba: 'Todo', abajo: 'en un lugar' }),
  '4-reservas': ficha(
    telefono(crudo('app-mis-reservas'), { giro: 4, x: 125, y: 470 }) +
      tarjeta(`<small class="eti">N.º 2 en la lista de espera</small><b>Reformer de tarde</b><small>Mié · 18:00 · Sala Norte</small>`, `left:40px; top:1150px; background:#fff; color:${C.tinta}`),
    { arriba: 'Gestioná', abajo: 'tus reservas' }),
  '5-pack': ficha(
    telefono(crudo('app-plan-al-dia'), { giro: -4, x: 125, y: 470 }) +
      tarjeta(`<b>6 <span>de 10</span></b><small>sesiones de tu pack</small>`, `right:40px; top:1180px; background:${C.agua}; color:${C.tinta}`),
    { arriba: 'Controlá', abajo: 'tu pack' }),
};

const CSS = `
  * { box-sizing: border-box; margin: 0; }
  body { width: 720px; height: 1565px; font-family: 'Inter Display', Inter, sans-serif; }
  .lienzo { position: relative; width: 720px; height: 1565px; overflow: hidden; background: ${C.crema}; }
  .mancha { position: absolute; border-radius: 50%; filter: blur(70px); opacity: .55; }
  .m1 { width: 520px; height: 520px; background: ${C.naranja}; top: -180px; right: -200px; opacity: .35; }
  .m2 { width: 560px; height: 560px; background: ${C.agua}; bottom: 80px; left: -260px; opacity: .45; }
  .m3 { width: 420px; height: 420px; background: ${C.olivaClaro}; bottom: -160px; right: -120px; opacity: .35; }
  .trazo { position: absolute; inset: 0; width: 100%; height: 100%; }
  .trazo path { fill: none; stroke: ${C.naranja}; stroke-width: 5; stroke-linecap: round; opacity: .55; }
  h1 { position: relative; padding: 120px 48px 0; text-align: center; font-size: 96px; line-height: 1; letter-spacing: -.035em; font-weight: 700; color: ${C.tinta}; }
  h1 em { font-style: normal; color: ${C.oliva}; }
  .tel { position: absolute; left: 0; top: 0; padding: 14px; border-radius: 70px; background: #241c12; box-shadow: 0 40px 80px rgba(59,48,32,.28); }
  .tel img { display: block; width: 100%; border-radius: 56px; }
  .isla { position: absolute; top: 30px; left: 50%; width: 120px; height: 34px; margin-left: -60px; border-radius: 20px; background: #241c12; z-index: 1; }
  .tarjeta { position: absolute; z-index: 2; padding: 26px 30px; border-radius: 30px; box-shadow: 0 24px 48px rgba(59,48,32,.22); display: flex; flex-direction: column; gap: 6px; max-width: 360px; }
  .tarjeta b { font-size: 52px; line-height: 1; letter-spacing: -.03em; }
  .tarjeta b span { font-size: 26px; font-weight: 500; }
  .tarjeta small { font-size: 24px; line-height: 1.25; opacity: .9; }
  .tarjeta .eti { font-size: 18px; letter-spacing: .08em; text-transform: uppercase; font-weight: 700; color: ${C.naranja}; opacity: 1; }
  .mosaico { position: relative; display: grid; grid-template-columns: 1fr 1fr; gap: 22px; padding: 90px 44px 0; }
  .baldosa { position: relative; height: 330px; border-radius: 34px; background-size: cover; background-position: center; overflow: hidden; box-shadow: 0 18px 36px rgba(59,48,32,.18); }
  .baldosa::after { content: ''; position: absolute; inset: 0; background: linear-gradient(transparent 50%, rgba(36,28,18,.65)); }
  .baldosa.plana::after { display: none; }
  .baldosa svg { position: absolute; top: 70px; left: 50%; width: 120px; margin-left: -60px; fill: none; stroke: ${C.crema}; stroke-width: 3.5; stroke-linecap: round; stroke-linejoin: round; }
  .baldosa span { position: absolute; z-index: 1; left: 26px; bottom: 22px; font-size: 34px; font-weight: 700; color: ${C.crema}; letter-spacing: -.02em; }
  .firma { position: absolute; z-index: 3; left: 0; right: 0; bottom: 44px; display: flex; justify-content: center; align-items: center; gap: 14px; }
  .firma svg { width: 56px; height: 56px; }
  .firma span { font-size: 40px; font-weight: 600; letter-spacing: -.02em; color: ${C.tinta}; }
`;

for (const n of ['app-horario-manana', 'app-elegir-reformer-4', 'app-mis-reservas', 'app-plan-al-dia']) {
  if (!existsSync(join(CRUDO, `${n}.png`))) { console.error(`Falta ${n}.png en ${CRUDO}`); process.exit(1); }
}
await mkdir(SALIDA, { recursive: true });
await mkdir(PLAY, { recursive: true });
const navegador = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined) });
const pagina = await navegador.newPage({ viewport: { width: 720, height: 1565 }, deviceScaleFactor: 1.5 });
for (const [nombre, html] of Object.entries(FICHAS)) {
  // Desde un archivo (no setContent): una página about:blank no puede cargar imágenes file://.
  const htmlArchivo = join(PLAY, `${nombre}.html`);
  await writeFile(htmlArchivo, `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${html}</body></html>`);
  await pagina.goto(pathToFileURL(htmlArchivo).href, { waitUntil: 'load' });
  await pagina.waitForTimeout(300);
  const png = await pagina.screenshot({ type: 'png' });
  await writeFile(join(PLAY, `${nombre}-1080.png`), png);
  for (const ancho of [480, 720]) {
    const webp = await sharp(png).resize({ width: ancho }).webp({ quality: 80 }).toBuffer();
    await writeFile(join(SALIDA, `${nombre}-${ancho}.webp`), webp);
    console.log(`${nombre}-${ancho}: ${Math.round(webp.length / 1024)} KB`);
  }
}
await navegador.close();
