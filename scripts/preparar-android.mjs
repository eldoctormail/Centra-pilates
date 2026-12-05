// Deja android/ lista para compilar contra el servidor de CENTRA_URL_APP.
// Lo corre el workflow .github/workflows/app-android.yml antes de Gradle, y se
// puede correr a mano (docs/APP-ANDROID.md):
//
//   CENTRA_URL_APP=http://192.168.68.124:3000 node scripts/preparar-android.mjs
//
// 1. `cap sync android`: copia movil/www y escribe capacitor.config.json con la
//    URL (capacitor.config.ts la lee de CENTRA_URL_APP).
// 2. La página de «Sin conexión» lleva escrita la URL de arranque por defecto
//    (movil/www/index.html, botón de reintentar). Se reescribe en la COPIA que
//    va dentro de la APK, nunca en el fichero versionado.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const URL_POR_DEFECTO = 'https://www.tentare.app/app';

if (!process.env.CENTRA_URL_APP) {
  console.warn('⚠️  Sin CENTRA_URL_APP: la app apuntará a ' + URL_POR_DEFECTO);
}
const { URL_DE_ARRANQUE } = await import(pathToFileURL(path.join(REPO, 'capacitor.config.ts')).href);

execFileSync('npx', ['cap', 'sync', 'android'], { cwd: REPO, stdio: 'inherit', env: process.env });

const pagina = path.join(REPO, 'android/app/src/main/assets/public/index.html');
const html = fs.readFileSync(pagina, 'utf8');
if (!html.includes(URL_POR_DEFECTO)) {
  throw new Error(`movil/www/index.html ya no lleva ${URL_POR_DEFECTO}: actualizá este script`);
}
fs.writeFileSync(pagina, html.split(URL_POR_DEFECTO).join(URL_DE_ARRANQUE));
console.log(`App de Android → ${URL_DE_ARRANQUE}`);
