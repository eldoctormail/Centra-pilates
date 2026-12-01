import { AyudaAntesDeEmpezar, AyudaResultado } from '@/components/ayuda/AyudaPasos';

export default function Contenido() {
  return (
    <>
      <AyudaAntesDeEmpezar>
        El tablón de tu estudio. Lo publicás desde Mensajería, pestaña Comunidad, y lo ven tus clientes en su app,
        sin que tengas que montar un grupo de WhatsApp con ochenta personas para contar una cosa.
      </AyudaAntesDeEmpezar>

      <p>
        Sirve para lo de siempre: el cierre de agosto, un cambio de horario, la foto de la clase del sábado, un
        taller nuevo. Podés acompañarlo de una imagen.
      </p>
      <p>
        <strong>No todo va para todas.</strong> Antes de publicar elegís a quién se lo enseñás: a todas, a las
        activas, a las que están en prueba, a las que llevan tiempo sin venir. Un aviso de horario y una promoción
        para recuperar a alguien no tienen el mismo público.
      </p>
      <p style={{ margin: 0 }}>
        Si lo que publicás es un <strong>evento</strong>, lleva su fecha, su sitio y su aforo, y ellas pueden
        anotarse desde el propio tablón.
      </p>

      <AyudaResultado>
        Tus clientes pueden reaccionar y comentar, y vos lo ves en esa misma pestaña. Comunidad ya no tiene entrada
        propia en el menú: es un solo tablón, no dos sitios que se puedan quedar diciendo cosas diferentes.
      </AyudaResultado>
    </>
  );
}
