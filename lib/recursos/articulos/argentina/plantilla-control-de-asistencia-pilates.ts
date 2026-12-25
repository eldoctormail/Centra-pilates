import type { Articulo } from '../tipos.ts';

// Versión argentina (formato es-AR). Mismo slug que la de España: ver ./index.ts.
// La plantilla .xlsx es la misma; sus columnas dicen «bono», y el texto lo
// aclara en vez de renombrarlas. Cambia la parte de datos personales: Ley 25.326
// y la AAIP en lugar del RGPD y la AEPD.

const articulo: Articulo = {
  slug: 'plantilla-control-de-asistencia-pilates',
  titulo: 'Plantilla de control de asistencia para clases de pilates (Excel gratis)',
  tituloSeo: 'Plantilla de control de asistencia (Excel)',
  descripcion:
    'Descargá gratis la plantilla en Excel para llevar la asistencia y los packs de tu estudio: cómo usarla paso a paso, qué calcula sola y dónde se queda corta.',
  resumen:
    'Una plantilla gratuita de Excel con clientes, clases y asistencia que descuenta sola las clases de cada pack, con instrucciones paso a paso y sus límites dichos claro.',
  categoria: 'operacion',
  seccion: 'Operación',
  publicado: '2026-11-27',
  actualizado: '2026-11-27',
  consultaPrincipal: 'plantilla de control de asistencia para clases',
  consultas: [
    'control de asistencia a clases en Excel',
    'Excel para controlar la asistencia de alumnos',
    'formato de control de asistencia a clases',
    'plantilla Excel para packs de clases',
  ],
  respuesta:
    'Una plantilla de control de asistencia para clases es una hoja de cálculo donde anotás quién reserva, quién viene y quién cancela tarde, y que descuenta sola las clases de cada pack. La que te dejamos acá es gratuita, se abre en Excel o en Hojas de cálculo de Google y tiene cuatro pestañas (instrucciones, clientes, clases y asistencia) con fórmulas para las clases restantes, el estado del pack y la ocupación de cada clase.',
  entradilla:
    'Si llevás la asistencia en una libreta o en las notas del celular, esta plantilla de control de asistencia para clases te ordena lo básico: quién vino, cuántas clases le quedan a cada cliente y cómo de llenas van tus clases. Te explicamos cómo usarla y, con la misma claridad, dónde se queda corta.',
  secciones: [
    {
      id: 'descarga-la-plantilla',
      titulo: 'Descargá la plantilla de control de asistencia para clases',
      bloques: [
        {
          t: 'p',
          texto:
            'Acá la tenés: [descarga la plantilla en Excel (.xlsx)](/recursos/plantillas/control-asistencia-pilates.xlsx). Es gratuita, se descarga sin registrarte y funciona en Excel y en Hojas de cálculo de Google, que abre y edita archivos .xlsx. Está pensada para un estudio de pilates, pero sirve para cualquier clase con cupo y packs: yoga, barre o entrenamiento funcional. La plantilla llama «pack» a lo que en Argentina se dice pack o abono: es lo mismo.',
        },
        {
          t: 'p',
          texto:
            'Tiene cuatro hojas. Las columnas con la cabecera oliva las rellenás vos; las de cabecera gris son fórmulas y se calculan solas, así que no escribas encima: si lo hacés, borrás la fórmula y la hoja deja de cuadrar. La fila amarilla de cada hoja es un ejemplo; borrala o sobrescribila cuando empieces.',
        },
      ],
    },
    {
      id: 'que-incluye',
      titulo: 'Qué incluye: el formato de control de asistencia a clases',
      bloques: [
        {
          t: 'tabla',
          cabecera: ['Hoja', 'Lo que rellenás vos', 'Lo que se calcula solo'],
          filas: [
            ['Cómo usarla', 'Nada: son las instrucciones', '—'],
            ['Clientes', 'Nombre, teléfono, email, tipo de pack, sesiones compradas, fecha de compra y caducidad', 'Sesiones usadas (las cuenta en «Asistencia» desde la fecha de compra), sesiones restantes y estado: Activo, Agotado o Caducado'],
            ['Clases', 'ID de la clase, fecha, hora, tipo, instructor, sala y aforo', 'Reservas, asistencias y ocupación en % (asistencias entre aforo)'],
            ['Asistencia', 'Fecha, ID de la clase, cliente y si asistió: Sí, No o Canceló tarde', 'Descuenta sesión: Sí cuando asistió o canceló tarde'],
          ],
          nota: 'Estructura de la plantilla descargable de este artículo.',
        },
        {
          t: 'p',
          texto:
            'La lógica es sencilla: cada fila de «Asistencia» es un cliente en una clase. De ahí salen las sesiones que ha gastado cada una y lo llena que va cada clase, sin que tengas que sumar nada.',
        },
      ],
    },
    {
      id: 'como-usarla-paso-a-paso',
      titulo: 'Cómo usar la plantilla paso a paso',
      bloques: [
        {
          t: 'pasos',
          items: [
            {
              titulo: 'Guardá tu copia',
              texto:
                'Descargala y abrila en Excel, o subila a Google Drive y abrila con Hojas de cálculo de Google si la van a usar dos personas.',
            },
            {
              titulo: 'Da de alta a tus clientes',
              texto:
                'Una fila por cliente y pack en «Clientes»: nombre, tipo de pack, sesiones compradas, fecha de compra y caducidad. Escribí el nombre siempre igual; mejor aún, copialo de esta hoja cada vez que lo necesites en otra.',
            },
            {
              titulo: 'Creá las clases de la semana',
              texto:
                'En «Clases», una fila por sesión, con un ID que no se repita: la plantilla propone juntar fecha, hora y tipo, como 2026-10-06-0900-REF. Poné el aforo real; en reformer, el número de máquinas que funcionan.',
            },
            {
              titulo: 'Apuntá cada reserva',
              texto:
                'Cuando un cliente reserve, agregá una fila en «Asistencia» con la fecha de la clase, su ID y el nombre del cliente, escrito igual que en «Clientes». No te saltes la fecha: el pack solo cuenta las sesiones desde su fecha de compra. Dejá «Asistió» en blanco hasta que pase la clase.',
            },
            {
              titulo: 'Marcá la asistencia al acabar',
              texto:
                'Sí si vino, Canceló tarde si avisó fuera de plazo y No si no vino. En los dos primeros casos «Descuenta sesión» se pone en Sí y esa sesión sale de su pack. Si alguien falta sin avisar y en tu estudio eso cuenta como sesión gastada, marcalo como Canceló tarde, porque «No» no descuenta. Si cancela a tiempo, borra su fila y el lugar queda libre.',
            },
            {
              titulo: 'Revisá los clientes cada semana',
              texto:
                'En «Clientes» verás las sesiones restantes y el estado de cada pack. Filtrá por Agotado y Caducado y sabrás a quién escribir para renovar.',
            },
            {
              titulo: 'Mirá la ocupación',
              texto:
                'En «Clases», la ocupación (asistencias entre aforo) te dice qué horarios se llenan de verdad y cuáles van flojos. Con unas semanas de datos podés decidir mejor el horario; tenés ideas en [cómo llenar las clases de horas valle](/recursos/ocupacion-clases-valle).',
            },
          ],
        },
      ],
    },
    {
      id: 'bonos-y-caducidad',
      titulo: 'Plantilla Excel para packs de clases: clases y vencimiento',
      bloques: [
        {
          t: 'p',
          texto:
            'El estado del pack sale de dos datos: la fecha de caducidad y las sesiones restantes. Si ya pasó la fecha, está Caducado, aunque le queden sesiones; si no le quedan sesiones, Agotado; si no, Activo. Y solo cuentan las sesiones desde la fecha de compra del pack.',
        },
        {
          t: 'p',
          texto:
            'Un ejemplo: un cliente compra el 1 de octubre un pack de 8 clases que vence el 31 de octubre (en la plantilla, un pack de 8 sesiones). Viene 6 veces y cancela tarde una: la plantilla le descuenta 7 y le queda 1. Si pasa el 31 de octubre sin usarla, el pack aparece como Caducado.',
        },
        {
          t: 'nota',
          titulo: 'La cancelación tarde, según tu política',
          texto:
            'La plantilla descuenta la sesión cuando alguien cancela tarde. Si en tu estudio no cobrás las cancelaciones tardías, marcalas como No, o cambiá la regla de la columna «Descuenta sesión», como explica la propia plantilla. Lo importante es aplicar la misma regla a todas; tenés ideas en [cómo reducir las cancelaciones de último momento](/recursos/reducir-cancelaciones-ultima-hora).',
        },
        {
          t: 'p',
          texto:
            'Cuando un cliente renueve, agregá otra fila en «Clientes» con su mismo nombre, el pack nuevo y su fecha de compra: como cada fila solo cuenta desde su fecha de compra, el pack nuevo empieza de cero. Dejá la fila anterior como historial, pero no la mires para saber lo que le queda, porque sigue sumando las clases nuevas. Si todavía estás decidiendo qué packs vender y a qué precio, lee [cómo armar los packs de pilates](/recursos/bonos-de-pilates).',
        },
      ],
    },
    {
      id: 'lo-que-no-hace',
      titulo: 'Excel para controlar la asistencia de alumnos: lo que no hace',
      bloques: [
        {
          t: 'p',
          texto:
            'Una hoja de cálculo ordena, pero no trabaja por vos. Antes de confiarle tu estudio, conoce sus límites:',
        },
        {
          t: 'lista',
          items: [
            '**No avisa a nadie.** Ni al cliente cuyo pack vence mañana ni a la siguiente de la lista cuando se libera un lugar. Los mensajes los mandás vos.',
            '**No cobra.** Podés anotar quién ha pagado, pero el cobro, el recibo y la factura van por otro lado.',
            '**No hay lista de espera.** Ves que una clase está llena comparando «Reservas» con el aforo, pero la hoja no guarda el orden de quién esperaba ni ofrece el lugar a nadie.',
            '**Se desincroniza si la usan dos personas.** Si recepción y un instructor trabajan cada una con su copia, van a terminar con dos versiones distintas. Compartirla en Hojas de cálculo de Google ayuda, porque editan el mismo archivo, pero nada impide que dos personas den el mismo último lugar a la vez.',
            '**Depende de que escribas igual.** Para una fórmula, «Lucía G.» y «Lucia G.» son dos clientes distintos, y la sesión no se descuenta donde toca.',
            '**Tiene las filas contadas.** Las columnas grises traen la fórmula puesta en un número limitado de filas; cuando llegues al final, copiala hacia abajo o empezá un archivo nuevo cada trimestre.',
          ],
        },
        {
          t: 'nota',
          titulo: 'Y los datos de tus clientes',
          texto:
            'Nombre, teléfono y correo son datos personales para la Ley 25.326: guardá el archivo con contraseña (la ley te pide medidas de seguridad, artículo 9) y no agregues columnas de salud (lesiones, embarazo, patologías), que son datos sensibles con protección especial (artículos 2 y 7). Las bases de datos con datos personales se inscriben en el registro de la Agencia de Acceso a la Información Pública (AAIP, artículo 21).',
        },
      ],
    },
    {
      id: 'cuando-pasar-a-un-software',
      titulo: 'Cuándo pasar de la hoja a un software',
      bloques: [
        {
          t: 'p',
          texto:
            'La plantilla aguanta bien mientras la lleve una sola persona y tus clientes reserven por mensaje. Estas son las señales de que se te ha quedado corta:',
        },
        {
          t: 'lista',
          items: [
            'Actualizarla después de cada clase se te acumula.',
            'Hay más de una persona anotando reservas.',
            'Te escriben para preguntar cuántas sesiones les quedan.',
            'Tenés lista de espera y se te escapan lugares.',
            'Cobrás cuotas mensuales y cada mes persigues pagos.',
          ],
        },
        {
          t: 'p',
          texto:
            'En ese punto, un programa hace lo mismo sin que lo teclees. Centra, por ejemplo, tiene [check-in y control de asistencia](/funcionalidades/control-de-asistencia), packs con vencimiento y lista de espera automática, y tus clientes reservan y cancelan solos desde el celular. Si ya tenés a tus clientes en esta plantilla, su importador lee Excel. Centra es gratis hasta 150 reservas en los últimos 30 días; y si preferís otras herramientas sin coste, mirá qué más podés montar con [software de pilates gratis](/recursos/software-pilates-gratis).',
        },
      ],
    },
  ],
  faq: [
    {
      q: '¿Cómo se hace un control de asistencia a clases en Excel?',
      a: 'Con tres tablas relacionadas: los clientes con su pack, las clases con su aforo y una fila por cada cliente en cada clase con si vino, no vino o canceló tarde. Con eso, una fórmula cuenta las clases gastadas y otra calcula la ocupación. Es lo que trae la plantilla de este artículo, lista para usar.',
    },
    {
      q: '¿La plantilla funciona en Google Sheets?',
      a: 'Sí. Hojas de cálculo de Google abre, edita y convierte archivos .xlsx. Si la van a usar varias personas, subila a Drive y compártela: así editan todas el mismo archivo en lugar de copias distintas.',
    },
    {
      q: '¿Una cancelación tarde cuenta como asistencia?',
      a: 'En la plantilla, descuenta sesión: la columna «Descuenta sesión» se pone en Sí cuando el cliente asistió o canceló tarde. Si en tu estudio no cobrás las cancelaciones tardías, marcalas como No.',
    },
    {
      q: '¿Puedo llevar los packs de varias clases con esta plantilla?',
      a: 'Sí. Cada cliente tiene tipo de pack (tu pack), sesiones compradas, fecha de compra y caducidad, y la hoja calcula las clases usadas, las restantes y si el pack está activo, agotado o caducado.',
    },
    {
      q: '¿Puedo guardar los datos de mis clientes en un Excel?',
      a: 'Sí, cumpliendo la Ley 25.326 de Protección de los Datos Personales: guardá solo lo necesario, protege el archivo, no incluyas datos de salud e inscribe la base en el registro de la AAIP. Si tenés dudas, consulta con un abogado o en la propia AAIP.',
    },
    {
      q: '¿Cada cuánto hay que actualizar la hoja de asistencia?',
      a: 'Después de cada clase. Si lo dejás para el final de la semana, olvidarás quién canceló tarde y los packs dejarán de cuadrar.',
    },
  ],
  fuentes: [
    { titulo: 'Google Docs Editores: trabajar con archivos de Office en Hojas de cálculo de Google', url: 'https://support.google.com/docs/answer/6055139?hl=es', consultada: '2026-09-25' },
    { titulo: 'Infoleg: Ley 25.326 de Protección de los Datos Personales (arts. 2, 7, 9 y 21)', url: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/60000-64999/64790/texact.htm', consultada: '2026-11-27' },
    { titulo: 'Agencia de Acceso a la Información Pública (AAIP): protección de datos personales', url: 'https://www.argentina.gob.ar/aaip', consultada: '2026-11-27' },
  ],
  relacionadas: [
    '/funcionalidades/control-de-asistencia',
    '/recursos/software-pilates-gratis',
    '/recursos/bonos-de-pilates',
    '/recursos/reducir-cancelaciones-ultima-hora',
  ],
  cta: {
    titulo: 'Cuando la hoja se te quede pequeña',
    texto:
      'Empezá gratis con Centra, sin tarjeta: check-in y control de asistencia, packs con vencimiento y lista de espera automática. Si venís de esta plantilla, podés importar tu Excel.',
  },
  revision: [
    'Datos personales: Ley 25.326 (arts. 2, 7, 9 y 21); que lo revise un abogado. Las columnas de la plantilla siguen diciendo «pack»: el texto lo aclara.',
    'El texto se ha cotejado con public/recursos/plantillas/control-asistencia-pilates.xlsx tal como estaba el 25-sep-2026 (hojas, columnas, fórmulas de «Sesiones usadas», «Estado», «Reservas», «Asistencias», «Ocupación %» y «Descuenta sesión»). Si se regenera la plantilla, volver a cotejarlo.',
    'La plantilla trae fórmulas en las filas 2 a 301 de cada hoja (rangos de COUNTIFS hasta la 5.001); el texto no da la cifra para no quedarse desfasado.',
    'Tras renovar un pack, la fila del pack anterior sigue sumando las clases nuevas (cuenta desde su propia fecha de compra); el texto lo advierte.',
  ],
};

export default articulo;
