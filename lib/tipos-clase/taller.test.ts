import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cubrePorLista, cubreEnCompra, esTipoTaller, PREFIJO_TIPO_TALLER } from './taller.ts';
import { planCubreTipoClase } from '../bono-logic.ts';
import { cubreTipo } from '../student/bono-cubre.ts';
import { planCubreTipo } from '../reserva-planes-comprables.ts';
import { pruebaCubreTipo } from '../billing/clase-prueba.ts';

const TALLER = `${PREFIJO_TIPO_TALLER}abc`;

test('esTipoTaller: solo el prefijo tll-', () => {
  assert.equal(esTipoTaller(TALLER), true);
  assert.equal(esTipoTaller('tc-abc'), false);
  assert.equal(esTipoTaller(null), false);
  assert.equal(esTipoTaller(undefined), false);
});

test('cubrePorLista: un plan general cubre todo menos un taller', () => {
  assert.equal(cubrePorLista([], 'tc-1'), true);
  assert.equal(cubrePorLista(undefined, 'tc-1'), true);
  assert.equal(cubrePorLista([], TALLER), false);
  assert.equal(cubrePorLista(undefined, TALLER), false);
});

test('cubrePorLista: el taller solo lo cubre un plan que lo nombra', () => {
  assert.equal(cubrePorLista([TALLER], TALLER), true);
  assert.equal(cubrePorLista(['tc-1'], TALLER), false);
  assert.equal(cubrePorLista([TALLER], 'tc-1'), false);
});

test('cubrePorLista: sin clase delante se responde por el plan', () => {
  assert.equal(cubrePorLista([], null), true);
  assert.equal(cubrePorLista(['tc-1'], null), true);
});

test('cubreEnCompra: no se cobra un plan general para un taller', () => {
  assert.equal(cubreEnCompra([], TALLER), false);
  assert.equal(cubreEnCompra([TALLER], TALLER), true);
  assert.equal(cubreEnCompra([], 'tc-1'), true);
  assert.equal(cubreEnCompra(['tc-1'], null), false);
});

test('todas las copias de la regla dicen lo mismo con un taller', () => {
  for (const tipos of [[], [TALLER], ['tc-1'], [TALLER, 'tc-1']]) {
    for (const tipo of [TALLER, 'tc-1', 'tc-2']) {
      const esperado = cubrePorLista(tipos, tipo);
      assert.equal(planCubreTipoClase({ tiposClaseIds: tipos }, tipo), esperado, `bono-logic ${tipos} ${tipo}`);
      assert.equal(cubreTipo({ tiposClaseIds: tipos }, tipo), esperado, `bono-cubre ${tipos} ${tipo}`);
      assert.equal(planCubreTipo({ tiposClaseIds: tipos } as never, tipo), esperado, `comprables ${tipos} ${tipo}`);
      assert.equal(pruebaCubreTipo({ tiposClaseIds: tipos }, tipo), esperado, `prueba ${tipos} ${tipo}`);
    }
  }
});

test('el prefijo es el mismo en SQL y en la copia sin imports', () => {
  const sql = readFileSync(new URL('../../supabase/migrations/20261207120000_talleres_con_entrada.sql', import.meta.url), 'utf8');
  assert.match(sql, new RegExp(`like '${PREFIJO_TIPO_TALLER}%'`));
  const bonoCubre = readFileSync(new URL('../student/bono-cubre.ts', import.meta.url), 'utf8');
  assert.ok(bonoCubre.includes(`startsWith('${PREFIJO_TIPO_TALLER}')`));
});

test('los checkouts comprueban la cobertura con cubreEnCompra', () => {
  for (const f of ['../mercadopago/compra-plan-servidor.ts', '../../app/api/public/checkout-embebido/route.ts', '../../app/api/stripe/checkout/route.ts']) {
    const src = readFileSync(new URL(f, import.meta.url), 'utf8');
    assert.ok(src.includes('cubreEnCompra('), f);
    assert.ok(!/tiposDelPlan\.length > 0 && !tiposDelPlan\.some/.test(src), `${f} volvió a la regla vieja`);
  }
});
