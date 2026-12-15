import { test } from 'node:test';
import assert from 'node:assert/strict';
import { motivoFalloEnvio } from './motivo-fallo-envio.ts';

const LOCAL = {
  RESEND_API_KEY: 'local_0123456789abcdef0123',
  RESEND_BASE_URL: 'http://127.0.0.1:3000/api/correo-local',
  SMTP_HOST: '192.168.1.10',
  SMTP_PORT: '1025',
};
const RESEND = { RESEND_API_KEY: 're_abc123' };

test('pasarela local: Mailpit apagado o SMTP_HOST mal dice a qué se intentó conectar', () => {
  const r = motivoFalloEnvio({
    name: 'application_error', statusCode: 502,
    message: 'El servidor SMTP no aceptó el correo: connect ECONNREFUSED 192.168.1.10:1025',
  }, LOCAL);
  assert.equal(r.status, 502);
  assert.match(r.mensaje, /No se pudo conectar con el servidor de correo \(192\.168\.1\.10:1025\)/);
  assert.match(r.mensaje, /Mailpit/);
  assert.match(r.mensaje, /ECONNREFUSED/);
});

test('pasarela local: usuario o contraseña SMTP rechazados', () => {
  const r = motivoFalloEnvio({
    name: 'application_error', statusCode: 502,
    message: 'El servidor SMTP no aceptó el correo: Invalid login: 535-5.7.8 Username and Password not accepted',
  }, LOCAL);
  assert.match(r.mensaje, /SMTP_USER \/ SMTP_PASS/);
});

test('pasarela local: otro rechazo SMTP pasa el motivo tal cual', () => {
  const r = motivoFalloEnvio({ name: 'application_error', statusCode: 502, message: 'El servidor SMTP no aceptó el correo: 550 Sender rejected' }, LOCAL);
  assert.equal(r.mensaje, 'El servidor de correo rechazó el mensaje: 550 Sender rejected');
});

test('pasarela local apagada (404) señala SMTP_HOST', () => {
  const r = motivoFalloEnvio({ name: 'not_found', statusCode: 404, message: 'Pasarela SMTP apagada.' }, { ...LOCAL, SMTP_HOST: '' });
  assert.match(r.mensaje, /falta SMTP_HOST/);
});

test('pasarela local inalcanzable (fetch falló) señala RESEND_BASE_URL', () => {
  const r = motivoFalloEnvio({ name: 'application_error', statusCode: null, message: 'Unable to fetch data.' }, { ...LOCAL, RESEND_BASE_URL: '' });
  assert.match(r.mensaje, /RESEND_BASE_URL/);
  assert.match(r.mensaje, /vacía/);
});

test('Resend sin dominio verificado explica RESEND_FROM y el dominio', () => {
  const r = motivoFalloEnvio({
    name: 'validation_error', statusCode: 403,
    message: 'You can only send testing emails to your own email address (yo@example.com). To send emails to other recipients, please verify a domain at resend.com/domains',
  }, RESEND);
  assert.equal(r.status, 502);
  assert.match(r.mensaje, /dominio verificado/);
  assert.match(r.mensaje, /RESEND_FROM/);
});

test('Resend con clave inválida', () => {
  const r = motivoFalloEnvio({ name: 'validation_error', statusCode: 401, message: 'API key is invalid' }, RESEND);
  assert.match(r.mensaje, /RESEND_API_KEY/);
});

test('límite de envío devuelve 429', () => {
  assert.equal(motivoFalloEnvio({ name: 'rate_limit_exceeded', statusCode: 429, message: 'Too many requests' }, RESEND).status, 429);
  assert.equal(motivoFalloEnvio({ name: 'rate_limit_exceeded', statusCode: 429, message: 'x' }, LOCAL).status, 429);
});

test('cualquier otro error de Resend lleva su motivo', () => {
  const r = motivoFalloEnvio({ name: 'validation_error', statusCode: 422, message: 'Invalid `to` field.' }, RESEND);
  assert.equal(r.mensaje, 'Resend rechazó el correo: Invalid `to` field.');
});
