// Qué decirle a la dueña cuando el proveedor de correo rechaza un envío.
//
// Antes /api/emails/send convertía CUALQUIER error de Resend (o de la pasarela
// SMTP propia, ver smtp-local.ts) en un 500 con «Comprobá que la dirección sea
// correcta». En la instalación propia casi nunca es la dirección: es la
// configuración del correo (Mailpit apagado, SMTP_HOST mal, dominio sin
// verificar en Resend…), y con ese texto no había forma de saberlo sin abrir
// los logs del servidor. Aquí se traduce el error a una causa concreta y a qué
// variable tocar. La ruta es solo para staff, así que nombrar la variable de
// entorno no le enseña nada a una clienta.
//
// Sin `@/`: lo prueba `node --test` (motivo-fallo-envio.test.ts).

import { PREFIJO_CLAVE_LOCAL } from './smtp-local.ts';

/** El error tal y como lo devuelve el SDK de Resend (`{ data, error }`). */
export interface ErrorProveedorCorreo {
  name?: string | null;
  message?: string | null;
  statusCode?: number | null;
}

export interface MotivoFallo {
  /** Frase para la pantalla, en español. */
  mensaje: string;
  /** 502 si falló el proveedor; 429 si nos ha frenado por volumen. */
  status: number;
}

type Entorno = Record<string, string | undefined>;

const PREFIJO_PASARELA = 'El servidor SMTP no aceptó el correo:';

function conexionRechazada(texto: string): boolean {
  return /ECONNREFUSED|ETIMEDOUT|EHOSTUNREACH|ENOTFOUND|EAI_AGAIN|Greeting never received|Connection timeout/i.test(texto);
}

function autenticacionSmtp(texto: string): boolean {
  return /EAUTH|Invalid login|Username and Password not accepted|authentication failed|535/i.test(texto);
}

export function motivoFalloEnvio(error: ErrorProveedorCorreo, env: Entorno = process.env): MotivoFallo {
  const nombre = error.name ?? '';
  const texto = (error.message ?? '').trim();
  const status = error.statusCode ?? null;
  const esLocal = (env.RESEND_API_KEY ?? '').startsWith(PREFIJO_CLAVE_LOCAL);

  if (status === 429 || nombre === 'rate_limit_exceeded' || nombre === 'daily_quota_exceeded') {
    return { mensaje: 'El proveedor de correo frenó el envío por exceso de mensajes. Esperá unos minutos e intentalo de nuevo.', status: 429 };
  }

  if (esLocal) {
    // La pasarela propia: el SDK de Resend apunta a /api/correo-local.
    if (status === null) {
      return {
        mensaje: `La app no pudo llegar a su pasarela de correo. Revisá RESEND_BASE_URL en deploy/.env: tiene que ser http://127.0.0.1:3000/api/correo-local (ahora: ${env.RESEND_BASE_URL || 'vacía'}).`,
        status: 502,
      };
    }
    if (status === 404 || nombre === 'not_found') {
      return {
        mensaje: 'La pasarela de correo está apagada: falta SMTP_HOST en deploy/.env, o la clave local_ de RESEND_API_KEY es demasiado corta (usá local_ + openssl rand -hex 16).',
        status: 502,
      };
    }
    if (status === 401 || nombre === 'missing_api_key') {
      return { mensaje: 'La pasarela de correo no reconoció la clave. Recreá la app para que lea deploy/.env: docker compose up -d --force-recreate app.', status: 502 };
    }
    if (texto.startsWith(PREFIJO_PASARELA)) {
      const motivo = texto.slice(PREFIJO_PASARELA.length).trim();
      if (conexionRechazada(motivo)) {
        return {
          mensaje: `No se pudo conectar con el servidor de correo (${env.SMTP_HOST || 'SMTP_HOST vacío'}:${env.SMTP_PORT || '587'}). Si usás Mailpit, comprobá que esté encendido y que SMTP_HOST sea la IP de la máquina (no «mailpit» ni 127.0.0.1) con SMTP_PORT=1025. Detalle: ${motivo}`,
          status: 502,
        };
      }
      if (autenticacionSmtp(motivo)) {
        return { mensaje: `El servidor de correo rechazó el usuario o la contraseña (SMTP_USER / SMTP_PASS en deploy/.env). Con Gmail hace falta una contraseña de aplicación. Detalle: ${motivo}`, status: 502 };
      }
      return { mensaje: `El servidor de correo rechazó el mensaje: ${motivo}`, status: 502 };
    }
    return { mensaje: `La pasarela de correo rechazó el envío: ${texto || nombre || 'sin detalle'}`, status: 502 };
  }

  // Resend de verdad.
  if (status === null) {
    return { mensaje: 'No se pudo conectar con Resend. Revisá que el servidor tenga salida a internet y que RESEND_BASE_URL esté vacía.', status: 502 };
  }
  if (nombre === 'invalid_api_key' || nombre === 'restricted_api_key' || nombre === 'missing_api_key' || status === 401) {
    return { mensaje: 'Resend no aceptó la clave. Revisá RESEND_API_KEY en deploy/.env (tiene que ser una clave con permiso de envío).', status: 502 };
  }
  if (/testing emails|verify a domain|domain is not verified|not verified/i.test(texto)) {
    return {
      mensaje: 'Resend rechazó el remitente: sin un dominio verificado solo deja mandar a tu propia dirección. Verificá tu dominio en resend.com/domains y poné RESEND_FROM con una dirección de ese dominio (o usá un SMTP, ver deploy/.env.example).',
      status: 502,
    };
  }
  if (nombre === 'invalid_from_address') {
    return { mensaje: `Resend rechazó el remitente (RESEND_FROM en deploy/.env): ${texto}`, status: 502 };
  }
  return { mensaje: `Resend rechazó el correo: ${texto || nombre || 'sin detalle'}`, status: 502 };
}
