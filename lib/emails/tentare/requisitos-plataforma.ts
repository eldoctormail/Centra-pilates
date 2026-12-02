// El correo que recibe la propietaria al conectar Wellhub o Urban Sports Club: los mismos requisitos y pasos que ve en pantalla
// (`lib/plataformas/requisitos.ts`, UNA sola fuente). Aquí solo se decide el orden; cómo se ve lo pone `correoTentare`.

import { NOMBRE_PLATAFORMA } from '../../plataformas/catalogo.ts';
import { requisitosDe, type PlataformaConRequisitos } from '../../plataformas/requisitos.ts';
import { correoTentare } from './plantilla.ts';

export function correoRequisitosPlataforma(p: {
  plataforma: PlataformaConRequisitos;
  estudioNombre: string;
  /** Dirección absoluta de Conexiones, en el despliegue desde el que se manda. */
  urlConexiones: string;
}): { asunto: string; preheader: string; html: string } {
  const r = requisitosDe(p.plataforma)!;
  const nombre = NOMBRE_PLATAFORMA[p.plataforma];
  const estudio = p.estudioNombre.trim() || 'tu estudio';

  const html = correoTentare({
    preheader: `Lo que necesitás y lo que tenés que hacer para empezar con ${nombre}.`,
    antetitulo: 'CONEXIONES',
    titular: r.titulo,
    parrafos: [
      r.situacion,
      `Lo que necesitás: ${r.necesitas.map((n, i) => `${i + 1}) ${n.replace(/\.$/, '')}`).join('; ')}.`,
    ],
    agenda: {
      titulo: 'Qué tenés que hacer',
      // El enlace va escrito en el texto: un correo no debería depender de que un cliente pinte bien un hipervínculo suelto.
      filas: r.pasos.map((paso, i) => ({
        cuando: `Paso ${i + 1}`,
        que: paso.enlace ? `${paso.texto} ${paso.enlace.href}` : paso.texto,
      })),
    },
    destacado: r.avisos[0] ? { titulo: 'Importante', texto: r.avisos[0] } : null,
    boton: { href: p.urlConexiones, texto: `Ver ${nombre} en mis conexiones` },
    motivo: `Te escribimos porque activaste ${nombre} en ${estudio}, en Centra.`,
  });

  return { asunto: `${nombre}: lo que necesitás para empezar`, preheader: r.situacion, html };
}
