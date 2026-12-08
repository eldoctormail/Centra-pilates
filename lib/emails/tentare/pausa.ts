// El aviso de que el estudio va a dejar de aceptar reservas porque nadie del equipo entra
// (lib/retencion/aviso-pausa.ts). Aquí solo se decide qué dice; cómo se ve lo pone `correoTentare`.
import { LEGAL } from '../../legal-info.ts';
import { correoTentare } from './plantilla.ts';

export function correoPausa(p: {
  estudioNombre: string;
  dias: number;
  /** «18 de diciembre»: el primer día en pausa. */
  desde: string;
  urlPanel: string;
}): { asunto: string; html: string } {
  const estudio = p.estudioNombre.trim() || 'Tu estudio';
  const html = correoTentare({
    preheader: `Entrá antes del ${p.desde} y ${estudio} seguirá aceptando reservas.`,
    antetitulo: 'Tu cuenta',
    titular: `Entrá para seguir recibiendo reservas`,
    parrafos: [
      `Hace ${p.dias} días que nadie de ${estudio} entra en Centra. Para que ninguna clienta reserve o pague a un estudio que no lo ve, el ${p.desde} dejaremos de aceptar reservas y compras desde tu app y tu página.`,
      'No tenés que activar nada: con que alguien de tu equipo entre, todo sigue como siempre. Tus datos, packs y reservas hechas no se tocan.',
    ],
    boton: { href: p.urlPanel, texto: 'Entrar en Centra' },
    enlace: { href: `mailto:${LEGAL.email}`, texto: `Escribirnos a ${LEGAL.email}` },
    motivo: `Te escribimos porque sos la propietaria de ${estudio} en Centra.`,
  });
  return { asunto: `${estudio}: entra antes del ${p.desde} para seguir recibiendo reservas`, html };
}
