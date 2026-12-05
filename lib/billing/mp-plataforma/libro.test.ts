import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  eventosDelCambio, facturaDelCobro, incidentesDeFacturasMp, movimientoDelLibro, mrrCentsMp, suscripcionDelLibro,
} from './libro.ts';
import type { FilaEstudio, PagoAutorizado, Preapproval } from './reglas.ts';

const ahora = new Date('2026-12-05T15:00:00Z');
const fila = (o: Partial<FilaEstudio> = {}): FilaEstudio => ({
  id: 'est1', plan: 'BASE', subscription_status: 'trialing', subscription_id: null, current_period_end: null, ...o,
});
const pre = (importe: number, frecuencia = 1): Preapproval => ({
  id: 'abc123', status: 'authorized', auto_recurring: { transaction_amount: importe, currency_id: 'ARS', frequency: frecuencia, frequency_type: 'months' },
});

test('mrr: mensual tal cual y anual entre 12', () => {
  assert.equal(mrrCentsMp(pre(29000)), 2_900_000);
  assert.equal(mrrCentsMp(pre(120000, 12)), 1_000_000);
  assert.equal(mrrCentsMp(null), null);
});

test('alta: de prueba a pagando', () => {
  const ev = eventosDelCambio({
    tabla: 'studios', antes: fila(), cambios: { subscription_status: 'active', subscription_id: 'mp:abc123', plan: 'BASE' },
    pre: pre(29000), mrrAntesCents: null, ahora,
  });
  assert.equal(ev.length, 1);
  assert.equal(ev[0].tipo, 'ALTA');
  assert.equal(ev[0].stripe_event_id, 'mp-alta:mp:abc123');
  assert.equal(ev[0].subscription_id, suscripcionDelLibro('studios', 'est1'));
  assert.equal(ev[0].mrr_lista_despues_cents, 2_900_000);
  assert.equal(ev[0].studio_id, 'est1');
  assert.equal(ev[0].cadena_id, null);
});

test('baja: de pagando a cancelada guarda lo que se perdió', () => {
  const ev = eventosDelCambio({
    tabla: 'cadenas', antes: fila({ subscription_status: 'active', subscription_id: 'mp:abc123', plan: 'CADENA' }),
    cambios: { subscription_status: 'canceled' }, pre: null, mrrAntesCents: 5_000_000, ahora,
  });
  assert.equal(ev.length, 1);
  assert.equal(ev[0].tipo, 'CANCELADA');
  assert.equal(ev[0].mrr_lista_despues_cents, 5_000_000);
  assert.equal(ev[0].cadena_id, 'est1');
  assert.equal(ev[0].studio_id, null);
});

test('cambio de plan: misma suscripción del libro, con dirección', () => {
  const ev = eventosDelCambio({
    tabla: 'studios', antes: fila({ subscription_status: 'active', subscription_id: 'mp:viejo', plan: 'BASE' }),
    cambios: { subscription_status: 'active', subscription_id: 'mp:abc123', plan: 'ESTUDIO' },
    pre: pre(79000), mrrAntesCents: 2_900_000, ahora,
  });
  assert.equal(ev.length, 1);
  assert.equal(ev[0].tipo, 'CAMBIO_PLAN');
  assert.equal(ev[0].detalle.direccion, 'UPGRADE');
  assert.equal(ev[0].mrr_lista_antes_cents, 2_900_000);
  assert.equal(ev[0].mrr_lista_despues_cents, 7_900_000);
});

test('sin cambio de plan ni de importe (renovación, impago): nada', () => {
  const antes = fila({ subscription_status: 'active', subscription_id: 'mp:abc123', plan: 'BASE' });
  assert.deepEqual(eventosDelCambio({ tabla: 'studios', antes, cambios: { current_period_end: '2027-01-05' }, pre: pre(29000), mrrAntesCents: 2_900_000, ahora }), []);
  assert.deepEqual(eventosDelCambio({ tabla: 'studios', antes, cambios: { subscription_status: 'past_due' }, pre: pre(29000), mrrAntesCents: 2_900_000, ahora }), []);
});

