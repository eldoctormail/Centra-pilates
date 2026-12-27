// Mercado Pago cobró una compra que no se puede entregar sola: queda un recibo «para revisar», la compra pagada y el
// pago anotado a ese recibo. Antes se respondía 500 y Mercado Pago lo reintentaba sin fin.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { SupabaseClient } from '@supabase/supabase-js';
import { procesarPago } from './procesar-pago.ts';
import { referenciaDeCompra } from './referencia.ts';
import { MONEDA } from '../moneda.ts';
import type { PagoMercadoPago } from './api.ts';

type Fila = Record<string, unknown>;
const COMPRA_ID = 'mpc_' + 'a'.repeat(32);

/** Una base mínima en memoria: `eq`, `neq`, altas, cambios y upsert. Lo demás de la cadena no filtra. */
function base(tablas: Record<string, Fila[]>) {
  const from = (tabla: string) => {
    const filas = (tablas[tabla] ??= []);
    const filtros: ((f: Fila) => boolean)[] = [];
    let cambio: Fila | null = null;
    const resolver = () => {
      const r = filas.filter(f => filtros.every(x => x(f)));
      if (cambio) r.forEach(f => Object.assign(f, cambio));
      return r;
    };
    const q = {
      select: () => q, is: () => q, order: () => q, limit: () => q, in: () => q, gt: () => q, lt: () => q,
      eq: (c: string, v: unknown) => { filtros.push(f => f[c] === v); return q; },
      neq: (c: string, v: unknown) => { filtros.push(f => f[c] !== v); return q; },
      ilike: (c: string, v: string) => { filtros.push(f => String(f[c]).toLowerCase() === v.toLowerCase()); return q; },
      update: (c: Fila) => { cambio = c; return q; },
      insert: (f: Fila) => { filas.push({ ...f }); return q; },
      upsert: (f: Fila) => {
        const ya = filas.find(x => x.payment_id === f.payment_id);
        if (ya) Object.assign(ya, f); else filas.push({ ...f });
        return Promise.resolve({ error: null });
      },
      maybeSingle: async () => ({ data: resolver()[0] ?? null, error: null }),
      then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: resolver(), error: null }).then(ok),
    };
    return q;
  };
  return { from, rpc: async () => ({ data: null, error: null }) } as unknown as SupabaseClient;
}

const pago = (id: number): PagoMercadoPago => ({
  id, status: 'approved', external_reference: referenciaDeCompra('st1', COMPRA_ID), transaction_amount: 45000, currency_id: MONEDA,
} as unknown as PagoMercadoPago);

test('menor con autorización exigida: recibo para revisar, compra pagada, y el aviso no se reintenta', async () => {
  const nacimiento = `${new Date().getFullYear() - 12}-01-01`;
  const t: Record<string, Fila[]> = {
    studios: [{ id: 'st1', politica_autorizacion_tutor: true }],
    planes_tarifa: [{ id: 'pl1', studio_id: 'st1', nombre: 'Pack 4', precio: 45000, tipo: 'BONO', sesiones: 4, validez_dias: 30 }],
    compras_mercadopago: [{
      id: COMPRA_ID, studio_id: 'st1', plan_id: 'pl1', socio_id: null, email: 'ana@example.com', nombre: 'Ana Pérez', es_invitada: true,
      importe_plan: 45000, matricula: 0, moneda: MONEDA, estado: 'abierta', payment_id: null, datos_adicionales: { fechaNacimiento: nacimiento },
    }],
  };
  const admin = base(t);

  const r = await procesarPago(admin, pago(1));
  assert.equal(r.status, 200);
  assert.equal(r.cuerpo.entregado, false);
  assert.deepEqual([t.socios?.length ?? 0, t.suscripciones?.length ?? 0, t.recibos.length], [0, 0, 1]);
  assert.match(String(t.recibos[0].concepto), /REVISAR.*reembolsar en Mercado Pago/);
  assert.equal(t.recibos[0].importe, 45000);
  assert.deepEqual([t.compras_mercadopago[0].estado, t.compras_mercadopago[0].payment_id], ['pagada', '1']);
  assert.deepEqual([t.pagos_mercadopago[0].desenlace, t.pagos_mercadopago[0].recibo_id], ['aplicado', t.recibos[0].id]);

  // La reentrega no repite nada, y OTRO pago de la misma compra se marca como cobro de más.
  assert.equal((await procesarPago(admin, pago(1))).cuerpo.yaAplicado, true);
  const otro = await procesarPago(admin, pago(2));
  assert.equal(otro.cuerpo.aplicado, false);
  assert.equal(t.pagos_mercadopago[1].desenlace, 'no_aplicable');
  assert.equal(t.recibos.length, 1);
});
