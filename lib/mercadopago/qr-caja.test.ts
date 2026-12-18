import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  accionQrMp, cajaExternaDelEstudio, centimosDeImporte, consultaDesdeOrden, cuerpoOrdenQr, esCajaExternaValida,
  esOrdenDeLaVenta, importeOrden, leerReferenciaMp, MINUTOS_PARA_CANCELAR, ordenCancelable, referenciaExternaDeVenta,
  referenciaMp, ventaDeReferenciaExterna, type OrdenMercadoPago,
} from './qr-caja.ts';
import { proveedorDeReferencia } from '../pos/sumup.ts';
import { requiereConfirmacionExterna, necesitaAtestiguar } from '../pos/tipos.ts';

const VENTA = 'vpos-mrt1uyw6-1-zp74v';

function orden(o: Partial<OrdenMercadoPago>): OrdenMercadoPago {
  return { id: 'ORD01JABCDEF', external_reference: referenciaExternaDeVenta(VENTA), total_amount: '45000.00', ...o };
}

test('la referencia mp: va y vuelve, y no se confunde con Stripe ni SumUp', () => {
  const ref = referenciaMp('ORD01JABCDEF');
  assert.equal(ref, 'mp:ORD01JABCDEF');
  assert.equal(leerReferenciaMp(ref), 'ORD01JABCDEF');
  assert.equal(proveedorDeReferencia(ref), 'mercadopago');
  assert.equal(leerReferenciaMp('pi_123'), null);
  assert.equal(leerReferenciaMp('mp:../../users/me'), null);
  assert.equal(proveedorDeReferencia('pi_123'), 'stripe');
  assert.equal(proveedorDeReferencia('sumup:2026-12-18T00:00:00.000Z:abc'), 'sumup');
});

test('el QR lo confirma Mercado Pago, nunca quien cobra', () => {
  assert.equal(requiereConfirmacionExterna('MERCADOPAGO'), true);
  assert.equal(necesitaAtestiguar('MERCADOPAGO'), false);
});

test('la caja del estudio: fija, solo letras y números, hasta 40, distinta por estudio', () => {
  const a = cajaExternaDelEstudio('estudio-luz-123');
  assert.equal(a, cajaExternaDelEstudio('estudio-luz-123'));
  assert.ok(esCajaExternaValida(a), a);
  assert.ok(a.length <= 40);
  // Mismo id «limpio» (sin guiones), estudios distintos: no pueden compartir caja.
  assert.notEqual(cajaExternaDelEstudio('ab-c'), cajaExternaDelEstudio('a-bc'));
  assert.ok(esCajaExternaValida(cajaExternaDelEstudio('x'.repeat(200))));
  assert.equal(esCajaExternaValida('CAJA-1'), false);
  assert.equal(esCajaExternaValida(null), false);
});

test('importes: pesos con dos decimales, sin redondeos raros', () => {
  assert.equal(importeOrden(4500000), '45000.00');
  assert.equal(importeOrden(199), '1.99');
  assert.throws(() => importeOrden(0));
  assert.throws(() => importeOrden(10.5));
  assert.equal(centimosDeImporte('45000.00'), 4500000);
  assert.equal(centimosDeImporte('0.1'), 10);
  assert.equal(centimosDeImporte('abc'), null);
  assert.equal(centimosDeImporte(undefined), null);
});

test('la order QR: dinámica, de esta venta, con el importe en las dos partes y vencimiento corto', () => {
  const c = cuerpoOrdenQr({ ventaId: VENTA, importeCentimos: 4500000, concepto: 'Venta en el estudio', cajaExterna: 'CENTRAX' });
  assert.equal(c.type, 'qr');
  assert.equal(c.config.qr.mode, 'dynamic');
  assert.equal(c.config.qr.external_pos_id, 'CENTRAX');
  assert.equal(c.total_amount, '45000.00');
  assert.deepEqual(c.transactions.payments, [{ amount: '45000.00' }]);
  assert.equal(c.expiration_time, 'PT5M');
  assert.match(c.external_reference, /^[A-Za-z0-9_-]{1,64}$/);
  assert.equal(ventaDeReferenciaExterna(c.external_reference), VENTA);
});

