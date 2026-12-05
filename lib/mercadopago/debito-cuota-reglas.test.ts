import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cuerpoPreapprovalDebito, decidirAltaDebito, decidirBarridoDebito, decidirCobroDebito, finReintentosDebito, idReciboDebito, inicioDelDebito,
  loCobraElDebito, mensajeLoCobraElDebito,
  type CuotaParaDebito,
} from './debito-cuota-reglas.ts';
import { leerReferencia, referenciaDeDebito } from './referencia.ts';

const CUOTA: CuotaParaDebito = { estado: 'ACTIVA', bajaAlVencer: false, tipoPlan: 'MENSUAL', fechaFin: '2026-12-20', precio: 30000, periodicidadMeses: 1 };
const ALTA = { ofrecido: true, cuota: CUOTA, vivo: null, renovacionPendiente: null, email: 'alumna@example.com' };

test('referencia del débito: ida y vuelta, y no se confunde con las demás', () => {
  const ref = referenciaDeDebito('est-1', 'sus-1');
  assert.equal(ref, 'tentare:deb:est-1:sus-1');
  assert.deepEqual(leerReferencia(ref), { tipo: 'debito', studioId: 'est-1', suscripcionId: 'sus-1' });
  assert.equal(leerReferencia('tentare:deb:est-1'), null);
  assert.throws(() => referenciaDeDebito('est 1', 'sus-1'));
});

test('alta: una cuota activa con precio y correo se puede debitar, con su periodicidad', () => {
  assert.deepEqual(decidirAltaDebito(ALTA), { ok: true, importe: 30000, frecuenciaMeses: 1 });
  assert.deepEqual(decidirAltaDebito({ ...ALTA, cuota: { ...CUOTA, periodicidadMeses: 3 } }), { ok: true, importe: 30000, frecuenciaMeses: 3 });
});

test('alta: lo que no se puede debitar se dice', () => {
  const no = (p: Partial<typeof ALTA>, cuota: Partial<CuotaParaDebito> = {}) => {
    const r = decidirAltaDebito({ ...ALTA, ...p, cuota: p.cuota === null ? null : { ...CUOTA, ...cuota } });
    assert.equal(r.ok, false);
    return r.ok ? 0 : r.status;
  };
  assert.equal(no({ ofrecido: false }), 409);
  assert.equal(no({ cuota: null }), 404);
  assert.equal(no({}, { tipoPlan: 'BONO' }), 409);
  assert.equal(no({}, { estado: 'PAUSADA' }), 409);
  assert.equal(no({}, { bajaAlVencer: true }), 409);
  assert.equal(no({}, { precio: 0 }), 409);
  assert.equal(no({ vivo: { estado: 'authorized' } }), 409);
  assert.equal(no({ email: 'no-es-un-correo' }), 400);
  // Debe una renovación con otro importe (proporcional, precio viejo): primero la paga a mano.
  assert.equal(no({ renovacionPendiente: { importe: 15000 } }), 409);
});

test('alta: un débito sin autorizar no impide pedir otro, y una renovación con el precio de la cuota sí deja', () => {
  assert.equal(decidirAltaDebito({ ...ALTA, vivo: { estado: 'pending' } }).ok, true);
  assert.equal(decidirAltaDebito({ ...ALTA, renovacionPendiente: { importe: 30000 } }).ok, true);
});

test('primer cobro: el día siguiente al vencimiento a las 12 de Argentina; si ya debe o ya pasó, al autorizar', () => {
  const ahora = new Date('2026-12-05T12:00:00Z');
  assert.equal(inicioDelDebito({ fechaFin: '2026-12-20', hayRenovacionPendiente: false, ahora }), '2026-12-21T15:00:00.000Z');
  assert.equal(inicioDelDebito({ fechaFin: '2026-12-20', hayRenovacionPendiente: true, ahora }), null);
  assert.equal(inicioDelDebito({ fechaFin: '2026-12-01', hayRenovacionPendiente: false, ahora }), null);
  assert.equal(inicioDelDebito({ fechaFin: null, hayRenovacionPendiente: false, ahora }), null);
  // Fin de mes: el día siguiente es el 1.
  assert.equal(inicioDelDebito({ fechaFin: '2026-12-31', hayRenovacionPendiente: false, ahora }), '2027-01-01T15:00:00.000Z');
});

