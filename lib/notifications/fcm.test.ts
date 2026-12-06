import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createVerify } from 'node:crypto';

import { configFcm, jwtFcm, mensajeFcm, codigoDeErrorFcm, endpointFcm, leerEndpointFcm, esEndpointFcm } from './fcm.ts';

const TOKEN = 'a'.repeat(40) + ':' + 'B_c-'.repeat(30);

test('endpoint fcm: ida y vuelta, y rechaza lo raro', () => {
  const e = endpointFcm('ar.centra.app', TOKEN);
  assert.ok(e);
  assert.ok(esEndpointFcm(e!));
  assert.deepEqual(leerEndpointFcm(e!), { applicationId: 'ar.centra.app', token: TOKEN });
  assert.equal(endpointFcm('ar.centra.app', 'corto'), null);
  assert.equal(endpointFcm('no es un id', TOKEN), null);
  assert.equal(esEndpointFcm('https://fcm.googleapis.com/fcm/send/x'), false);
  assert.equal(leerEndpointFcm('apns://ar.centra.app/abc'), null);
});

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
const cuenta = { project_id: 'centra-prueba', client_email: 'avisos@centra-prueba.iam.gserviceaccount.com', private_key: pem.replace(/\n/g, '\\n') };

test('configFcm: JSON, base64 y ausente', () => {
  const esperado = { proyecto: 'centra-prueba', email: cuenta.client_email, clavePrivada: pem.trim() };
  assert.deepEqual(configFcm({ FCM_SERVICE_ACCOUNT: JSON.stringify(cuenta) }), esperado);
  assert.deepEqual(configFcm({ FCM_SERVICE_ACCOUNT: Buffer.from(JSON.stringify(cuenta)).toString('base64') }), esperado);
  assert.equal(configFcm({}), null);
  assert.equal(configFcm({ FCM_SERVICE_ACCOUNT: '{"project_id":"x"}' }), null);
  assert.equal(configFcm({ FCM_SERVICE_ACCOUNT: 'esto-no-es-nada' }), null);
});

test('jwtFcm: firma RS256 verificable con el alcance de FCM', () => {
  const cfg = configFcm({ FCM_SERVICE_ACCOUNT: JSON.stringify(cuenta) })!;
  const jwt = jwtFcm(cfg, 1_000);
  const [c, b, f] = jwt.split('.');
  const cuerpo = JSON.parse(Buffer.from(b, 'base64url').toString());
  assert.equal(cuerpo.iss, cuenta.client_email);
  assert.equal(cuerpo.scope, 'https://www.googleapis.com/auth/firebase.messaging');
  assert.equal(cuerpo.exp, 4_600);
  assert.ok(createVerify('RSA-SHA256').update(`${c}.${b}`).verify(publicKey, Buffer.from(f, 'base64url')));
});

test('mensajeFcm: mismo texto que el web push y data solo con textos', () => {
  const m = mensajeFcm(TOKEN, JSON.stringify({ title: 'Hola', body: 'Tu clase', url: '/portal/x', nid: 'n1', ev: 'reserva', sid: null, tag: 't' }), { TTL: 3600.7, urgency: 'high' }) as {
    message: { token: string; notification: { title: string; body: string }; data: Record<string, unknown>; android: { priority: string; ttl: string; notification: { tag?: string } } };
  };
  assert.equal(m.message.token, TOKEN);
  assert.deepEqual(m.message.notification, { title: 'Hola', body: 'Tu clase' });
  assert.deepEqual(m.message.data, { url: '/portal/x', nid: 'n1', ev: 'reserva' });
  for (const v of Object.values(m.message.data)) assert.equal(typeof v, 'string');
  assert.equal(m.message.android.priority, 'HIGH');
  assert.equal(m.message.android.ttl, '3600s');
  assert.equal(m.message.android.notification.tag, 't');
  const bajo = mensajeFcm(TOKEN, 'no-json', { TTL: 60, urgency: 'low' }) as { message: { android: { priority: string }; data: Record<string, string> } };
  assert.equal(bajo.message.android.priority, 'NORMAL');
  assert.deepEqual(bajo.message.data, { url: '/' });
});

test('codigoDeErrorFcm: token muerto → 410, el resto tal cual', () => {
  const err = (status: string, errorCode?: string, message = '') => JSON.stringify({ error: { status, message, details: errorCode ? [{ errorCode }] : [] } });
  assert.equal(codigoDeErrorFcm(404, err('NOT_FOUND', 'UNREGISTERED')).codigo, 410);
  assert.equal(codigoDeErrorFcm(403, err('PERMISSION_DENIED', 'SENDER_ID_MISMATCH')).codigo, 410);
  assert.equal(codigoDeErrorFcm(400, err('INVALID_ARGUMENT', undefined, 'The registration token is not a valid FCM registration token')).codigo, 410);
  assert.equal(codigoDeErrorFcm(400, err('INVALID_ARGUMENT', undefined, 'Invalid JSON payload')).codigo, 400);
  assert.equal(codigoDeErrorFcm(503, '').codigo, 503);
  assert.equal(codigoDeErrorFcm(429, err('RESOURCE_EXHAUSTED', 'QUOTA_EXCEEDED')).codigo, 429);
});
