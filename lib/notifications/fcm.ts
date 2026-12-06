// ─────────────────────────────────────────────────────────────────────────────
// Avisos nativos de Android por Firebase Cloud Messaging (API HTTP v1).
//
// Es el hermano de apns.ts: el token del celular vive en `push_subscription`
// como `fcm://<applicationId>/<token>` y hereda todo el canal PUSH (pertenencia
// al estudio, reintentos, retirar los muertos, «¿por qué no le llegó?»).
//
// Autenticación con una cuenta de servicio del proyecto de Firebase
// (`FCM_SERVICE_ACCOUNT`: el JSON tal cual o en base64). Con ella se firma un
// JWT (RS256) y Google devuelve un token de acceso de una hora. Sin la
// variable, el canal no manda nada a Android y lo dice.
//
// Puro salvo `tokenDeAcceso` y `enviarFcm` (red), para probarlo con `node --test`.
// ─────────────────────────────────────────────────────────────────────────────

import { createSign } from 'node:crypto';

import { leerEndpointFcm } from './apns-endpoint.ts';
export { PREFIJO_FCM, endpointFcm, esEndpointFcm, leerEndpointFcm } from './apns-endpoint.ts';

export interface ConfigFcm {
  proyecto: string;
  email: string;
  /** La clave privada (PEM) de la cuenta de servicio. */
  clavePrivada: string;
}

/** Lee la cuenta de servicio del entorno, o `null` si falta o no se entiende. */
export function configFcm(env: Record<string, string | undefined> = process.env): ConfigFcm | null {
  const crudo = env.FCM_SERVICE_ACCOUNT?.trim();
  if (!crudo) return null;
  let texto = crudo;
  // Pegar un JSON de varias líneas en un .env es incómodo: se acepta en base64.
  if (!crudo.startsWith('{')) {
    try { texto = Buffer.from(crudo, 'base64').toString('utf8'); } catch { return null; }
  }
  try {
    const j = JSON.parse(texto) as { project_id?: string; client_email?: string; private_key?: string };
    const clave = j.private_key?.replace(/\\n/g, '\n').trim();
    if (!j.project_id || !j.client_email || !clave) return null;
    return { proyecto: j.project_id, email: j.client_email, clavePrivada: clave };
  } catch {
    return null;
  }
}

const b64url = (b: Buffer | string) => Buffer.from(b).toString('base64url');

/** El JWT que se cambia por un token de acceso (OAuth 2, «JWT bearer»). */
export function jwtFcm(cfg: ConfigFcm, ahoraSeg = Math.floor(Date.now() / 1000)): string {
  const cabecera = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const cuerpo = b64url(JSON.stringify({
    iss: cfg.email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: ahoraSeg,
    exp: ahoraSeg + 3600,
  }));
  const datos = `${cabecera}.${cuerpo}`;
  const firma = createSign('RSA-SHA256').update(datos).sign(cfg.clavePrivada);
  return `${datos}.${b64url(firma)}`;
}

/** Los `data` de FCM solo admiten textos: sin nulos ni otros tipos. */
function soloTextos(o: Record<string, unknown>): Record<string, string> {
  const r: Record<string, string> = {};
  for (const [k, v] of Object.entries(o)) if (typeof v === 'string' && v) r[k] = v;
  return r;
}

/**
 * El mensaje de FCM a partir del payload que ya se manda por Web Push (mismo
 * título, texto, enlace e id de recibo), para que los caminos digan lo mismo.
 */
