import { test } from 'node:test';
import assert from 'node:assert/strict';

// Espejo en Mercado Pago de checkout-recibo-pago-unico.test.ts y venta-tarifa.test.ts: ni se cobra la renovación de un pack
// de pago único (la base no lo recarga) ni se abre el pago de una tarifa con la venta cerrada.
// POST real de /api/mercadopago/checkout con la base inventada y Mercado Pago cortado en la red.
process.env.NEXT_PUBLIC_SUPABASE_URL ??= 'https://example.supabase.co';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??= 'dummy-anon-key-for-ci';
process.env.SUPABASE_SERVICE_ROLE_KEY ??= 'dummy-service-role-key-for-ci';
process.env.MERCADOPAGO_ACCESS_TOKEN = 'TEST-prueba';
process.env.MERCADOPAGO_WEBHOOK_SECRET = 'prueba';

let renueva = { tipo: 'BONO', reparto: null as unknown, bolsas: null as unknown };
let inicioServicio: string | null = null;
let venta: string | null | 'ERROR' = 'ABIERTA';
let preguntas = 0;
let pagos = 0;
/** La cuenta con la que se entra en las pruebas con sesión: todavía no tiene ficha en el estudio. */
const CUENTA = '11111111-1111-4111-8111-111111111111';
let solicitudes: unknown[] = [];
const responder = (c: unknown, status = 200) => new Response(JSON.stringify(c), { status, headers: { 'content-type': 'application/json' } });
globalThis.fetch = (async (entrada: unknown, init: RequestInit = {}) => {
  const url = new URL(entrada instanceof Request ? entrada.url : String(entrada));
  if (url.hostname.endsWith('mercadopago.com')) { pagos++; return responder({ message: 'cortado' }, 500); }
  if (url.pathname === '/auth/v1/user') return responder({ id: CUENTA, email: 'alguien@example.test', aud: 'authenticated' });
  const tabla = url.pathname.replace('/rest/v1/', '');
  const uno = new Headers(init.headers).get('accept')?.includes('pgrst.object');
  if (tabla === 'rpc/estado_venta_tarifa') { preguntas++; return venta === 'ERROR' ? responder({ message: 'base caída' }, 500) : responder(venta); }
  if (tabla.startsWith('rpc/')) return responder([]);
  if ((init.method ?? 'GET') !== 'GET') return responder(uno ? {} : []);
  const filas: Record<string, unknown[]> = {
    recibos: [{ id: 'r1', importe: 40000, concepto: 'Renovación', estado: 'PENDIENTE', studio_id: 'e1', socio_id: 's1', suscripcion_id: 'sus1', es_renovacion: true }],
    suscripciones: [{ id: 'sus1', studio_id: 'e1', estado: 'ACTIVA', plan_id: 'p1', bolsas: renueva.bolsas }],
    planes_tarifa: [{ id: 'p1', nombre: 'Pack', precio: 40000, tipo: renueva.tipo, reparto_sesiones: renueva.reparto, studio_id: 'e1', activo: true, matricula: 0, es_prueba: false, sesiones: 4, validez_dias: 30, inicio_servicio: inicioServicio }],
    studios: [{ id: 'e1', nombre: 'Prueba', slug: 'prueba', subscription_status: 'active', plan: 'ESTUDIO', compra_publica_modo: 'LIBRE' }],
  };
  filas.accesos_ficha = solicitudes;
  const f = url.search.includes('exigir') ? [] : filas[tabla] ?? [];
  return responder(uno ? f[0] ?? null : f);
}) as typeof fetch;

async function pedir(cuerpo: Record<string, unknown>, cabeceras: Record<string, string> = {}) {
  preguntas = 0; pagos = 0;
  const { POST } = await import('@/app/api/mercadopago/checkout/route');
  const { NextRequest } = await import('next/server');
  const res = await POST(new NextRequest('https://centra.test/api/mercadopago/checkout', {
    method: 'POST', headers: { 'content-type': 'application/json', ...cabeceras }, body: JSON.stringify({ studioId: 'e1', ...cuerpo }),
  }));
  const r = (await res.json().catch(() => ({}))) as { error?: string; codigo?: string };
  return { status: res.status, ...r };
}

