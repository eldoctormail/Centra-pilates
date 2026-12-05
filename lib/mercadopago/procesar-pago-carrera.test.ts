import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { SupabaseClient } from '@supabase/supabase-js';
import { loAplicoOtroProceso } from './procesar-pago.ts';

// El aviso de Mercado Pago y el conciliador procesan el mismo pago a la vez: el que llega segundo encuentra el recibo
// ya cobrado. Solo es un cobro de más si ESTE pago no quedó aplicado por el otro.
function adminCon(lecturas: (string | null)[]): SupabaseClient {
  let i = 0;
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => {
            const d = lecturas[Math.min(i++, lecturas.length - 1)];
            return { data: d ? { desenlace: d } : null, error: null };
          },
        }),
      }),
    }),
  } as unknown as SupabaseClient;
}

test('loAplicoOtroProceso: sí si el otro ya lo anotó como aplicado', async () => {
  assert.equal(await loAplicoOtroProceso(adminCon(['aplicado']), 1, 0), true);
  assert.equal(await loAplicoOtroProceso(adminCon(['ya_estaba']), 1, 0), true);
});

test('loAplicoOtroProceso: esperá un poco a que el otro termine de anotar', async () => {
  assert.equal(await loAplicoOtroProceso(adminCon([null, 'aplicado']), 1, 0), true);
});

test('loAplicoOtroProceso: no si nadie lo aplicó (es un cobro de más de verdad)', async () => {
  assert.equal(await loAplicoOtroProceso(adminCon([null, null]), 1, 0), false);
  assert.equal(await loAplicoOtroProceso(adminCon(['pendiente', 'no_aplicable']), 1, 0), false);
});
