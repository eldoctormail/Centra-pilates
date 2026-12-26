// ─────────────────────────────────────────────────────────────────────────────
// El currículo de «Primeros pasos»: qué se le enseña a una propietaria nueva.
//
// ── Por qué existe ───────────────────────────────────────────────────────────
// Lo que había respondía a «¿qué te falta configurar?» y lo respondía bien: 17
// pasos, cada uno con su `done` derivado de datos reales. Lo que no respondía
// —ni intentaba— es «¿qué es esto y por qué me importa?». Una propietaria que
// nunca ha usado Centra entraba directamente a una lista de tareas de un
// producto que todavía no conocía.
//
// Esto es la capa que faltaba. NO duplica el progreso: cada capítulo declara de
// qué pasos de `lib/onboarding.ts` depende (`pasos`), y el estado sale de allí.
// Si algún día se añade un paso, aquí solo hay que decir en qué capítulo vive.
//
// ── Reglas al escribir contenido ─────────────────────────────────────────────
// 1. Solo lo que EXISTE. Nada de «próximamente». Si una función está congelada
//    (`lib/frozen-features.ts`), tras un feature flag o en mantenimiento, no se
//    cuenta — enseñar una puerta cerrada es peor que no mencionarla.
// 2. Cada capítulo dice el QUÉ, el CÓMO y el PORQUÉ. El porqué es el que
//    convence: «sin clases en el calendario tu página no tiene nada que
//    enseñar» mueve más que «ve a Calendario».
// 3. El orden no es el del menú: es el orden en que se desbloquean las cosas.
// 4. Los enlaces son reales y están comprobados por `curriculo.test.ts`.
//
// ── El orden lo decidió el dato, no el gusto ─────────────────────────────────
// Medido en producción el 12-sep-2026 sobre los 13 estudios: 13 tienen salas,
// 12 un tipo de clase, 10 una instructora, y solo **6 tienen una sola clase
// programada**. Ahí se cae la mitad, y por eso «Pon tu horario en pie» es el
// capítulo más desarrollado de los quince.
//
// Y el NIF, que la lista anterior pedía como PRIMER paso, lo tienen 4 de 13 —
// menos que los estudios que ya han recibido una reserva (5). Tiene sentido:
// para abrir reservas no hace falta NIF, hace falta para FACTURAR. Empezar por
// lo fiscal es empezar por donde no sigue casi nadie, así que se ha movido a su
// propio capítulo.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Cuánto urge.
 *
 * `esencial` NO es «lo importante»: es lo que hace falta para que alguien pueda
 * reservar. Ni Stripe ni el NIF están ahí — se comprobó contra el camino real
 * (`crearReservaPublica` → RPC `reservar_plaza`) que no hacen falta, y un
 * candado falso le dice a un estudio que cobra en mostrador que le falta algo
 * que no le falta.
 */
import { FUNCIONES_DE_ESPANA } from '../locale.ts';
import { HREF_CONECTAR_PASARELA, NOMBRE_PASARELA } from '../pasarela.ts';

export type NivelGuia = 'esencial' | 'recomendado' | 'avanzado';

export const ETIQUETA_NIVEL: Record<NivelGuia, string> = {
  esencial: 'Para empezar',
  recomendado: 'Cuando ya rueda',
  avanzado: 'Para exprimirlo',
};

export const EXPLICACION_NIVEL: Record<NivelGuia, string> = {
  esencial: 'Lo mínimo para que un cliente pueda reservar. Nada más.',
  recomendado: 'Cobrar, facturar y que tus clientes tengan su app. No corre prisa el primer día.',
  avanzado: 'Lo que descubrís cuando el estudio ya funciona y querés que funcione mejor.',
};

export interface AccionGuia {
  label: string;
  /** A dónde lleva. Ausente si la acción no navega (ver `tour`). */
  href?: string;
  /** Abre en pestaña nueva: hoy solo la página pública del propio estudio. */
  externo?: boolean;
  /**
   * Arranca el tour guiado en vez de navegar. Es una acción, no un destino, y
   * disfrazarla de `?tour=1` obligaba a la portada a leer la query para algo
   * que ya sabe hacer — y a que el guarda de enlaces tuviera que perdonar una
   * URL que no lleva a ninguna parte.
   */
  tour?: true;
}

export interface ApartadoGuia {
  titulo: string;
  /** El cuerpo. Una o dos frases; si necesita más, probablemente sean dos apartados. */
  texto: string;
}

export interface CapituloGuia {
  id: string;
  /** '01'…'15'. Va en pantalla: da sensación de recorrido con final. */
  numero: string;
  titulo: string;
  /** Una línea para la portada. Lo que sabrá hacer, no lo que va a leer. */
  resumen: string;
  nivel: NivelGuia;
  minutos: number;
  /** Bullets de «qué vas a aprender», antes de decidir si entra. */
  queAprendes: string[];
  /** El porqué, en una frase. Es lo que convence de hacerlo AHORA. */
  porQue: string;
  apartados: ApartadoGuia[];
  acciones: AccionGuia[];
  consejo?: string;
  /**
   * Ids de pasos de `lib/onboarding.ts` que este capítulo enseña. De aquí sale
   * el estado del capítulo — nunca de un flag ni de «he leído esto».
   * Vacío = capítulo puramente explicativo, sin nada que completar.
   */
  pasos: string[];
}