test('solo processed con importe cobrado es PAGADO', () => {
  const pagada = consultaDesdeOrden(orden({ status: 'processed', status_detail: 'accredited', total_paid_amount: '45000.00' }));
  assert.equal(pagada.estado, 'PAGADO');
  assert.equal(pagada.importeCentimos, 4500000);
  assert.ok(esOrdenDeLaVenta(pagada, VENTA));

  // Sin total pagado, de lo pagado en sus transacciones.
  const porTransaccion = consultaDesdeOrden(orden({ status: 'processed', transactions: { payments: [{ paid_amount: '45000.00' }] } }));
  assert.equal(porTransaccion.estado, 'PAGADO');
  assert.equal(porTransaccion.importeCentimos, 4500000);

  // Procesada pero sin importe: no se puede cuadrar, se sigue mirando.
  assert.equal(consultaDesdeOrden(orden({ status: 'processed' })).estado, 'PROCESANDO');
});

test('el resto de estados: nada desconocido se lee como cobrado', () => {
  assert.equal(consultaDesdeOrden(orden({ status: 'created' })).estado, 'PENDIENTE');
  assert.equal(consultaDesdeOrden(orden({ status: 'action_required' })).estado, 'PROCESANDO');
  assert.equal(consultaDesdeOrden(orden({ status: 'at_terminal' })).estado, 'PROCESANDO');
  assert.equal(consultaDesdeOrden(orden({ status: 'expired' })).estado, 'EXPIRADO');
  assert.equal(consultaDesdeOrden(orden({ status: 'canceled' })).estado, 'CANCELADO');
  assert.equal(consultaDesdeOrden(orden({ status: 'failed' })).estado, 'RECHAZADO');
  assert.equal(consultaDesdeOrden(orden({ status: 'refunded', total_paid_amount: '45000.00' })).estado, 'CANCELADO');
  assert.equal(consultaDesdeOrden(orden({ status: 'algo_nuevo', total_paid_amount: '45000.00' })).estado, 'PROCESANDO');
  assert.equal(consultaDesdeOrden(orden({ status: null })).estado, 'PROCESANDO');
});

test('una order de OTRA venta no es de esta', () => {
  const otra = consultaDesdeOrden(orden({ status: 'processed', total_paid_amount: '45000.00', external_reference: referenciaExternaDeVenta('vpos-otra') }));
  assert.equal(esOrdenDeLaVenta(otra, VENTA), false);
  const ajena = consultaDesdeOrden(orden({ status: 'processed', total_paid_amount: '45000.00', external_reference: 'pedido-de-otro-sistema' }));
  assert.equal(esOrdenDeLaVenta(ajena, VENTA), false);
  assert.equal(esOrdenDeLaVenta({ metadata: undefined }, VENTA), false);
});

test('solo se puede cancelar una order recién creada', () => {
  assert.equal(ordenCancelable({ status: 'created' }), true);
  assert.equal(ordenCancelable({ status: 'processed' }), false);
});

test('el repaso: cierra lo cobrado de esta venta, anula lo vencido y no toca lo ajeno', () => {
  const pagada = consultaDesdeOrden(orden({ status: 'processed', total_paid_amount: '45000.00' }));
  assert.equal(accionQrMp(pagada, VENTA, 3), 'cerrar');
  assert.equal(accionQrMp(pagada, 'vpos-otra', 3), 'revisar');

  const vencida = consultaDesdeOrden(orden({ status: 'expired' }));
  assert.equal(accionQrMp(vencida, VENTA, 6), 'anular');
  assert.equal(accionQrMp(vencida, 'vpos-otra', 6), 'revisar');

  const abierta = consultaDesdeOrden(orden({ status: 'created' }));
  assert.equal(accionQrMp(abierta, VENTA, 2), 'esperar');
  assert.equal(accionQrMp(abierta, VENTA, MINUTOS_PARA_CANCELAR), 'cancelar');
  assert.equal(accionQrMp(abierta, VENTA, 24 * 60), 'revisar');

  // Mercado Pago no contestó: ni se cierra ni se anula.
  assert.equal(accionQrMp({ estado: 'PROCESANDO', error: 'Mercado Pago no ha contestado' }, VENTA, 30), 'esperar');
});
