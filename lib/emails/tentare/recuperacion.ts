// El correo de recuperación: una persona le escribe a otra, sobre el punto exacto donde se quedó. Sin tono de
// venta ni de vigilancia: no dice «hemos visto que…», solo ofrece ayuda y el enlace directo. Qué dice se
// decide aquí; cómo se ve lo pone `correoTentare`.

import { LEGAL } from '../../legal-info.ts';
import type { TipoBloqueo } from '../../activacion/motor.ts';
import { correoTentare } from './plantilla.ts';

const TEXTOS: Record<TipoBloqueo, { asunto: (e: string) => string; titular: string; parrafos: (e: string) => string[]; boton: string }> = {
  sin_bases: {
    asunto: e => `${e}: ¿te ayudamos a montar tu sala y tus clases?`,
    titular: '¿Necesitás ayuda para empezar?',
    parrafos: e => [`Montar ${e} en Centra son tres cosas: tu sala, quién da las clases y qué clases das. Suele llevar unos diez minutos.`, 'Si algo no te ha quedado claro, respondenos a este correo y lo hacemos con vos.'],
    boton: 'Seguir con mi estudio',
  },
  sin_primera_clase: {
    asunto: e => `${e}: tu primera clase está a un paso`,
    titular: '¿Necesitás ayuda para configurar tus clases?',
    parrafos: e => [`Ya tenés lo necesario en ${e}: falta programar tu primera clase para que tus clientas puedan reservar.`, 'Si querés, escribinos y te la dejamos montada con vos en cinco minutos.'],
    boton: 'Programar mi primera clase',
  },
  sin_tarifas: {
    asunto: e => `${e}: te falta poco para tu primer paquete`,
    titular: 'Tu primer paquete, casi listo',
    parrafos: e => [`Empezaste a crear un paquete en ${e} y quedó a medias. Con él, tus clientas compran desde su app y vos dejás de cobrar clase a clase.`, 'Si algo no cuadra con tus precios, contánoslo y lo vemos juntas.'],
    boton: 'Terminar mi paquete',
  },
  app_sin_publicar: {
    asunto: e => `${e}: que tus clientas descarguen tu app`,
    titular: 'Tu app está lista para salir',
    parrafos: e => [`Ya tenés clases en ${e}. Lo que falta es que tus clientas lo sepan: un mensaje de WhatsApp con tu enlace es suficiente.`, 'Si preferís que te echemos una mano con el mensaje o con el QR, acá estamos.'],
    boton: 'Compartir mi enlace',
  },
  sin_reservas: {
    asunto: e => `${e}: la primera reserva, juntas`,
    titular: 'Vamos a por tu primera reserva',
    parrafos: e => [`${e} ya puede recibir reservas. A veces la primera cuesta: pedirle a una amiga que pruebe a reservar suele desbloquearlo.`, 'Si algo no funciona como esperabas, escribinos: te responde una persona.'],
    boton: 'Compartir mi enlace',
  },
};

export function correoRecuperacion(p: { tipo: TipoBloqueo; estudioNombre: string; urlDirecta: string }): { asunto: string; preheader: string; html: string } {
  const estudio = p.estudioNombre.trim() || 'tu estudio';
  const t = TEXTOS[p.tipo];
  const preheader = t.parrafos(estudio)[0];
  const html = correoTentare({
    preheader,
    antetitulo: 'Tu estudio',
    titular: t.titular,
    parrafos: t.parrafos(estudio),
    boton: { href: p.urlDirecta, texto: t.boton },
    enlace: { href: `mailto:${LEGAL.email}`, texto: `Escribirnos a ${LEGAL.email}` },
    motivo: `Te escribimos porque sos la propietaria de ${estudio} en Centra y estás montando tu estudio.`,
  });
  return { asunto: t.asunto(estudio), preheader, html };
}