test('cuerpo del preapproval: en la moneda, cada N meses, con la fecha solo si la hay', () => {
  const base = {
    referencia: 'tentare:deb:est-1:sus-1', nombreEstudio: 'Estudio', nombrePlan: 'Cuota 2x', importe: 30000, moneda: 'ARS',
    frecuenciaMeses: 1, email: ' alumna@example.com ', backUrl: 'https://x.invalid/portal/e/bonos', inicio: null,
  };
  const c = cuerpoPreapprovalDebito(base);
  assert.equal(c.payer_email, 'alumna@example.com');
  assert.equal(c.external_reference, base.referencia);
  assert.deepEqual(c.auto_recurring, { frequency: 1, frequency_type: 'months', transaction_amount: 30000, currency_id: 'ARS' });
  assert.equal(cuerpoPreapprovalDebito({ ...base, inicio: '2026-12-21T15:00:00.000Z' }).auto_recurring.start_date, '2026-12-21T15:00:00.000Z');
});

const PAGO = { status: 'approved', currency_id: 'ARS', transaction_amount: 30000 };
const COBRO = { pago: PAGO, moneda: 'ARS', cuota: { id: 'sus-1', estado: 'ACTIVA', fechaFin: '2026-12-20', precio: 30000 }, recibos: [], hoy: '2026-12-21' };

test('cobro: confirmá la renovación que se debe con ese importe', () => {
  const recibos = [{ id: 'rec-renov-sus-1-2026-12', estado: 'PENDIENTE', importe: '30000.00' }];
  assert.deepEqual(decidirCobroDebito({ ...COBRO, recibos }), { accion: 'confirmar', reciboId: 'rec-renov-sus-1-2026-12' });
  // Un FALLIDO también (lo pagó el reintento de Mercado Pago).
  assert.deepEqual(decidirCobroDebito({ ...COBRO, recibos: [{ ...recibos[0], estado: 'FALLIDO' }] }), { accion: 'confirmar', reciboId: recibos[0].id });
});

test('cobro: sin recibo todavía (llegó antes que el cron) se crea con el id del cron', () => {
  // Vencida: el mismo id que el cron de renovaciones (choca por PK, nunca dos).
  assert.deepEqual(decidirCobroDebito(COBRO), { accion: 'crear', importe: 30000, reciboId: 'rec-renov-sus-1-2026-12' });
  // Vence en estos días: id por vencimiento.
  assert.deepEqual(decidirCobroDebito({ ...COBRO, hoy: '2026-12-19' }), { accion: 'crear', importe: 30000, reciboId: 'rec-renov-sus-1-2026-12-20' });
});

test('cobro: tras una pausa Mercado Pago cobra antes del vencimiento, y se aplica como renovación adelantada', () => {
  // Congelada 19 días: el vencimiento pasó del 1 al 20, pero Mercado Pago sigue cobrando el día 1.
  assert.deepEqual(decidirCobroDebito({ ...COBRO, hoy: '2026-12-01' }), { accion: 'crear', importe: 30000, reciboId: 'rec-renov-sus-1-2026-12-20' });
  // Dos vencimientos en el mismo mes (el recibo del mes ya es el de la renovación anterior): ids distintos.
  assert.equal(idReciboDebito('sus-1', '2026-12-28', '2026-12-05'), 'rec-renov-sus-1-2026-12-28');
  assert.equal(idReciboDebito('sus-1', '2026-12-02', '2026-12-05'), 'rec-renov-sus-1-2026-12');
});

test('cobro: con el ciclo ya pagado (vence a un ciclo o más), es un cobro de más', () => {
  assert.equal(decidirCobroDebito({ ...COBRO, hoy: '2026-11-25' }).accion, 'sobrante');
  assert.equal(decidirCobroDebito({ ...COBRO, hoy: '2026-11-15' }).accion, 'sobrante');
  assert.equal(decidirCobroDebito({ ...COBRO, cuota: { ...COBRO.cuota, fechaFin: null } }).accion, 'sobrante');
  // Una cuota trimestral se puede adelantar más días, pero no un trimestre entero.
  const trimestral = { ...COBRO, cuota: { ...COBRO.cuota, frecuenciaMeses: 3 } };
  assert.equal(decidirCobroDebito({ ...trimestral, hoy: '2026-10-20' }).accion, 'crear');
  assert.equal(decidirCobroDebito({ ...trimestral, hoy: '2026-09-20' }).accion, 'sobrante');
});

