// `crypto.randomUUID()` solo existe en contexto seguro (HTTPS o localhost). Un
// servidor propio servido por HTTP en la red de casa (este fork, y la APK de
// prueba de Android) lo deja en `undefined`, y el alta de la alumna fallaba sin
// llegar a pedirse (7-dic-2026). En el navegador va `uuidV4()` de lib/utils.ts,
// o una comprobación de que existe antes de usarlo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (n === 'node_modules' || n.startsWith('.')) return [];
    return statSync(p).isDirectory() ? archivos(p) : /\.tsx?$/.test(n) && !/\.test\.tsx?$/.test(n) ? [p] : [];
  });
}

test('ningún componente de cliente llama a crypto.randomUUID() sin comprobarlo', () => {
  const malos = ['app', 'components', 'lib'].flatMap(archivos).filter((p) => {
    const t = readFileSync(p, 'utf8');
    if (!/^['"]use client['"]/m.test(t)) return false;
    return t.split('\n').some((l) => /crypto\.randomUUID\(\)/.test(l) && !/randomUUID['"]? in crypto|typeof crypto\.randomUUID/.test(l) && !/^\s*(\/\/|\*)/.test(l));
  });
  assert.deepEqual(malos, []);
});
