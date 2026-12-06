// Íconos y pantalla de carga de la app de Android con el isotipo de Centra
// (movil/marca/isotipo-centra.png, el de project-files/marca). Los PNG que
// escribe se versionan en android/: se corre a mano solo si cambia la marca.
//
//   node scripts/iconos-android.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ISOTIPO = path.join(REPO, 'movil/marca/isotipo-centra.png');
const RES = path.join(REPO, 'android/app/src/main/res');
// El crema de public/icon-512.png, para que el ícono sea el mismo que el de la web.
export const FONDO = '#FBF6EE';
const fondo = { r: 251, g: 246, b: 238, alpha: 1 };

const DENSIDADES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

/** El isotipo centrado en un lienzo cuadrado de `lado`, ocupando `proporcion` del alto. */
async function isotipoEn(lado, proporcion, conFondo) {
  const alto = Math.round(lado * proporcion);
  const dibujo = await sharp(ISOTIPO).trim().resize({ height: alto, width: alto, fit: 'inside' }).png().toBuffer();
  return sharp({ create: { width: lado, height: lado, channels: 4, background: conFondo ? fondo : { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: dibujo, gravity: 'centre' }]);
}

for (const [dpi, f] of Object.entries(DENSIDADES)) {
  const dir = path.join(RES, `mipmap-${dpi}`);
  const lado = Math.round(48 * f);
  // Ícono clásico (Android < 8): cuadrado con esquinas, y redondo.
  const cuadrado = await (await isotipoEn(lado, 0.72, true)).png().toBuffer();
  const r = Math.round(lado * 0.18);
  const esquinas = Buffer.from(`<svg width="${lado}" height="${lado}"><rect width="${lado}" height="${lado}" rx="${r}" ry="${r}"/></svg>`);
  await sharp(cuadrado).composite([{ input: esquinas, blend: 'dest-in' }]).png().toFile(path.join(dir, 'ic_launcher.png'));
  const circulo = Buffer.from(`<svg width="${lado}" height="${lado}"><circle cx="${lado / 2}" cy="${lado / 2}" r="${lado / 2}"/></svg>`);
  await sharp(cuadrado).composite([{ input: circulo, blend: 'dest-in' }]).png().toFile(path.join(dir, 'ic_launcher_round.png'));
  // Ícono adaptable (Android 8+): 108 dp, con el dibujo dentro de la zona segura (66 dp).
  await (await isotipoEn(Math.round(108 * f), 0.5, false)).png().toFile(path.join(dir, 'ic_launcher_foreground.png'));
}

// Pantalla de carga: el isotipo pequeño en el centro, sobre el crema.
const SPLASH = {
  'drawable': [480, 320],
  'drawable-port-mdpi': [320, 480], 'drawable-port-hdpi': [480, 800], 'drawable-port-xhdpi': [720, 1280],
  'drawable-port-xxhdpi': [960, 1600], 'drawable-port-xxxhdpi': [1280, 1920],
  'drawable-land-mdpi': [480, 320], 'drawable-land-hdpi': [800, 480], 'drawable-land-xhdpi': [1280, 720],
  'drawable-land-xxhdpi': [1600, 960], 'drawable-land-xxxhdpi': [1920, 1280],
};
for (const [dir, [ancho, alto]] of Object.entries(SPLASH)) {
  const lado = Math.round(Math.min(ancho, alto) * 0.35);
  const dibujo = await sharp(ISOTIPO).trim().resize({ width: lado, height: lado, fit: 'inside' }).png().toBuffer();
  await sharp({ create: { width: ancho, height: alto, channels: 4, background: fondo } })
    .composite([{ input: dibujo, gravity: 'centre' }])
    .png()
    .toFile(path.join(RES, dir, 'splash.png'));
}
// Ícono de los avisos (barra de estado): la silueta del isotipo en blanco, 24 dp.
for (const [dpi, f] of Object.entries(DENSIDADES)) {
  const lado = Math.round(24 * f);
  const dibujo = await sharp(ISOTIPO).trim().resize({ width: Math.round(lado * 0.9), height: Math.round(lado * 0.9), fit: 'inside' })
    .ensureAlpha().extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
  const blanco = await sharp({ create: { width: dibujo.info.width, height: dibujo.info.height, channels: 3, background: '#FFFFFF' } })
    .joinChannel(dibujo.data, { raw: { width: dibujo.info.width, height: dibujo.info.height, channels: 1 } })
    .png().toBuffer();
  const dir = path.join(RES, `drawable-${dpi}`);
  fs.mkdirSync(dir, { recursive: true });
  await sharp({ create: { width: lado, height: lado, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: blanco, gravity: 'centre' }])
    .png().toFile(path.join(dir, 'ic_stat_centra.png'));
}
console.log('Íconos y pantalla de carga de Android generados.');