test('mostrador: hasta cuándo reintenta Mercado Pago y qué se le dice', () => {
  assert.equal(finReintentosDebito('2026-12-20'), '2027-01-01');
  assert.equal(finReintentosDebito(null), null);
  assert.match(mensajeLoCobraElDebito('2027-01-01'), /hasta el 01\/01/);
  assert.match(mensajeLoCobraElDebito(null), /débito automático/);
});

test('cobro: lo que no casa no se aplica', () => {
  assert.deepEqual(decidirCobroDebito({ ...COBRO, pago: { ...PAGO, status: 'rejected' } }), { accion: 'pendiente' });
  assert.equal(decidirCobroDebito({ ...COBRO, pago: { ...PAGO, currency_id: 'USD' } }).accion, 'rechazar');
  assert.equal(decidirCobroDebito({ ...COBRO, cuota: null }).accion, 'rechazar');
  assert.equal(decidirCobroDebito({ ...COBRO, cuota: { ...COBRO.cuota, estado: 'PAUSADA' } }).accion, 'rechazar');
  assert.equal(decidirCobroDebito({ ...COBRO, cuota: { ...COBRO.cuota, estado: 'CANCELADA' } }).accion, 'rechazar');
  assert.equal(decidirCobroDebito({ ...COBRO, pago: { ...PAGO, transaction_amount: 25000 } }).accion, 'rechazar');
  assert.equal(decidirCobroDebito({ ...COBRO, recibos: [{ id: 'r', estado: 'PENDIENTE', importe: 15000 }] }).accion, 'rechazar');
});

test('la app no ofrece pagar la renovación que cobra el débito, salvo pasada la ventana de reintentos', () => {
  const r = { estado: 'PENDIENTE', es_renovacion: true, suscripcion_id: 'sus-1', fecha_vencimiento: '2026-12-20' };
  const con = new Set(['sus-1']);
  assert.equal(loCobraElDebito(r, con, '2026-12-21'), true);
  assert.equal(loCobraElDebito(r, con, '2027-01-01'), true);
  assert.equal(loCobraElDebito(r, con, '2027-01-02'), false);
  assert.equal(loCobraElDebito(r, new Set(), '2026-12-21'), false);
  assert.equal(loCobraElDebito(r, undefined, '2026-12-21'), false);
  assert.equal(loCobraElDebito({ ...r, estado: 'FALLIDO' }, con, '2026-12-21'), false);
  assert.equal(loCobraElDebito({ ...r, es_renovacion: false }, con, '2026-12-21'), false);
});

test('barrido: cancela lo que ya no tiene cuota que cobrar, pausa y reanuda con la cuota, y sigue el precio', () => {
  const cuota = { estado: 'ACTIVA', bajaAlVencer: false, tipoPlan: 'MENSUAL', precio: 30000 };
  const base = { estado: 'authorized' as const, importe: 30000, cuota, socia: { deAlta: true } };
  assert.deepEqual(decidirBarridoDebito(base), { accion: 'nada' });
  assert.equal(decidirBarridoDebito({ ...base, socia: { deAlta: false } }).accion, 'cancelar');
  assert.equal(decidirBarridoDebito({ ...base, socia: null }).accion, 'cancelar');
  assert.equal(decidirBarridoDebito({ ...base, cuota: null }).accion, 'cancelar');
  assert.equal(decidirBarridoDebito({ ...base, cuota: { ...cuota, estado: 'CANCELADA' } }).accion, 'cancelar');
  assert.equal(decidirBarridoDebito({ ...base, cuota: { ...cuota, bajaAlVencer: true } }).accion, 'cancelar');
  assert.deepEqual(decidirBarridoDebito({ ...base, cuota: { ...cuota, estado: 'PAUSADA' } }), { accion: 'pausar' });
  assert.deepEqual(decidirBarridoDebito({ ...base, estado: 'paused' }), { accion: 'reanudar' });
  assert.deepEqual(decidirBarridoDebito({ ...base, cuota: { ...cuota, precio: 33000 } }), { accion: 'importe', importe: 33000 });
  assert.deepEqual(decidirBarridoDebito({ ...base, estado: 'cancelled', socia: null }), { accion: 'nada' });
  assert.deepEqual(decidirBarridoDebito({ ...base, estado: 'pending' }), { accion: 'nada' });
});