const REPARTO = [{ id: 'g1', tipos: ['t1'], sesiones: 4 }];
for (const [nombre, caso] of [
  ['la tarifa pasó a repartir', { tipo: 'BONO', reparto: REPARTO, bolsas: null }],
  ['compra con bolsas propias', { tipo: 'BONO', reparto: null, bolsas: [{ id: 'b1', tipos: ['t1'], sesiones: 4, restantes: 0 }] }],
] as const) {
  test(`recibo de renovación de un pack de pago único: 409 sin tocar Mercado Pago (${nombre})`, async () => {
    renueva = { ...caso };
    const r = await pedir({ reciboId: 'r1' });
    assert.deepEqual([r.status, r.codigo, pagos], [409, 'BONO_DE_PAGO_UNICO', 0], r.error);
  });
}
for (const tipo of ['BONO', 'MENSUAL']) {
  test(`recibo de renovación de siempre (${tipo}): llega a Mercado Pago`, async () => {
    renueva = { tipo, reparto: null, bolsas: null };
    const r = await pedir({ reciboId: 'r1' });
    assert.ok(pagos > 0, `${r.status} ${r.error}`);
  });
}

const COMPRA = { planId: 'p1', socioEmail: 'alguien@example.test', socioNombre: 'Alguien', mayorDeEdad: true, aceptaCondiciones: true };
for (const estado of ['CERRADA_VISIBLE', 'CERRADA_SIN_DECIDIR', null] as const) {
  test(`compra con la venta ${estado}: 409 sin tocar Mercado Pago`, async () => {
    renueva = { tipo: 'BONO', reparto: REPARTO, bolsas: null };
    venta = estado;
    const r = await pedir(COMPRA);
    // El código es lo que la app mira para quitarlo de la tienda y no ofrecer reintentar.
    assert.deepEqual([r.status, r.error, r.codigo, preguntas, pagos], [409, 'Ese plan ya no está disponible', 'plan-no-disponible', 1, 0]);
  });
}
test('compra sin poder preguntar: 503 sin tocar Mercado Pago', async () => {
  venta = 'ERROR';
  const r = await pedir(COMPRA);
  assert.deepEqual([r.status, pagos], [503, 0], r.error);
});
test('compra con la venta abierta: pasa la puerta', async () => {
  venta = 'ABIERTA';
  const r = await pedir(COMPRA);
  assert.equal(preguntas, 1);
  assert.notEqual(r.error, 'Ese plan ya no está disponible');
});
for (const [nombre, inicio, cobra] of [['por llegar', '2999-01-01', false], ['ya pasado', '2020-01-01', true]] as const) {
  test(`cuota con primer día de servicio ${nombre}: ${cobra ? 'pasa la puerta' : '409 sin tocar Mercado Pago'}`, async () => {
    renueva = { tipo: 'MENSUAL', reparto: null, bolsas: null };
    venta = 'ABIERTA'; inicioServicio = inicio;
    const r = await pedir(COMPRA);
    inicioServicio = null;
    if (cobra) assert.notEqual(r.codigo, 'venta-anticipada');
    else assert.deepEqual([r.status, r.codigo, pagos], [409, 'venta-anticipada', 0], r.error);
  });
}

// Dijo «ya soy cliente» y el estudio todavía no confirmó su ficha: pagar ahora crearía otra. Espejo de los checkouts de Stripe.
const CON_SESION = { authorization: 'Bearer ' + ['e30', Buffer.from(JSON.stringify({ sub: CUENTA, exp: 4102444800 })).toString('base64url'), 'x'].join('.') };
test('con la solicitud de ficha pendiente: 409 sin tocar Mercado Pago; sin ella, pasa la puerta', async () => {
  renueva = { tipo: 'BONO', reparto: null, bolsas: null };
  venta = 'ABIERTA';
  solicitudes = [{ id: 'a1' }];
  const espera = await pedir(COMPRA, CON_SESION);
  solicitudes = [];
  assert.deepEqual([espera.status, espera.codigo, pagos], [409, 'SOLICITUD_PENDIENTE', 0], espera.error);
  const libre = await pedir(COMPRA, CON_SESION);
  assert.notEqual(libre.status, 401, libre.error);
  assert.notEqual(libre.codigo, 'SOLICITUD_PENDIENTE');
  assert.equal(preguntas, 1, `llega a mirar la tarifa: ${libre.status} ${libre.error}`);
});
