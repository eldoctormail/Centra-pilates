import type { ArticuloBlog } from '../tipos.ts';

// El artículo que presenta Centra al sector (25-dic-2026): pedido por el fundador a partir de una nota que le pasaron para un medio.
// No repite esa nota: una idea por sección, una prueba al final y enlaces a las tres páginas de disciplina. Cada función que se
// nombra está en su página de /funcionalidades o en la ayuda; ni cifras de clientes ni experiencias que no consten.

const articulo: ArticuloBlog = {
  estado: 'publicado',
  slug: 'software-fitness-boutique-pilates-yoga-barre',
  titulo: 'Software para fitness boutique: qué necesita un estudio de Pilates, yoga o barre',
  tituloSeo: 'Software para fitness boutique: Pilates, yoga y barre',
  descripcion:
    'Por qué un programa de gimnasio no sirve para un estudio boutique, qué cambia en Pilates, yoga y barre, y cinco preguntas para saber si el tuyo encaja.',
  resumen: 'Un estudio boutique no vende acceso a una sala: vende un lugar concreto, a una hora concreta. Qué cambia en el programa que lo gestiona.',
  categoria: 'negocios',
  publicado: '2026-12-25',
  entradilla:
    'Un estudio boutique no vende acceso a una sala. Vendé un lugar concreto, a una hora concreta, con alguien que sabe cómo te llamás. Esto es lo que eso cambia en el programa que lo gestiona, y cinco preguntas para saber si el tuyo está hecho para vos.',
  secciones: [
    {
      id: 'la-respuesta-corta',
      titulo: 'La respuesta corta',
      bloques: [
        {
          t: 'p',
          texto:
            'Un estudio de Pilates, yoga o barre necesita un programa que entienda tres cosas: **qué lugar** ocupa cada persona, **con qué la paga** y **qué pasa cuando no viene**. Si solo sabe cobrar una cuota y abrir una puerta, el resto lo acabás haciendo vos por WhatsApp.',
        },
        {
          t: 'p',
          texto:
            '**Centra** es una plataforma española de gestión integral para centros y estudios boutique de Pilates (Reformer, Mat o suelo), yoga y barre. Reúne reservas, lugares fijos y recuperaciones, packs y mensualidades, cobros, salas, instructores y una app con la marca del estudio.',
        },
      ],
    },
    {
      id: 'un-estudio-no-es-un-gimnasio',
      titulo: 'Un estudio no es un gimnasio pequeño',
      bloques: [
        {
          t: 'p',
          texto:
            'En un gimnasio pagás y entrás cuando querés. En un estudio hay ocho reformers, o quince esterillas, o doce huecos en la barra, y a las siete de la tarde del martes se acaban. Un lugar que se queda vacío a esa hora no se recupera el miércoles.',
        },
        { t: 'cita', texto: 'La sala ya está pagada. Lo que se gana o se pierde es cada lugar.' },
        {
          t: 'p',
          texto:
            'Por eso las preguntas del día a día son tan concretas: si queda sitio, si a esta persona le queda pack, si puede recuperar la clase de ayer, a quién le toca el lugar que se acaba de liberar. Son preguntas pequeñas, pero llegan todas a la vez, y casi siempre mientras estás dando clase.',
        },
      ],
    },
    {
      id: 'pilates',
      titulo: 'En Pilates, el lugar es una máquina y casi siempre tiene dueño',
      bloques: [
        { t: 'foto', disciplina: 'pilates' },
        {
          t: 'p',
          texto:
            'Con ocho reformers no hay ocho lugares para siempre: si uno se avería, hay siete, y eso tiene que notarse en todas las clases afectadas sin que nadie las edite una a una. En Centra marcas la máquina fuera de servicio y la capacidad baja sola.',
        },
        {
          t: 'p',
          texto:
            'Lo segundo es la costumbre. Quien viene los martes a las siete quiere **su** lugar de los martes a las siete. La [lugar fijo](/funcionalidades/plazas-fijas) se la guarda con su cuota, y si avisa a tiempo de que no viene y su cuota tiene límite semanal, le queda una recuperación con la caducidad que vos pongas. El resto de lugares siguen abiertos para quien reserva suelto.',
        },
        { t: 'p', texto: 'Cómo se ve por dentro: [gestión de un estudio de Pilates](/soluciones/programa-de-gestion-para-estudio-de-pilates).' },
      ],
    },
    {
      id: 'yoga',
      titulo: 'En yoga, cambian los estilos y cambia la manera de pagar',
      bloques: [
        { t: 'foto', disciplina: 'yoga' },
        {
          t: 'p',
          texto:
            'El lunes hay vinyasa para veinte y el jueves yin para diez. Hay quien viene de paso y paga una clase, quien gasta un pack de diez y quien paga cada mes. Y a veces la misma persona hace las tres cosas en el mismo trimestre.',
        },
        {
          t: 'p',
          texto:
            'Un buen programa no te obliga a elegir. Cada estilo es un tipo de clase con su aforo, su precio y sus normas de cancelación; la clase suelta, el [pack y la mensualidad](/funcionalidades/bonos-y-membresias) conviven; y el taller del domingo va en el mismo calendario, con su propio precio.',
        },
        { t: 'p', texto: 'Cómo se ve por dentro: [gestión de un estudio de yoga](/soluciones/estudio-de-yoga).' },
      ],
    },
    {
      id: 'barre',
      titulo: 'En barre, caben las que caben en la barra',
      bloques: [
        { t: 'foto', disciplina: 'barre' },
        {
          t: 'p',
          texto:
            'En barre no se puede apretar un poco más. Si entran doce, entran doce, y la clase buena se llena días antes. Ahí la [lista de espera](/funcionalidades/lista-de-espera) deja de ser un detalle: cuando alguien cancela, el lugar se ofrece solo a la siguiente persona, al instante o con un plazo para aceptarla.',
        },
        {
          t: 'p',
          texto:
            'La otra mitad es que la membresía se cumpla sin vigilarla. Si alguien paga dos clases a la semana, el programa no le deja reservar la tercera, y vos no tenés que decírselo en la puerta.',
        },
        { t: 'p', texto: 'Cómo se ve por dentro: [gestión de un estudio de barre](/soluciones/estudio-de-barre).' },
      ],
    },
    {
      id: 'cinco-preguntas',
      titulo: 'Cinco preguntas para saber si tu programa está hecho para tu estudio',
      bloques: [
        { t: 'p', texto: 'Contestalas pensando en la semana pasada, no en lo que dice la web de tu proveedor.' },
        {
          t: 'lista',
          ordenada: true,
          items: [
            '**Alguien cancela el mismo día una clase que estaba llena.** ¿Quién ocupa el lugar, y cuántos mensajes tuviste que escribir vos?',
            '**Una tarjeta falla el día 1.** ¿Se vuelve a intentar sola y te avisa, o te enteras a mitad de mes?',
            '**A una persona se le acaba el pack.** ¿Lo ve ella en su celular, o te lo pregunta en recepción?',
            '**Un cliente abre la app.** ¿Ve el nombre de tu estudio o el de otra empresa?',
            '**Querés irte.** ¿Podés llevarte tus datos sin pedir permiso y sin permanencia?',
          ],
        },
        {
          t: 'p',
          texto:
            'Si en dos o más la respuesta es «eso lo hago yo», no te falta organización: te falta un programa que lo haga. En Centra las cinco están resueltas, y se puede comprobar con tu propio horario antes de pagar nada.',
        },
      ],
    },
    {
      id: 'la-app-es-tu-estudio',
      titulo: 'Para tus clientes, la app es tu estudio',
      bloques: [
        {
          t: 'p',
          texto:
            'Quien reserva a las once de la noche no ve tu sala ni tu recepción. Ve una pantalla. Por eso en Centra la app lleva el nombre, el logo y los colores de cada estudio: se instala en el celular desde un enlace, sin pasar por una tienda, y ahí se reserva, se cancela, se paga y se consulta el pack. En iPhone está además la app de Centra en el App Store, que también se viste con la marca del estudio.',
        },
        { t: 'p', texto: 'Está en todos los planes, también en el gratuito: [así es la app para clientes](/funcionalidades/app-para-alumnas).' },
      ],
    },
    {
      id: 'por-donde-empezar',
      titulo: 'Por dónde empezar, según dónde estés',
      bloques: [
        {
          t: 'lista',
          items: [
            '**Abrís tu primer estudio.** Empieza gratis: hasta 150 reservas en los últimos 30 días no pagás nada ni das una tarjeta. [Crea tu estudio](/crear-estudio) o mira antes [lo que hace falta para abrir](/soluciones/abrir-un-estudio).',
            '**Venís de otro programa.** Se importan clientes, packs y reservas desde un archivo, revisás el resultado y, si algo no cuadra, lo deshacés. [Cómo cambiar de software](/soluciones/cambiar-de-software).',
            '**Tenés más de un centro.** Los llevás con un solo acceso, y cada uno con sus clientes, sus precios y su equipo. [Cómo funciona con varias sedes](/funcionalidades/multi-centro).',
          ],
        },
        {
          t: 'p',
          texto:
            'Si pasás del límite gratuito son 29 € al mes con IVA, sin permanencia. Los demás [precios](/precios) están publicados, y si querés comparar antes, tenés [el mejor software para Pilates, yoga y barre](/recursos/mejor-software-para-estudios-de-pilates) con trece programas en la misma tabla.',
        },
      ],
    },
  ],
  faq: [
    {
      q: '¿Qué es un software para fitness boutique?',
      a: 'Es el programa que lleva un estudio de grupos pequeños: reservas por lugar, packs y mensualidades, cobros, lista de espera, salas e instructores. Se diferencia del de un gimnasio en que controla cada lugar de cada clase, no solo quién ha pagado la cuota.',
    },
    {
      q: '¿Centra sirve para Pilates, yoga y barre a la vez?',
      a: 'Sí. Cada disciplina es un tipo de clase con su sala, su aforo, su precio y sus reglas, y una misma mensualidad o un mismo pack puede valer para una sola o para todas.',
    },
    {
      q: '¿Cuánto cuesta Centra?',
      a: 'Es gratis hasta 150 reservas en los últimos 30 días, sin tarjeta. Si pasás de ahí, son 29 € al mes con IVA, sin permanencia. Los planes Estudio y Cadena cuestan 79 € y 249 € al mes.',
    },
    {
      q: '¿Mis clientes tienen que descargar una app?',
      a: 'No es obligatorio. Pueden reservar desde la web del estudio o instalar su app desde un enlace, sin pasar por una tienda. En iPhone tienen también la app de Centra en el App Store.',
    },
  ],
  enlaces: [
    '/soluciones/programa-de-gestion-para-estudio-de-pilates',
    '/soluciones/estudio-de-yoga',
    '/soluciones/estudio-de-barre',
    '/recursos/mejor-software-para-estudios-de-pilates',
  ],
};

export default articulo;
