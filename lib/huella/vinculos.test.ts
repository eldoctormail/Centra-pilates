// Una clienta puede tener un ID distinto en cada lector de huellas (revisión del 14-dic-2026): cada lector ZKTeco
// numera a sus usuarios por su cuenta, y con dos lectores la misma alumna puede ser el 7 en uno y el 12 en el otro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const raiz = join(import.meta.dirname, '../..');
const ruta = readFileSync(join(raiz, 'app/api/huella/vinculos/route.ts'), 'utf8');
const migracion = readFileSync(join(raiz, 'supabase/migrations/20261214141000_huella_varios_id_por_clienta.sql'), 'utf8');

test('vincular un ID no borra el que la clienta ya tiene en otro lector', () => {
  assert.doesNotMatch(ruta, /\.eq\('socio_id', body\.socioId\)\.neq\('pin', pin\)/);
  assert.doesNotMatch(ruta, /from\('huella_vinculos'\)\.delete\(\)\s*\.eq\('studio_id', sesion\.studioId\)\.eq\('socio_id'/);
});

test('la base deja varios ID por clienta y el ID sigue siendo único en el estudio', () => {
  assert.match(migracion, /drop constraint if exists huella_vinculos_una_por_clienta/);
  assert.doesNotMatch(migracion, /primary key/i);
  // El choque de ID con otra clienta se sigue contestando (409).
  assert.match(ruta, /ya es de otro cliente/);
});