export function mensajeFcm(
  token: string,
  payloadWeb: string,
  opciones: { TTL: number; urgency: 'very-low' | 'low' | 'normal' | 'high' },
): Record<string, unknown> {
  let p: { title?: string; body?: string; url?: string; tag?: string; nid?: string; ev?: string; sid?: string | null } = {};
  try { p = JSON.parse(payloadWeb) as typeof p; } catch { /* payload vacío: aviso sin texto */ }
  return {
    message: {
      token,
      notification: { title: p.title ?? '', body: p.body ?? '' },
      // Lo lee la app al pulsar el aviso (`alPulsarAviso` → `rutaDeAviso`). Ids, nunca datos de la alumna.
      data: soloTextos({ url: p.url ?? '/', nid: p.nid, ev: p.ev, sid: p.sid ?? undefined }),
      android: {
        priority: opciones.urgency === 'high' || opciones.urgency === 'normal' ? 'HIGH' : 'NORMAL',
        ttl: `${Math.max(0, Math.floor(opciones.TTL))}s`,
        notification: { ...(p.tag ? { tag: p.tag } : {}), sound: 'default' },
      },
    },
  };
}

/**
 * Del error de FCM al `statusCode` que entiende `enviarAEndpoints`: 410 si el
 * token ya no sirve (se retira), el código tal cual en el resto.
 */
export function codigoDeErrorFcm(estado: number, cuerpo: string): { codigo: number; motivo: string } {
  let motivo = '';
  let mensaje = '';
  try {
    const j = JSON.parse(cuerpo) as { error?: { status?: string; message?: string; details?: { errorCode?: string }[] } };
    motivo = j.error?.details?.find((d) => d.errorCode)?.errorCode ?? j.error?.status ?? '';
    mensaje = j.error?.message ?? '';
  } catch { /* sin cuerpo */ }
  const muerto = motivo === 'UNREGISTERED' || motivo === 'SENDER_ID_MISMATCH'
    || (motivo === 'INVALID_ARGUMENT' && /registration token/i.test(mensaje));
  return { codigo: muerto ? 410 : estado, motivo };
}

let accesoCache: { valor: string; hasta: number; email: string } | null = null;

/** Un token de acceso de Google, reutilizado hasta 5 min antes de caducar. */
async function tokenDeAcceso(cfg: ConfigFcm, timeout: number): Promise<string> {
  const ahora = Date.now();
  if (accesoCache && accesoCache.email === cfg.email && accesoCache.hasta > ahora) return accesoCache.valor;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwtFcm(cfg) }),
    signal: AbortSignal.timeout(timeout),
  });
  const j = (await res.json().catch(() => null)) as { access_token?: string; expires_in?: number } | null;
  if (!res.ok || !j?.access_token) {
    throw Object.assign(new Error(`Google OAuth ${res.status}: no se pudo autenticar la cuenta de servicio de Firebase`), { statusCode: 401 });
  }
  accesoCache = { valor: j.access_token, hasta: ahora + ((j.expires_in ?? 3600) - 300) * 1000, email: cfg.email };
  return j.access_token;
}

/**
 * Envía UN aviso a UN celular Android. Devuelve `{ statusCode }` como `web-push`
 * y lanza con `statusCode` si FCM dice que no (410 = token muerto).
 */
export async function enviarFcm(
  endpoint: string,
  payloadWeb: string,
  opciones: { TTL: number; urgency: 'very-low' | 'low' | 'normal' | 'high'; timeout: number },
  cfg: ConfigFcm,
): Promise<{ statusCode: number }> {
  const destino = leerEndpointFcm(endpoint);
  if (!destino) throw Object.assign(new Error('endpoint FCM inválido'), { statusCode: 400 });
  const acceso = await tokenDeAcceso(cfg, opciones.timeout);
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(cfg.proyecto)}/messages:send`, {
    method: 'POST',
    headers: { authorization: `Bearer ${acceso}`, 'content-type': 'application/json' },
    body: JSON.stringify(mensajeFcm(destino.token, payloadWeb, opciones)),
    signal: AbortSignal.timeout(opciones.timeout),
  });
  if (res.ok) return { statusCode: res.status };
  if (res.status === 401) accesoCache = null;
  const { codigo, motivo } = codigoDeErrorFcm(res.status, await res.text().catch(() => ''));
  throw Object.assign(new Error(`FCM ${res.status}${motivo ? ` ${motivo}` : ''}`), { statusCode: codigo });
}