const pago = (o: Partial<PagoAutorizado> & Record<string, unknown>): PagoAutorizado =>
  ({ id: 777, preapproval_id: 'abc123', status: 'processed', transaction_amount: 29000, ...o }) as PagoAutorizado;

test('factura: cobro aprobado = pagada', () => {
  const f = facturaDelCobro({ tabla: 'studios', id: 'est1', pago: pago({ payment: { status: 'approved' } }), pre: pre(29000), ahora });
  assert.ok(f);
  assert.equal(f.stripe_invoice_id, 'mp-pago:777');
  assert.equal(f.estado, 'paid');
  assert.equal(f.pagado_cents, 2_900_000);
  assert.equal(f.moneda, 'ars');
  assert.equal(f.intentos, 0);
});

test('factura: rechazado = abierta con un intento; abandonado = incobrable; programado = nada', () => {
  const r = facturaDelCobro({ tabla: 'studios', id: 'est1', pago: pago({ status: 'recycling', payment: { status: 'rejected' } }), pre: null, ahora });
  assert.equal(r?.estado, 'open');
  assert.equal(r?.intentos, 1);
  assert.equal(r?.pagado_cents, 0);
  const c = facturaDelCobro({ tabla: 'studios', id: 'est1', pago: pago({ status: 'cancelled', payment: { status: 'rejected' } }), pre: null, ahora });
  assert.equal(c?.estado, 'uncollectible');
  assert.equal(facturaDelCobro({ tabla: 'studios', id: 'est1', pago: pago({ status: 'scheduled' }), pre: null, ahora }), null);
});

test('incidentes: abierta = sin resolver; pagada tras fallar = recuperado; sin fallos = nada', () => {
  const inc = incidentesDeFacturasMp([
    { stripe_invoice_id: 'mp-pago:1', estado: 'open', total_cents: 100, intentos: 2, creada_en: '2026-12-01T00:00:00Z', pagada_en: null },
    { stripe_invoice_id: 'mp-pago:2', estado: 'paid', total_cents: 100, intentos: 1, creada_en: '2026-12-01T00:00:00Z', pagada_en: '2026-12-03T00:00:00Z' },
    { stripe_invoice_id: 'mp-pago:3', estado: 'paid', total_cents: 100, intentos: 0, creada_en: '2026-12-01T00:00:00Z', pagada_en: '2026-12-01T00:00:00Z' },
    { stripe_invoice_id: 'in_stripe', estado: 'open', total_cents: 100, intentos: 3, creada_en: '2026-12-01T00:00:00Z', pagada_en: null },
  ]);
  assert.deepEqual(inc.map((i) => i.estado), ['ABIERTO', 'RECUPERADO']);
});

test('movimiento: altas y bajas de 30 días, solo las de Mercado Pago', () => {
  const m = movimientoDelLibro([
    { tipo: 'ALTA', subscription_id: 'mp-estudio:a', mrr_lista_despues_cents: 2_900_000, ocurrido_en: '2026-12-01T00:00:00Z' },
    { tipo: 'CANCELADA', subscription_id: 'mp-estudio:b', mrr_lista_despues_cents: 7_900_000, ocurrido_en: '2026-11-20T00:00:00Z' },
    { tipo: 'ALTA', subscription_id: 'mp-estudio:c', mrr_lista_despues_cents: 100, ocurrido_en: '2026-09-01T00:00:00Z' },
    { tipo: 'ALTA', subscription_id: 'sub_stripe', mrr_lista_despues_cents: 100, ocurrido_en: '2026-12-01T00:00:00Z' },
  ], ahora);
  assert.deepEqual(m, { altas: 1, bajas: 1, eurosAltas: 29000, eurosBajas: 79000 });
});
