#!/usr/bin/env node
// Las fotos de las miniaturas para compartir (lib/og-image.tsx): 630×630 en JPG, porque el generador de Next no pinta WebP ni AVIF.
//   node scripts/miniaturas-compartir.mjs
// Salen de las portadas ya publicadas (public/producto/portadas/); se rehacen cuando cambie una de ellas.
import { mkdirSync, readdirSync } from 'node:fs';
import sharp from 'sharp';

const ORIGEN = 'public/producto/portadas';
const SALIDA = 'public/compartir';
mkdirSync(SALIDA, { recursive: true });
// Los renders (sin medidas en el nombre) van sobre su gris; las fotos ya son cuadradas.
const ficheros = readdirSync(ORIGEN).filter((f) => f.endsWith('-900.webp') || !/-\d+\.(webp|avif)$/.test(f));
await Promise.all(ficheros.map(async (f) => {
  const nombre = f.replace(/(-900)?\.webp$/, '');
  const objeto = !f.endsWith('-900.webp');
  const img = objeto
    ? sharp({ create: { width: 630, height: 630, channels: 3, background: '#f1f1f1' } }).composite([{ input: await sharp(`${ORIGEN}/${f}`).resize(520, 520, { fit: 'inside' }).toBuffer() }])
    : sharp(`${ORIGEN}/${f}`).keepXmp().resize(630, 630);
  await img.jpeg({ quality: 76, mozjpeg: true }).toFile(`${SALIDA}/${nombre}.jpg`);
}));
console.log('✓', ficheros.length, 'fotos en', SALIDA);

// La miniatura de la portada (app/page.tsx): fondo claro, el logo de Centra y el panel asomando. Sin logos de estudios: los que
// enseña el original son clientes suyos, no de Centra.
const { ImageResponse } = await import('next/dist/compiled/@vercel/og/index.node.js');
const caja = (style, ...children) => ({ type: 'div', props: { style: { display: 'flex', flexShrink: 0, ...style }, children } });
const imagen = (src, width, height, style = {}) => ({ type: 'img', props: { src, width, height, style: { flexShrink: 0, ...style } } });
const panel = await sharp('public/landing-nueva/informes-ingresos-ocupacion-software-estudio-pilates-1800.webp').jpeg({ quality: 92 }).toBuffer();
const logo = await sharp('public/logo-horizontal.png').trim().png().toBuffer({ resolveWithObject: true });
const ALTO_LOGO = 104;
const portada = new ImageResponse(
  caja({ width: '100%', height: '100%', flexDirection: 'column', alignItems: 'center', background: '#f3f4f2', overflow: 'hidden' },
    imagen(`data:image/png;base64,${logo.data.toString('base64')}`, Math.round(ALTO_LOGO * logo.info.width / logo.info.height), ALTO_LOGO, { marginTop: 44 }),
    caja({ marginTop: 40, borderRadius: 18, overflow: 'hidden', boxShadow: '0 18px 60px rgba(11, 26, 18, .20)' }, imagen(`data:image/jpeg;base64,${panel.toString('base64')}`, 1000, 622)),
  ), { width: 1200, height: 630 });
await sharp(Buffer.from(await portada.arrayBuffer())).jpeg({ quality: 88, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(`${SALIDA}/software-gestion-estudios-pilates-yoga-barre.jpg`);
console.log('✓ miniatura de la portada');