export const CAPITULOS: CapituloGuia[] = [
  // ── 01 ─────────────────────────────────────────────────────────────────────
  {
    id: 'conoce-tentare',
    numero: '01',
    titulo: 'Conocé Centra',
    resumen: 'El mapa antes que el camino: cómo está organizado y dónde está cada cosa.',
    nivel: 'esencial',
    minutos: 4,
    queAprendes: [
      'Qué hace Centra por vos y qué sigue siendo cosa tuya',
      'Las seis zonas del panel y qué vive en cada una',
      'Por dónde empezar y qué podés dejar para más adelante',
    ],
    porQue: 'Cinco minutos acá te ahorran buscar a ciegas durante semanas.',
    apartados: [
      {
        titulo: 'Qué es Centra',
        texto: 'Es el sitio donde vive tu estudio: tu horario, tus clientes, sus packs, sus reservas y su dinero. Vos decidís las reglas una vez; a partir de ahí tus clientes reservan solas desde su celular y vos dejás de llevar la cuenta en una libreta o en un grupo de WhatsApp.',
      },
      {
        titulo: 'Las seis zonas del panel',
        texto: 'Arriba del todo, tu Resumen y Rendimiento: lo que hay que mirar hoy, lo que trabaja solo y lo que te trae clientes. Operación, lo de cada día: calendario, turnos, tus clientes y la mensajería. Equipo, quién da las clases y quién cubre a quien falta. Negocio, cobros, caja, membresías, informes y el cierre de año. Estudio, la configuración y tu suscripción. Y el buscador (⌘K) llega a cualquier sitio escribiendo dos palabras, también a un ajuste: escribí «IVA» y te lleva a tus datos fiscales.',
      },
      {
        titulo: 'Tu menú empieza con lo justo',
        texto: 'En un estudio nuevo, el menú trae solo lo que hace falta para abrir: calendario, clientes, mensajería, equipo, cobros, membresías y traer tus datos. Turnos, Informes, Rendimiento, Festivos y Apps te esperan en «Módulos», abajo del todo: activa cada uno el día que lo vayas a usar y saldrá en el menú de tu equipo. Quitarlo no borra nada.',
      },
      {
        titulo: 'Empezá por lo que desbloquea el resto',
        texto: 'El orden de esta guía no es caprichoso: sin salas no podés decir cuánta gente cabe, sin tipos de clase no podés programar, y sin clases programadas la app de tus clientes no tiene nada que enseñar. Los cinco primeros capítulos son ese camino. El resto puede esperar a la semana que viene.',
      },
      {
        titulo: 'No necesitás configurarlo todo para empezar',
        texto: FUNCIONES_DE_ESPANA
          ? 'Para que un cliente reserve no hace falta ni Stripe ni tu CUIT. Podés abrir hoy cobrando en el mostrador y dejar lo de cobrar por internet para cuando te apetezca.'
          : 'Para que un cliente reserve no hace falta ni Mercado Pago ni tu CUIT. Podés abrir hoy cobrando en el mostrador y dejar lo de cobrar por internet para cuando te apetezca.',
      },
    ],
    acciones: [{ label: 'Ver un tour del panel', tour: true }, { label: 'Elegir mis módulos', href: '/explorar-funciones' }],
    consejo: 'Si venís de otro software, no empieces metiendo datos a mano: en «Traer mis datos» se suben tus clientes, packs, horario y reservas de una vez, y se puede deshacer.',
    pasos: [],
  },

  // ── 02 ─────────────────────────────────────────────────────────────────────
  {
    id: 'tu-estudio',
    numero: '02',
    titulo: 'Tu estudio y tus espacios',
    resumen: 'El nombre que ven tus clientes, tus horarios de apertura y las salas donde entrenan.',
    nivel: 'esencial',
    minutos: 6,
    queAprendes: [
      'Qué textos tuyos ven los clientes y dónde aparece cada uno',
      'Por qué el horario del estudio no es lo mismo que tus clases',
      'Cómo la capacidad de una sala limita cada clase',
      'Qué hacer cuando se te avería una máquina',
    ],
    porQue: 'La capacidad de la sala es el techo de todas tus clases: si está mal, cada clase que programes nacerá mal.',
    apartados: [
      {
        titulo: 'Lo que leen tus clientes',
        texto: 'En Configuración → Mi estudio escribís tu nombre, tu teléfono y tu dirección, y en Marca tu logo y los textos que aparecen en su app: cómo te presentás, tu lema, la frase de bienvenida y las normas del centro. No son adornos: son lo primero que lee alguien que todavía no te conoce.',
      },
      {
        titulo: 'Tu horario de apertura',
        texto: 'En la pestaña Horario decís a qué hora abrís y cerrás cada día de la semana. Esto no crea clases: le dice al calendario qué días estás cerrada, para que un lunes sin clases se vea como «cerrado» y no como «libre».',
      },
      {
        titulo: 'Tus salas',
        texto: 'Cada sala tiene un nombre, un color y una capacidad. La capacidad es la que manda: si tu sala Reformer tiene 8 lugares, ninguna clase ahí podrá aceptar a la novena. El color no es decorativo: el calendario pinta las clases por sala, y con dos salas del mismo color deja de leerse de un vistazo.',
      },
      {
        titulo: 'Cuando se avería una máquina',
        texto: 'En la misma pantalla podés registrar una avería con la sala, el motivo y hasta cuándo. Mientras dure, todas las clases de esa sala tienen un lugar menos automáticamente. No hay que tocar clase por clase.',
      },
      {
        titulo: 'Cerrar por vacaciones',
        texto: 'Si cerrás unos días, decilo en «Cerrar el centro», dentro de Mi estudio. Centra cancela las clases de esas fechas, avisa a quien tuviera reserva, devuelve las sesiones de pack y, esto es lo que nadie hace a mano, alarga la caducidad de los packs y las recuperaciones de todas tus clientes tantos días como dure el cierre.',
      },
    ],
    acciones: [
      { label: 'Configurar mis salas', href: '/configuracion?tab=estudio&abrir=salas' },
      { label: 'Datos y textos de mi estudio', href: '/configuracion?tab=estudio' },
      { label: 'Mi horario de apertura', href: '/configuracion?tab=estudio#horario' },
    ],
    consejo: 'Si bajás la capacidad de una sala, Centra te avisa de las clases futuras que se quedarían sobrevendidas antes de guardar. Leelo: esos lugares ya están vendidos.',
    pasos: ['salas'],
  },

  // ── 03 ─────────────────────────────────────────────────────────────────────
  {
    id: 'tu-equipo',
    numero: '03',
    titulo: 'Tu equipo',
    resumen: 'Quién trabaja con vos, qué puede ver cada una y cómo se cubren las bajas.',
    nivel: 'esencial',
    minutos: 8,
    queAprendes: [
      'Los cuatro roles y qué ve cada uno',
      'Por qué la disponibilidad de tus instructores hace trabajar al buscador de sustitutas',
      'Cómo se gestionan vacaciones y bajas',
      'Cómo sabe Centra qué clases dio cada una y a qué hora (contratado o autónomo)',
    ],
    porQue: 'Sin al menos un instructor no podés programar ninguna clase: toda clase necesita quien la dé.',
    apartados: [
      {
        titulo: 'Los cuatro roles',
        texto: 'Propietario lo ve todo. Responsable de sede lleva lo operativo y el equipo, pero no el dinero ni la configuración. Recepción cobra y gestiona clientes, pero no ve informes ni configuración. El instructor no ve el panel de gestión: trabaja en Centra Manager desde su celular, con sus clases, sus clientes y su disponibilidad. No es una cuestión de confianza: es que cada una vea lo suyo y no se pierda en lo demás.',
      },
      {
        titulo: 'Dar de alta a alguien',
        texto: 'En Equipo agregás a la persona con su nombre, email y rol. Si le das un email, recibe una invitación para entrar con su propia cuenta. Podés tener instructores sin cuenta, solo para asignarles clases, y darles acceso más adelante.',
      },
      {
        titulo: 'Su disponibilidad, y por qué merece la pena',
        texto: 'Cada instructor puede decir en qué franjas puede trabajar. Esto alimenta al buscador de sustitutas: cuando alguien no pueda dar una clase, Centra propone quién puede cubrirla explicándote por qué («ya ha dado esta clase 4 veces», «este mes va holgado de horas»), en vez de dejarte llamando una por una.',
      },
      {
        titulo: 'Que la rellene ella, no vos',
        texto: 'Desde Equipo podés mandarle un enlace por WhatsApp para que marque su disponibilidad ella misma, sin instalar nada y sin cuenta. Es medio minuto suyo y te ahorra la conversación entera.',
      },
      {
        titulo: 'Vacaciones y bajas',
        texto: 'Una ausencia se registra con su rango de fechas y su motivo. A partir de ahí deja de aparecer como candidata en esas fechas. Ojo: registrar una ausencia no reasigna sola las clases que ya tuviera programadas: para eso está «reasignar instructor», que pasa todas sus clases de un rango a otra persona de una vez.',
      },
      {
        titulo: 'Su tarifa por hora',
        texto: 'Podés guardar la tarifa de cada instructor para preparar las liquidaciones. Solo vos y quien lleve la sede la ven; ella puede consultar la suya, pero nunca la de otra ni cambiar la propia.',
      },
      {
        titulo: 'Control horario: contratado o autónomo',
        texto: 'Cada instructor empieza sus clases desde su app («Empezar clase»); si se le olvida, la app le pregunta después si la dio. En Liquidaciones decís cómo trabaja cada una: contratada (además ficha su jornada, como exige la ley) o autónoma (no ficha y se le paga por clases). Lo revisás todo en Equipo → Tiempo trabajado, y una clase sin confirmar no deja cerrar la liquidación del mes.',
      },
    ],
    acciones: [
      { label: 'Agregar a alguien a mi equipo', href: '/equipo' },
      { label: 'Ver el buscador de sustitutas', href: '/sustituciones' },
      { label: 'Decir si son contratadas o autónomas', href: '/equipo/liquidaciones' },
    ],
    consejo: 'Aunque des clases vos sola, date de alta como instructor: tus clases necesitan a alguien asignado y así tu calendario cuadra desde el primer día.',
    // 'invitar-equipo' ya no cuenta aquí: exige más de una persona con cuenta,
    // así que una propietaria que trabaja sola no terminaba NUNCA lo esencial.
    // Se enseña en «Tu día a día», que es cuando de verdad hace falta.
    pasos: ['instructor'],
  },

  // ── 04 ─────────────────────────────────────────────────────────────────────
  {
    id: 'tus-clases',
    numero: '04',
    titulo: 'Tus clases',
    resumen: 'La diferencia entre un tipo de clase y una clase, y todo lo que un tipo decide por vos.',
    nivel: 'esencial',
    minutos: 6,
    queAprendes: [
      'Qué es un tipo de clase y por qué se crea una sola vez',
      'Qué define: duración, lugares, nivel, color e imágenes',
      'Cuándo merece la pena que una clase tenga reglas propias',
    ],
    porQue: 'Un tipo de clase se define una vez y se reutiliza en las cien clases que programes después.',
    apartados: [
      {
        titulo: 'Tipo de clase ≠ clase',
        texto: '«Reformer» es un tipo de clase: existe una vez, con su duración, su aforo y su color. «Reformer del martes a las 10:00» es una clase: una fecha concreta con su instructor y sus clientes. Primero se crea el tipo, y luego se programan todas las clases que quieras a partir de él.',
      },
      {
        titulo: 'Lo básico',
        texto: 'Nombre, cuánto dura, a quién va dirigida (nivel), cuántos clientes caben y de qué color se pinta en el calendario. Si no decís cuántas caben, se usa la capacidad de la sala, que casi siempre es lo que querés.',
      },
      {
        titulo: 'Su cara pública',
        texto: 'Cada tipo de clase puede tener su logo cuadrado y su banner ancho, una descripción y unos objetivos («ganar fuerza», «recuperarme de una lesión»). Los objetivos no son texto libre: son la lista que usa el asistente de tu página pública para recomendar clases a quien todavía no sabe cuál elegir.',
      },
      {
        titulo: 'Reglas propias, solo para la excepción',
        texto: 'Cada tipo puede sobrescribir las reglas de reserva del estudio: hasta cuándo se puede cancelar, si hace falta pack, si hay lista de espera, cuántos clientes mínimo para que salga. Cuando no lo tocás, hereda lo del estudio y te lo dice en pantalla. Empezá sin tocar nada: personaliza solo la clase que sea de verdad distinta.',
      },
      {
        titulo: 'Clases con autorización',
        texto: 'Si tenés una clase a la que no debe anotarse cualquiera (avanzado, pre y posparto), podés marcar que requiere autorización: entonces solo reservan los clientes a las que se la hayas dado una a una.',
      },
    ],
    acciones: [{ label: 'Crear un tipo de clase', href: '/configuracion?tab=clases&abrir=tipos-de-clase' }],
    consejo: 'Empieza con dos o tres tipos como mucho. Siempre podés agregar más; lo difícil es reordenar un catálogo de doce cuando ya tenés clientes reservando.',
    pasos: ['clase'],
  },

  // ── 05 ─────────────────────────────────────────────────────────────────────
  {
    id: 'tu-horario',
    numero: '05',
    titulo: 'Poné tu horario en pie',
    resumen: 'De un calendario vacío a tu semana entera programada, sin meter clase por clase.',
    nivel: 'esencial',
    minutos: 8,
    queAprendes: [
      'Crear clases que se repiten cada semana, en vez de una a una',
      'Cambiar una clase de una serie sin romper el resto',
      'Mover, duplicar y cancelar sin perder a nadie por el camino',
    ],
    porQue: 'Es el paso donde se queda la mitad de los estudios, y sin él la app de tus clientes no tiene nada que enseñar.',
    apartados: [
      {
        titulo: 'Crealas en serie, no una a una',
        texto: 'Un estudio de Pilates repite su horario cada semana. En el calendario, «Crear clase» → «Cada semana» te deja decir «los martes y jueves a las 10:00, durante doce semanas» y las crea todas de golpe. Meter cuarenta clases a mano es la razón más común de abandonar a medias.',
      },
      {
        titulo: 'Cambiar una serie sin romperla',
        texto: 'Si a partir de marzo esa clase pasa de las 10:00 a las 10:30, no hay que borrar nada: «editar la serie desde esta fecha» cambia esa clase y todas las siguientes, y deja intactas las que ya pasaron. Lo que ya ocurrió es tu historial y no se toca.',
      },
      {
        titulo: 'Mover una clase suelta',
        texto: 'En el calendario, desde la computadora o la tablet, podés arrastrar una clase: en el Día, a otra hora o a otra sala; en la Semana, a otro día a la misma hora (en el celular, abrila y, en su «⋯», «Editar esta clase»). La duración se mantiene, y si al soltarla chocara con otra clase en la misma sala, Centra te lo dice antes de guardar. Dos clases no pueden solapar en la misma sala: eso lo impide la propia base de datos, no un aviso que se pueda ignorar.',
      },
      {
        titulo: 'Cancelar una clase',
        texto: 'Al cancelar podés avisar a las anotadas y devolverles la sesión del pack. Cuando cancelás vos, lo normal es devolver: no fue decisión suya. Esa preferencia se configura una vez en las reglas de reserva y luego se aplica sola.',
      },
      {
        titulo: 'Incidencias',
        texto: 'Si en una clase pasó algo (se fue la luz, vino la mitad), podés dejar una nota en esa sesión. Es para vos y para tu equipo, no la ve el cliente.',
      },
    ],
    acciones: [
      { label: 'Ir a mi calendario', href: '/calendario' },
      { label: 'Crear clases que se repiten', href: '/calendario?recurrentes=1' },
      { label: 'Traer mi horario de otro software', href: '/calendario/importar' },
    ],
    consejo: 'No intentes dejar programado todo el año. Programa cuatro o seis semanas, comprueba que el horario funciona de verdad, y luego amplía.',
    pasos: ['horario'],
  },

  // ── 06 ─────────────────────────────────────────────────────────────────────
  {
    id: 'abre-reservas',
    numero: '06',
    titulo: 'Abrí las reservas',
    resumen: 'La app de tus clientes, el enlace que compartís y la primera reserva de verdad.',
    nivel: 'esencial',
    minutos: 4,
    queAprendes: [
      'Dónde está la app de tus clientes y cómo se comparte',
      'Qué ve un cliente que entra por primera vez',
      'Cómo meter el calendario en tu propia web',
    ],
    porQue: 'Es el momento en que Centra empieza a trabajar para vos en vez de al revés.',
    apartados: [
      {
        titulo: 'Ya tenés app, aunque no lo sepas',
        texto: 'Tu estudio tiene la app de sus clientes desde el primer día, con tu nombre y tu color. Ahí se ve tu horario y desde ahí se reserva. No hay que publicarla ni activarla: en cuanto tenés clases programadas, funciona.',
      },
      {
        titulo: `No necesitás ${NOMBRE_PASARELA} para esto`,
        texto: `Recibir reservas y cobrar por internet son dos cosas distintas. Podés abrir hoy y seguir cobrando en el mostrador; conectar ${NOMBRE_PASARELA} es el capítulo 09 y puede esperar.`,
      },
      {
        titulo: 'Compartí el enlace donde ya te buscan',
        texto: 'En la biografía de Instagram, en tu ficha de Google, en el grupo de WhatsApp de tus clientes. Entran con su email y un código, sin contraseña y sin descargarse nada. La mayoría de las primeras reservas llegan del sitio donde ya te conocían, no de gente nueva.',
      },
      {
        titulo: 'Si tenés web propia',
        texto: 'Para tu web está la página de reservas: podés incrustar el calendario dentro de ella, con tus colores y tu tipografía, de dos formas: un recuadro que se pega tal cual, o un trozo de código que se integra sin marco. La segunda necesita que autorices tu dominio. No es el enlace que repartís a tus clientes: ese es el de su app.',
      },
    ],
    acciones: [
      { label: 'Ver el enlace de la app de mis clientes', href: '/configuracion?tab=web#direccion-y-enlaces' },
      { label: 'Meter el calendario en mi web', href: '/configuracion?tab=web&abrir=widgets' },
    ],
    consejo: 'Antes de compartirlo, abrilo vos desde el celular y reservá una clase como si fueras un cliente. Es la mejor forma de ver lo que ve ella.',
    pasos: ['reservas', 'primera-reserva'],
  },

  // ── 07 ─────────────────────────────────────────────────────────────────────
  {
    id: 'reglas',
    numero: '07',
    titulo: 'Las reglas del juego',
    resumen: 'Hasta cuándo se cancela, qué pasa si no vienen, y quién se queda cuando una clase se llena.',
    nivel: 'recomendado',
    minutos: 9,
    queAprendes: [
      'La ventana de cancelación y qué pasa con la sesión del pack',
      'Cómo funciona la lista de espera y el plazo para aceptar un lugar',
      'Recuperaciones: qué son y cuándo se ganan',
      'Aprobar reservas a mano y mínimo de asistentes',
    ],
    porQue: 'Son las reglas que evitan las conversaciones incómodas: si están escritas, no hay que negociarlas cada vez.',
    apartados: [
      {
        titulo: 'La ventana de cancelación',
        texto: 'Decidís con cuántas horas de antelación se puede cancelar sin perder la sesión. Por debajo de esa ventana, la cancelación es tardía. Es la regla más importante de todas: define qué es «avisar a tiempo» en tu estudio.',
      },
      {
        titulo: 'Recuperaciones',
        texto: 'Una recuperación es una clase que un cliente se ha ganado y puede usar por encima de su límite semanal. Se gastan solas cuando choca con el tope, sin que nadie tenga que acordarse. Y si lo activás, se conceden solas al cerrar la semana a quien canceló a tiempo y se quedó sin poder recuperar el hueco.',
      },
      {
        titulo: 'Lista de espera',
        texto: 'Cuando una clase se llena, quien llega después entra en lista de espera. Si alguien cancela, el lugar pasa a la primera de la cola. De fábrica se le asigna al instante, aunque no esté mirando el celular. Podés darle en cambio un plazo para aceptar: si no responde a tiempo, pasa a la siguiente.',
      },
      {
        titulo: 'Aprobar vos cada reserva',
        texto: 'Si tu estudio funciona así, podés exigir que apruebes cada reserva. Una reserva pendiente no ocupa lugar ni gasta pack: eso se decide al aprobarla, no al pedirla.',
      },
      {
        titulo: 'Mínimo de asistentes',
        texto: 'Podés decir que una clase con menos de N anotadas no sale. Dos horas antes, si no se alcanza, se cancela sola y, como cualquier clase cancelada entera, devuelve la sesión a quien estuviera anotada salvo que lo hayas desactivado en Configuración → Cómo reservan mis clientes, en «Si se cancela una clase entera». Nadie se planta en el estudio para encontrárselo cerrado.',
      },
      {
        titulo: 'Cobrar por no venir',
        texto: 'Podés poner un importe por cancelación tardía o por no presentarse. Empieza apagado, y cuando lo encendés cada cargo espera tu aprobación salvo que le digas lo contrario. Los que esperan aparecen en Resumen, en «Lo que espera tu visto bueno», con su importe, y se aprueban ahí mismo. Solo se le puede cobrar a quien tenga tarjeta guardada y haya aceptado las condiciones.',
      },
      {
        titulo: 'El estudio manda, la clase matiza',
        texto: 'Todo esto se decide una vez para el estudio entero. Si una clase concreta necesita otra regla, se cambia solo ahí y el resto sigue heredando. No configures clase por clase: configurá el estudio y haz excepciones.',
      },
    ],
    acciones: [{ label: 'Configurar mis reglas de reserva', href: '/configuracion?tab=reservas' }],
    consejo: 'Empezá con las reglas de fábrica durante un mes. Cambiá solo lo que te haya dado un problema real: es mucho más fácil endurecer una regla que relajarla cuando tus clientes ya se acostumbraron.',
    pasos: [],
  },

  // ── 08 ─────────────────────────────────────────────────────────────────────
  {
    id: 'que-vendes',
    numero: '08',
    titulo: 'Qué vendés',
    resumen: 'Cuotas, packs y clases sueltas: qué es cada uno y cuál le conviene a tu estudio.',
    nivel: 'recomendado',
    minutos: 7,
    queAprendes: [
      'La diferencia real entre una cuota, un pack y una clase suelta',
      'Caducidades y límites semanales',
      'La matrícula, y cómo regalarla a las primeras',
    ],
    porQue: 'Sin nada que vender, cada cliente paga clase a clase y vos llevás las cuentas a mano.',
    apartados: [
      {
        titulo: 'Los tres tipos',
        texto: 'Una **cuota** se cobra sola cada mes (o trimestre, semestre o año) hasta que se den de baja. Un **pack** es un puñado de sesiones que se van gastando al reservar. Una **clase suelta** es un pago único sin renovación. La mayoría de los estudios viven de cuotas y usan packs para quien viene con menos constancia.',
      },
      {
        titulo: 'Caducidad',
        texto: 'Un pack puede caducar a los X días de comprarlo. Sin caducidad, un pack de diez sesiones comprado hace dos años sigue vivo. Ponele caducidad: es lo que convierte un pack en una razón para venir esta semana.',
      },
      {
        titulo: 'Límites semanales',
        texto: 'Podés limitar cuántas clases por semana da derecho un plan, en total o por actividad: «dos de Máquina y una de Mat». Es lo que hace que una cuota de clases ilimitadas no acabe siendo un problema de aforo.',
      },
      {
        titulo: 'Para qué clases sirve cada plan',
        texto: 'Un plan puede valer para todas tus clases o solo para algunas. Si no decís nada, vale para todas, que casi siempre es lo que querés al empezar.',
      },
      {
        titulo: 'La matrícula',
        texto: 'Un cargo único la primera vez que alguien contrata con vos. Va en un recibo aparte del de la cuota, para que las renovaciones no la vuelvan a cobrar. Y podés hacer promoción: gratis hasta una fecha, para las primeras N personas, o las dos cosas.',
      },
    ],
    acciones: [{ label: 'Crear un pack o una cuota', href: '/productos' }],
    consejo: 'Los precios que escribís llevan el IVA incluido. Cambiar el IVA general solo cambia cómo se desglosa en la factura, nunca lo que paga tu cliente.',
    pasos: ['bonos'],
  },

  // ── 09 ─────────────────────────────────────────────────────────────────────
  // Argentina (lib/locale.ts): Mercado Pago en lugar de Stripe, sin tarjeta guardada ni recibos al banco.
  FUNCIONES_DE_ESPANA ? {
    id: 'cobrar',
    numero: '09',
    titulo: 'Cobrar',
    resumen: 'Conectar Stripe, cobrar en el mostrador y saber en todo momento quién te debe.',
    nivel: 'recomendado',
    minutos: 8,
    queAprendes: [
      'Cómo conectar tu cuenta y por qué el dinero no pasa por Centra',
      'Las formas de cobrar: internet, tarjeta guardada, efectivo, Bizum, recibo bancario',
      'Dónde se ve lo que cobraste y lo que te deben',
    ],
    porQue: 'Con el cobro automático dejás de perseguir a nadie a final de mes.',
    apartados: [
      {
        titulo: 'El dinero es tuyo desde el primer momento',
        texto: 'Al conectar Stripe, los cobros entran en tu propia cuenta, no en la de Centra. No hay que introducir ninguna clave: se hace con un botón y se completa en la web de Stripe con tus datos y tu cuenta bancaria.',
      },
      {
        titulo: 'Cuando un cliente compra por internet',
        texto: 'Pagá con tarjeta desde su app o desde tu web. Se le entrega el pack o la cuota al instante, se le genera el recibo y, si tenés la facturación lista, su factura. Vos no tenés que hacer nada.',
      },
      {
        titulo: 'Cobrar en el mostrador',
        texto: 'Efectivo, Bizum, transferencia o datáfono: marcas el recibo como cobrado con el método que fuera y queda registrado igual. Centra no te obliga a cobrar por internet.',
      },
      {
        titulo: 'Quién me debe',
        texto: 'Es la pantalla que más vas a mirar. Una fila por cliente con lo que debe: le cobrás con su tarjeta ya guardada, marcas como cobrado lo que te ha pagado en mano, y preparás los recibos del mes para subirlos a tu banco.',
      },
      {
        titulo: 'Renovaciones y pagos fallidos',
        texto: 'Las cuotas generan su recibo solas cada ciclo. Si un cobro falla, se reintenta a los 3 y a los 7 días del vencimiento (tres intentos en total) antes de darlo por fallido, y se avisa al cliente la primera vez y la última. No hay que estar pendiente.',
      },
    ],
    acciones: [
      { label: 'Conectar Stripe', href: '/configuracion?tab=conexiones#integracion-stripe' },
      { label: 'Ver quién me debe', href: '/cobros' },
    ],
    consejo: 'Antes de cobrarle a nadie de verdad, hacé una compra de prueba desde tu propia página con un importe pequeño. Ver el recibo aparecer solo es la mejor forma de fiarte del sistema.',
    pasos: ['stripe', 'renovacion'],
  } : {
    id: 'cobrar',
    numero: '09',
    titulo: 'Cobrar',
    resumen: 'Conectar Mercado Pago, cobrar en el mostrador y saber en todo momento quién te debe.',
    nivel: 'recomendado',
    minutos: 8,
    queAprendes: [
      'Cómo conectar tu cuenta de Mercado Pago y por qué el dinero no pasa por Centra',
      'Las formas de cobrar: Mercado Pago, efectivo, tarjeta en el posnet y transferencia',
      'Dónde se ve lo que cobraste y lo que te deben',
    ],
    porQue: 'Con el pago desde la app dejás de perseguir a nadie a final de mes.',
    apartados: [
      {
        titulo: 'El dinero es tuyo desde el primer momento',
        texto: 'Al conectar Mercado Pago, los cobros entran en tu propia cuenta, no en la de Centra. Se conecta en Apps e integraciones › Mercado Pago, con el Access Token y la clave secreta de tu aplicación de Mercado Pago.',
      },
      {
        titulo: 'Cuando un cliente compra por internet',
        texto: 'Pagá con Mercado Pago desde su app o desde tu web. Se le entrega el pack o la cuota al instante y se le genera el recibo. Vos no tenés que hacer nada.',
      },
      {
        titulo: 'Cobrar en el mostrador',
        texto: 'Efectivo, tarjeta en el posnet, transferencia o el QR de Mercado Pago: marcas el recibo como cobrado con el método que fuera y queda registrado igual. Centra no te obliga a cobrar por internet.',
      },
      {
        titulo: 'Quién me debe',
        texto: 'Es la pantalla que más vas a mirar. Una fila por cliente con lo que debe: marcas como cobrado lo que te ha pagado en mano, y lo demás lo paga ella desde su app.',
      },
      {
        titulo: 'Renovaciones',
        texto: 'Las cuotas generan su recibo solas cada ciclo, y tu cliente lo paga desde su app con Mercado Pago. Si no lo paga, lo ves en «Quién me debe».',
      },
    ],
    acciones: [
      { label: 'Conectar Mercado Pago', href: HREF_CONECTAR_PASARELA },
      { label: 'Ver quién me debe', href: '/cobros' },
    ],
    consejo: 'Antes de cobrarle a nadie de verdad, hacé una compra de prueba desde tu propia página con un importe pequeño. Ver el recibo aparecer solo es la mejor forma de fiarte del sistema.',
    pasos: ['renovacion'],
  },

  // ── 10 ─────────────────────────────────────────────────────────────────────
  {
    id: 'tus-alumnas',
    numero: '10',
    titulo: 'Tus clientes',
    resumen: 'Su ficha, su historial y todo lo que Centra sabe de cada persona que entrena con vos.',
    nivel: 'recomendado',
    minutos: 7,
    queAprendes: [
      'Traer tus clientes de otro software en vez de teclearlas',
      'Qué hay en una ficha y quién puede ver cada parte',
      'Etiquetas, campos propios y grupos para hablarles',
    ],
    porQue: 'La ficha es de donde salen las reservas, los packs y los cobros: sin ella, lo demás no tiene a quién anotar.',
    apartados: [
      {
        titulo: 'No las teclees: traelas',
        texto: 'Si venís de otro software, «Traer mis datos» sube tus clientes, sus packs, tu horario, sus reservas y sus pagos históricos. Te enseña antes qué va a hacer, avisa de lo que no entiende, y se puede deshacer entero después. Teclear doscientas fichas a mano no es un buen primer día.',
      },
      {
        titulo: 'La ficha',
        texto: 'Cada cliente tiene su resumen, sus reservas, sus pagos, sus comunicaciones y sus documentos. Si tu estudio lleva ficha clínica, también su historial de molestias y lesiones: esa parte solo la ven vos y tus instructores, nunca recepción, y solo existe si el cliente dio su consentimiento aparte.',
      },
      {
        titulo: 'Etiquetas y campos propios',
        texto: 'Podés marcar a un cliente como VIP, embarazo, lesión o lo que necesites, y agregar campos tuyos que no vienen de serie. Aparecen en el alta y en su ficha.',
      },
      {
        titulo: 'Grupos para hablarles',
        texto: 'Podés guardar grupos con condiciones («lleva 30 días sin venir», «su pack caduca en una semana», «cumple años este mes») y usarlos para escribirles. Se recalculan solos: no es una lista que se queda vieja.',
      },
      {
        titulo: 'Consentimientos',
        texto: 'Centra lleva tres por separado: las condiciones del estudio, los datos de salud y el marketing. Sin el de marketing, ninguna campaña ni automatización comercial alcanza a esa persona. No es burocracia: es lo que te protege.',
      },
    ],
    acciones: [
      { label: 'Dar de alta a un cliente', href: '/clientas?nuevo=1' },
      { label: 'Traer mis datos de otro software', href: '/migracion' },
    ],
    consejo: 'Empezá por las que ya tenés. Las nuevas se dan de alta solas al entrar en la app de tus clientes, sin que vos toques nada.',
    pasos: ['clientes'],
  },

  // ── 11 ─────────────────────────────────────────────────────────────────────
  {
    id: 'la-app-de-tus-alumnas',
    numero: '11',
    titulo: 'La app de tus clientes',
    resumen: 'Lo que ven ellas en el celular, con tu nombre y tus colores.',
    nivel: 'recomendado',
    minutos: 6,
    queAprendes: [
      'Qué puede hacer un cliente sin escribirte',
      'Cómo se instala en su celular sin pasar por ninguna tienda',
      'Qué podés personalizar hoy',
    ],
    porQue: 'Cada cosa que un cliente resuelve sola es un WhatsApp que no tenés que contestar.',
    apartados: [
      {
        titulo: 'Qué puede hacer ella sola',
        texto: 'Reservar y cancelar, ver cuántas sesiones le quedan y cuándo le caducan, comprar un pack o una cuota, consultar sus recibos y facturas, escribirte, y llevar sus datos. Todo sin llamarte.',
      },
      {
        titulo: 'Se instala sin tienda de aplicaciones',
        texto: 'Es una web que se agrega a la pantalla de inicio del celular y desde ahí se abre como una app. No hay que buscar nada en App Store ni en Google Play, ni esperar a que aprueben una actualización.',
      },
      {
        titulo: 'Con tu cara, no con la nuestra',
        texto: 'Lleva tu nombre, tu logo y tus colores. Para tus clientes es la app de tu estudio. Hoy podés cambiar el logo, el favicon, los colores de marca y los textos que se leen al entrar.',
      },
      {
        // Decía «pones el mensaje destacado que ven al entrar y los avisos del estudio»:
        // ninguna pantalla de su app enseña ninguno de los dos (sí las tarjetas). Y
        // «tablón» es el de Comunidad, que es otra cosa y ese sí se ve.
        titulo: 'Tus tarjetas de «Descubrí»',
        texto: 'En «Contenido de tu app» (Configuración → Mi app → «Lo que enseña el inicio») publicás las tarjetas con foto que ven al entrar en su app. Cada tarjeta nace oculta: no se publica hasta que vos lo decís.',
      },
      {
        titulo: 'El editor de marca completo, ahora mismo',
        texto: 'El editor grande (tipografías, redondeos, estilos de tarjeta, bloques de la portada) está en mantenimiento mientras se rehace. Lo que ya tuvieras publicado sigue funcionando igual; lo que está cerrado es la edición.',
      },
    ],
    acciones: [
      { label: 'Publicar una tarjeta', href: '/configuracion?tab=web&abrir=contenido-de-tu-app' },
      { label: 'Mi logo y mi color', href: '/configuracion?tab=marca' },
      { label: 'El enlace de la app de mis clientes', href: '/configuracion?tab=web#direccion-y-enlaces' },
    ],
    consejo: 'Pedile a un cliente de confianza que la instale y te cuente qué no entiende. Vale más que cualquier cosa que puedas mirar vos desde el panel.',
    pasos: ['portal-contenido', 'marca'],
  },

  // ── 12 ─────────────────────────────────────────────────────────────────────
  // Argentina (lib/locale.ts): la factura de ARCA en lugar de Veri*Factu y la gestoría.
  FUNCIONES_DE_ESPANA ? {
    id: 'facturar',
    numero: '12',
    titulo: 'Facturas y contabilidad',
    resumen: 'Si Centra emite tus facturas o las hacés fuera, tus datos fiscales y el cierre para tu gestoría.',
    nivel: 'recomendado',
    minutos: 6,
    queAprendes: [
      'Qué cambia al activar Veri*Factu',
      'Qué datos hacen falta para poder facturar',
      'Cuándo se emite una factura sola y cuándo la hacés vos',
      'Cómo se le manda todo a la gestoría',
    ],
    porQue: 'Centra emite la factura de cada cobro. Lo único que necesita es tu CUIT. Veri*Factu (huella, QR y envío a la AEAT) va aparte y está desactivado de entrada.',
    apartados: [
      {
        titulo: 'Con o sin Veri*Factu',
        texto: 'En Configuración → Cobros y facturas → «Facturación» elegís si tus facturas van también a la AEAT (Veri*Factu: huella, QR y envío). Por defecto, no. Con el calendario publicado hoy obliga desde el 1 de enero de 2027 a las sociedades y desde el 1 de julio de 2027 al resto. Se activa con tu envío a la AEAT activo, y una vez que facturás con Veri*Factu la norma obliga a seguir así hasta el 31 de diciembre de ese año: confirmalo antes con tu asesoría.',
      },
      {
        titulo: 'Lo que hace falta',
        texto: 'Tu CUIT y tu razón social, en la misma pantalla, en «Datos fiscales e IVA». El CUIT se valida: uno de relleno no cuela. Sin él Centra cobra igual pero no emite ninguna factura, y te lo avisa en rojo en Facturas y en lo que espera tu visto bueno.',
      },
      {
        titulo: 'Se emiten solas',
        texto: 'Al cobrar se emite la factura, con su numeración correlativa por año, salvo si cobraste en efectivo: ahí la decidís vos, porque no todos los estudios facturan el efectivo igual. La vía manual sigue estando para cuando la quieras.',
      },
      {
        titulo: 'Rectificar',
        texto: 'Una factura emitida no se edita ni se borra: se rectifica con otra factura que la corrige, en su propia serie. Es como funciona una contabilidad que aguanta una inspección.',
      },
      {
        titulo: 'Tu gestoría',
        texto: 'En Cierre de año preparás el resumen de un año o de un trimestre y se lo mandás a tu gestoría con su CSV. Podés dejarlo automático cada trimestre y olvidarte.',
      },
    ],
    acciones: [
      { label: 'Activar o no Veri*Factu', href: '/configuracion?tab=cobros#facturacion' },
      { label: 'Poner mis datos fiscales', href: '/configuracion?tab=cobros#datos-fiscales' },
      { label: 'Ver mis facturas', href: '/cobros?tab=facturas' },
      { label: 'Cierre para la gestoría', href: '/cierre' },
    ],
    consejo: 'Poné tu CUIT antes de tu primera venta. Las facturas se numeran en orden y con fecha: rellenar hacia atrás lo que se cobró sin facturar es mucho más incómodo que dedicarle dos minutos hoy.',
    pasos: ['estudio'],
  } : {
    id: 'facturar',
    numero: '12',
    titulo: 'Facturas y contabilidad',
    resumen: 'La factura electrónica de ARCA desde cada recibo, tus datos fiscales y lo que le pasás a tu contador.',
    nivel: 'recomendado',
    minutos: 6,
    queAprendes: [
      'Cómo se conecta Centra con ARCA',
      'Qué factura sale: C, B o A',
      'Cómo se emite desde un recibo cobrado',
      'Qué le pasás a tu contador',
    ],
    porQue: 'Centra emite la factura electrónica de ARCA, con CAE y QR, desde cada recibo cobrado. Se configura una vez, con tu CUIT, un punto de venta y un certificado.',
    apartados: [
      {
        titulo: 'Conectar con ARCA',
        texto: 'En Configuración → Cobros y facturas → «Factura electrónica de ARCA» cargás tu CUIT, tu condición (monotributo o responsable inscripto) y un punto de venta «RECE para aplicativo y web services». Centra genera el pedido de certificado: lo subís a ARCA y pegás el certificado que te devuelve. Empezá en el entorno de prueba.',
      },
      {
        titulo: 'Qué factura sale',
        texto: 'Monotributo: factura C. Responsable inscripto: A a otro responsable inscripto o a un monotributista, y B al resto. Siempre va la condición frente al IVA de quien la recibe; a un consumidor final se lo puede dejar sin identificar por debajo de $ 10.000.000.',
      },
      {
        titulo: 'Desde cada recibo',
        texto: 'En un recibo cobrado, «Emitir factura de ARCA». Ves la letra y los importes antes de emitir, y sale con su CAE y su QR. Si ARCA no contesta, queda pendiente y el siguiente intento la completa sin duplicarla.',
      },
      {
        titulo: 'Anular',
        texto: 'Una factura emitida no se edita ni se borra. Si devolvés el pago, en el recibo aparece «Emitir nota de crédito de ARCA» por lo devuelto; para corregirla sin devolución, la nota se hace desde ARCA.',
      },
      {
        titulo: 'Tu contador',
        texto: 'Las facturas quedan en ARCA: tu contador las ve en «Mis Comprobantes». En Cobros → Facturas descargás lo cobrado por trimestre.',
      },
    ],
    acciones: [
      { label: 'Configurar la factura de ARCA', href: '/configuracion?tab=cobros#factura-electronica' },
      { label: 'Poner mis datos fiscales', href: '/configuracion?tab=cobros#datos-fiscales' },
      { label: 'Ver mis cobros', href: '/cobros' },
    ],
    consejo: 'Probá primero en el entorno de prueba: emití dos o tres facturas y recién después pasá a producción, con su propio certificado.',
    pasos: ['estudio'],
  },


  // ── 13 ─────────────────────────────────────────────────────────────────────
  {
    id: 'dia-a-dia',
    numero: '13',
    titulo: 'Tu día a día',
    resumen: 'Lo que abrirás cada mañana cuando todo esté en marcha.',
    nivel: 'avanzado',
    minutos: 6,
    queAprendes: [
      'Qué mirar al abrir el panel',
      'Pasar lista y qué desencadena',
      'Qué hacer cuando un instructor no puede venir',
    ],
    porQue: 'Cuando el estudio ya rueda, Centra deja de ser algo que configurás y pasa a ser algo que usás cinco minutos al día.',
    apartados: [
      {
        titulo: 'Tu inicio',
        texto: 'Lo primero es la agenda de hoy: qué clases hay, quién las da y cuánta gente viene. Debajo, lo que necesita tu atención. Podés reordenar y ocultar las secciones para que lo primero sea lo que vos mirás.',
      },
      {
        titulo: 'Pasar lista',
        texto: 'Marcar quién vino no es cosmético: la asistencia dispara los créditos, las rachas y los logros de tus clientes. Podés marcarlo a mano, escanear su pase, o dejar que se dé por asistido al terminar la clase. Y se puede decidir clase por clase: en un Reformer de seis sí, en un Mat de veinticinco quizá no.',
      },
      {
        titulo: 'Una baja de última hora',
        texto: 'El instructor avisa desde su celular sin entrar al panel, o lo marcás vos. Centra propone quién puede cubrirla y por qué, y según cómo lo tengas configurado las contacta solo o espera tu visto bueno.',
      },
      {
        titulo: 'Rellenar un hueco',
        texto: 'Si una clase de mañana va vacía, podés avisar a los clientes que encajan con esa franja, por WhatsApp o por email. Solo llega a quien aceptó recibir ese tipo de avisos.',
      },
      {
        titulo: 'Cuando el equipo crece',
        texto: 'Si alguien más va a llevar el mostrador o dar clases, dale su propia cuenta desde Equipo. Cada una ve solo lo suyo, y así las bajas, la disponibilidad y las sustituciones las gestiona cada instructor desde su celular en vez de pasar por vos.',
      },
    ],
    acciones: [
      { label: 'Ver mi inicio', href: '/dashboard' },
      { label: 'Ver mi calendario', href: '/calendario' },
      { label: 'Invitar a mi equipo', href: '/equipo' },
    ],
    pasos: ['invitar-equipo'],
  },

  // ── 14 ─────────────────────────────────────────────────────────────────────
  {
    id: 'que-trabaje-solo',
    numero: '14',
    titulo: 'Que trabaje solo',
    resumen: 'Los avisos y las rutinas que dejás puestos una vez y siguen funcionando.',
    nivel: 'avanzado',
    minutos: 5,
    queAprendes: [
      'Qué hace Centra solo y qué dos automatizaciones merecen la pena desde el principio',
      'Cómo se conecta WhatsApp',
      'Qué correos ven tus clientes y cómo cambiarlos',
    ],
    porQue: 'Cada aviso automático es una tarea que dejás de hacer todas las tardes.',
    apartados: [
      {
        titulo: 'Lo que ya va solo',
        texto: 'No tenés que encender nada para lo básico: Centra recuerda cada clase a quien ha reservado, confirma las reservas, pasa el lugar libre a la lista de espera, avisa del pack que se acaba y reintenta los cobros que fallan. Las automatizaciones son para lo que depende de cómo trabajás vos.',
      },
      {
        titulo: 'Recuperar a quien no viene',
        texto: 'Preguntá cómo está quien lleva días sin aparecer, antes de que se convierta en una baja. Recuperar a un cliente cuesta mucho menos que conseguir una nueva.',
      },
      {
        titulo: 'Acompañar a las nuevas',
        texto: 'Anima a reservar a quien se acaba de dar de alta y todavía no ha venido. La primera clase es el momento en que un cliente decide si se queda.',
      },
      {
        titulo: 'WhatsApp',
        texto: 'Se conecta con tu propia cuenta de WhatsApp Business, así que los mensajes salen de tu número. Los mensajes automáticos usan plantillas que Meta tiene que aprobar antes; sin la plantilla aprobada, ese aviso no sale por WhatsApp.',
      },
      {
        titulo: 'Los correos',
        texto: 'Bienvenida, reserva confirmada, recordatorio, clase cancelada, lugar liberado y pago fallido se pueden reescribir enteros: asunto, texto, botón y color. Y cualquiera se puede apagar si preferís no mandarlo.',
      },
    ],
    acciones: [
      { label: 'Activar mis automatizaciones', href: '/rendimiento?tab=autopilot' },
      { label: 'Mis correos', href: '/configuracion?tab=comunicacion&abrir=correos-automaticos' },
      { label: 'Conectar WhatsApp', href: '/configuracion?tab=conexiones#integracion-whatsapp' },
    ],
    consejo: 'Empezá por recuperar a quien no viene y vive con ello dos semanas. Encender cinco cosas a la vez hace imposible saber cuál funcionó.',
    pasos: ['ausencias', 'nuevas'],
  },

  // ── 15 ─────────────────────────────────────────────────────────────────────
  {
    id: 'entiende-tu-negocio',
    numero: '15',
    titulo: 'Entiende tu negocio',
    resumen: 'Qué clases dan dinero, quién se está yendo y qué merece la pena hacer esta semana.',
    nivel: 'avanzado',
    minutos: 6,
    queAprendes: [
      'Qué mide cada informe',
      'Qué es Rendimiento y en qué se diferencia de un panel de gráficas',
      'Cómo llevarte tus datos cuando quieras',
    ],
    porQue: 'Un estudio pequeño no se pierde por falta de datos: se pierde por no mirar los dos que importan.',
    apartados: [
      {
        titulo: 'Informes',
        texto: 'Lo cobrado en la semana, el mes, el trimestre o el año frente al mismo tramo del anterior, y por qué entró; la ocupación de cada tipo de clase; quién viene más, y quién sigue viniendo según el mes en que empezó; y el margen por clase. Ese último es el que más sorprende: enseña qué clases pagan el alquiler y cuáles no.',
      },
      {
        titulo: 'Rendimiento',
        texto: 'No es solo un tablero de gráficas: en Oportunidades, un motor mira tus datos dos veces al día y te dice qué merece la pena atender. Como mucho te interrumpe con una sola cosa al día, y si no hay nada que valga la pena, se calla. El silencio también es una respuesta.',
      },
      {
        titulo: 'Tu equipo',
        texto: 'Podés ver retención y conversión por instructor, y si demasiadas clientes dependen de una sola persona. Con pocos datos no inventa un número: dice que no lo sabe.',
      },
      {
        titulo: 'Tus datos son tuyos',
        texto: 'En Configuración → Datos y seguridad te llevás tus datos cuando quieras: un archivo por tabla que abre Excel. Y la Libreta imprime tu estudio entero (cada cliente con su plan, sus sesiones y su lugar) en papel. Está ahí para que nunca te sientas atrapada.',
      },
    ],
    acciones: [
      { label: 'Ver mis informes', href: '/informes' },
      { label: 'Ver mis oportunidades', href: '/rendimiento?tab=oportunidades' },
    ],
    pasos: [],
  },
];

/** Índice por id, para resolver un capítulo desde la ruta sin recorrer la lista. */
export function capituloPorId(id: string): CapituloGuia | undefined {
  return CAPITULOS.find(c => c.id === id);
}

/** Los capítulos de un nivel, en orden. */
export function capitulosDeNivel(nivel: NivelGuia): CapituloGuia[] {
  return CAPITULOS.filter(c => c.nivel === nivel);
}

export const NIVELES: NivelGuia[] = ['esencial', 'recomendado', 'avanzado'];
