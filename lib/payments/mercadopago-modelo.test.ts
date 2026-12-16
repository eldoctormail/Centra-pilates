import { test } from "node:test";
import assert from "node:assert/strict";
import { aTransaccion, comisionMp, estadoMp, etiquetaMedio, resumirMp, sePuedeDevolver, type PagoMpPanel } from "./mercadopago-modelo.ts";

const base: PagoMpPanel = {
  id: 123,
  status: "approved",
  transaction_amount: 45000,
  date_approved: "2026-12-10T15:00:00.000-03:00",
  money_release_date: "2026-12-24T15:00:00.000-03:00",
  money_release_status: "pending",
  payment_type_id: "credit_card",
  payment_method_id: "visa",
  installments: 3,
  fee_details: [{ type: "mercadopago_fee", amount: 2925.5, fee_payer: "collector" }],
  transaction_details: { net_received_amount: 42074.5 },
};

test("estados de Mercado Pago a estados del panel", () => {
  assert.equal(estadoMp(base), "aprobado");
  assert.equal(estadoMp({ ...base, transaction_amount_refunded: 1000 }), "devuelto_parcial");
  assert.equal(estadoMp({ ...base, status: "refunded" }), "devuelto");
  assert.equal(estadoMp({ ...base, status: "charged_back" }), "contracargo");
  assert.equal(estadoMp({ ...base, status: "in_process" }), "pendiente");
  assert.equal(estadoMp({ ...base, status: "rejected" }), "rechazado");
});

test("comisión: solo la que paga el estudio; sin detalle, importe menos neto", () => {
  assert.equal(comisionMp(base), 2925.5);
  assert.equal(comisionMp({ ...base, fee_details: [{ amount: 100, fee_payer: "payer" }, { amount: 50, fee_payer: "collector" }] }), 50);
  assert.equal(comisionMp({ ...base, fee_details: [] }), 2925.5);
  assert.equal(comisionMp({ ...base, fee_details: null, transaction_details: null }), 0);
});

test("una transacción aprobada trae neto, liberación y recibo", () => {
  const t = aTransaccion(base, { reciboId: "rec-1", clienta: "Ana Pérez" }, new Date("2026-12-16T12:00:00Z"));
  assert.equal(t.id, "123");
  assert.equal(t.neto, 42074.5);
  assert.equal(t.medio, "Tarjeta de crédito · VISA");
  assert.equal(t.cuotas, 3);
  assert.equal(t.liberacion, base.money_release_date);
  assert.equal(t.liberado, false);
  assert.equal(sePuedeDevolver(t), true);
  assert.equal(sePuedeDevolver(aTransaccion(base)), false, "sin recibo no se devuelve desde Centra");
});

test("un pago rechazado no suma comisión ni neto", () => {
  const t = aTransaccion({ ...base, status: "rejected" });
  assert.equal(t.comision, 0);
  assert.equal(t.neto, 0);
  assert.equal(t.liberacion, null);
  assert.equal(sePuedeDevolver(t), false);
});

test("resumen: cobrado, comisiones, devuelto y lo que falta liberar", () => {
  const ahora = new Date("2026-12-16T12:00:00Z");
  const ts = [
    aTransaccion(base, null, ahora),
    aTransaccion({ ...base, id: 2, money_release_status: "pending", money_release_date: "2026-12-01T00:00:00Z" }, null, ahora),
    aTransaccion({ ...base, id: 3, status: "refunded", transaction_amount_refunded: 45000 }, null, ahora),
    aTransaccion({ ...base, id: 4, status: "rejected" }, null, ahora),
  ];
  assert.equal(ts[1].liberado, true, "fecha de liberación pasada = disponible");
  const r = resumirMp(ts, ahora);
  assert.equal(r.cobrado, 135000);
  assert.equal(r.comisiones, 8776.5);
  assert.equal(r.devuelto, 45000);
  assert.equal(r.aLiberar, 42074.5);
  assert.equal(resumirMp([aTransaccion(base, null, new Date("2027-01-01T00:00:00Z"))], new Date("2027-01-01T00:00:00Z")).aLiberar, 0);
});

test("medios conocidos y desconocidos", () => {
  assert.equal(etiquetaMedio("account_money", "account_money"), "Dinero en cuenta");
  assert.equal(etiquetaMedio("bank_transfer", "pix"), "Transferencia");
  assert.equal(etiquetaMedio(null, null), "Mercado Pago");
});
