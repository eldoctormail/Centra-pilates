// Todo el texto de la maqueta, en español, en UN sitio: para corregir una frase se toca aquí y nada más. Solo importa el correo de contacto (lib/legal-info.ts), el país y la moneda.
// La estructura y los mensajes salen del diseño de Figma (que está en inglés); el español es traducción, con cuatro cambios
// de fondo que hay que conocer:
//   · PRECIOS: los planes del diseño (Starter/Professional/Business, 19/49/99 $) eran de ejemplo y no son los de Centra. Aquí
//     van los reales (lib/billing/entitlements.ts → `PLAN_INFO`): Founding Studio, Estudio y Cadena, en euros. Las filas de
//     cada plan son las que el producto cumple hoy (y nada de «sustituciones» ni de lo congelado).
//   · CONFIANZA: «Trusted by thousand of countries» y sus marcas (Puma, Nike…) eran de relleno: aquí van los logos de los
//     estudios que ya trabajan con Centra y dieron su consentimiento, o la sección no se pinta.
//   · HÉROE: ya no es el del diseño (desde el 25-dic-2026): la foto que eligió el fundador con el producto real alrededor.
//   · FAQ: el diseño solo enseña la respuesta de «¿Cómo se gestionan los pagos?»; las otras cuatro son nuestras y dicen solo
//     lo que el producto hace hoy.
//
// Dic-2026: «Funciones» y «Ventajas» (el mosaico de tarjetas del diseño) dejan su sitio a DIA, PRODUCTO y CAMBIO: el día de un estudio,
// el panel de verdad y el paso desde otro programa. El 25-dic-2026 cambian el héroe y la franja de logos, y entra DIFERENCIA.
import { LEGAL } from '@/lib/legal-info';

import { FUNCIONES_DE_ESPANA as ES } from '@/lib/locale';
import { muestra } from '@/lib/moneda';

export const NAV = {
  enlaces: [
    { texto: 'Producto', href: '/funcionalidades' },
    { texto: 'Precios', href: '/precios' },
    { texto: 'Soluciones', href: '/soluciones' },
  ],
  login: { texto: 'Entrar', href: '/login' },
  empezar: { texto: 'Empezar gratis', href: '/crear-estudio' },
} as const;

// El héroe (25-dic-2026): qué es Centra, dicho a la primera, y el producto a la vista. El <h1> es la categoría que se busca, entera y en
// grande; la definición va en la frase de debajo. Fuera el césped, el lema «Más fácil que faltar a clase.» y el segundo botón.
export const HERO = {
  titulo: 'El software de gestión para estudios de Pilates, yoga y barre.',
  texto: 'Centra reúne el calendario, las reservas por reformer, las clases fijas, los packs y los cobros en un solo panel. Y tus clientes reservan en una app con tu marca.',
  empezar: { texto: 'Empezar gratis', href: '/crear-estudio' },
  demo: { texto: '¿Preferís que te lo enseñe?', href: '#contacto' },
  // Lo que rodea a la foto (./escena-heroe.tsx). Todo inventado: el estudio de ejemplo de las capturas.
  semana: [
    { dia: 'MAR', numero: 19, hoy: true, clases: [['08:00', 'Mat', '8/12'], ['09:30', 'Reformer', '6/8'], ['11:00', 'Reformer', '7/8'], ['17:30', 'Barre', '12/12']] },
    { dia: 'MIÉ', numero: 20, hoy: false, clases: [['08:00', 'Reformer', '5/8'], ['09:30', 'Barre', '8/12'], ['11:00', 'Reformer', '7/8'], ['17:30', 'Reformer', '8/8']] },
    { dia: 'JUE', numero: 21, hoy: false, clases: [['08:00', 'Yoga', '9/12'], ['09:30', 'Reformer', '5/8'], ['11:00', 'Barre', '10/12'], ['17:30', 'Reformer', '8/8']] },
  ],
  app: {
    titulo: 'Reserva', clase: 'Reformer', cuando: 'mié 20 ene · 11:00', con: 'Marta Ruiz', sitio: 'Elegí tu sitio', boton: 'Confirmar 11:00',
    puestos: ['ocupado', 'ocupado', 'ocupado', 'suyo', 'ocupado', 'ocupado', 'ocupado', 'libre'],
  },
  cobro: { iniciales: 'NM', nombre: 'Noelia Marín', plan: 'Reformer 2 por semana', importe: muestra(119), estado: 'Cobrado' },
} as const;

export const CONFIANZA = {
  titulo: 'Unite a los estudios que ya crecen con Centra',
} as const;

// «La diferencia Centra» (texto del fundador, 25-dic-2026). Las seis piezas siguen a la MISMA persona, del primer contacto a la vuelta: es lo
// que quiere decir «conectado». Cada pieza copia lo que enseña el producto (los planes y el equipo son los de las capturas) y cada frase
// consta en la página que enlaza.
export const DIFERENCIA = {
  etiqueta: 'La diferencia Centra',
  titulo: ['Un estudio más conectado.', 'Un negocio que funciona mejor.'],
  texto: [
    'Desde el primer contacto hasta la fidelización de tus clientes, Centra conecta las reservas, los pagos, las membresías, el marketing y la gestión de tu equipo en una sola plataforma diseñada para estudios de Pilates, yoga y fitness boutique.',
    'Automatizá las tareas del día a día y dedicá más tiempo a tus clientes, a tu comunidad y al crecimiento de tu estudio.',
  ],
  ejemplo: 'Noelia y las cifras son un ejemplo.',
  pasos: [
    { id: 'prueba', titulo: 'Te descubre y prueba', texto: 'Reserva su clase de prueba desde tu web. Una por persona.', enlace: { href: '/funcionalidades/clase-de-prueba', texto: 'Clase de prueba' } },
    { id: 'reserva', titulo: 'Hace su reserva sin escribirte', texto: 'Su lugar aparece en tu calendario, con la sala y el instructor.', enlace: { href: '/funcionalidades/calendario-y-salas', texto: 'Calendario y salas' } },
    { id: 'plan', titulo: 'Se queda con un plan', texto: 'Cuotas, packs y clases sueltas, con tus precios y tus reglas.', enlace: { href: '/funcionalidades/bonos-y-membresias', texto: 'Packs y membresías' } },
    { id: 'pago', titulo: 'Te paga sin que lo persigas', texto: ES ? 'Con Stripe conectado, la cuota se renueva y se cobra sola.' : 'La cuota se paga con Mercado Pago, desde la app o desde un enlace.', enlace: { href: '/funcionalidades/cobros-recurrentes', texto: 'Cobros recurrentes' } },
    { id: 'mensaje', titulo: 'Vuelve si deja de venir', texto: 'Encendés la regla una vez y le escribe con tus palabras.', enlace: { href: '/funcionalidades/automatizaciones-y-avisos', texto: 'Automatizaciones y avisos' } },
    { id: 'equipo', titulo: 'Tu equipo, al tanto', texto: 'Cada instructor ve sus clases; vos, las horas y la liquidación.', enlace: { href: '/funcionalidades/gestion-de-instructoras', texto: 'Gestión de instructores' } },
  ],
  piezas: {
    persona: { iniciales: 'NM', nombre: 'Noelia Marín' },
    prueba: { titulo: 'Tu clase de prueba', clase: 'Reformer', cuando: 'Martes 19, 18:00', plazas: 'Quedan 2 lugares', boton: `Reservar por ${muestra(10)}` },
    reserva: { hora: '18:00', clase: 'Reformer', con: 'Marta Ruiz', plazas: '7/8', otras: [{ hora: '17:30', clase: 'Barre', con: 'Hugo Sanz', plazas: '12/12' }, { hora: '19:00', clase: 'Yoga', con: 'Elena Vidal', plazas: '9/12' }] },
    plan: [{ nombre: 'Reformer 2 por semana', precio: `${muestra(119)} / mes` }, { nombre: 'Pack 10 Reformer', precio: muestra(165) }, { nombre: 'Clase suelta', precio: muestra(19) }],
    pago: [{ mes: 'Marzo', importe: muestra(119) }, { mes: 'Febrero', importe: muestra(119) }, { mes: 'Enero', importe: muestra(119) }],
    mensaje: { regla: 'Cliente ausente', estado: 'Encendida', texto: 'Hola, Noelia. Hace unas semanas que no te vemos. ¿Te guardo un lugar el martes?' },
    equipo: [{ nombre: 'Elena Vidal', clases: 13 }, { nombre: 'Marta Ruiz', clases: 12 }, { nombre: 'Hugo Sanz', clases: 11 }],
  },
} as const;

// Un día del estudio, en cuatro momentos (dic-2026). Sustituye al mosaico de «Funciones»: cada foto es una situación y la pieza de
// encima, lo que hace Centra en ella. Los nombres y las cifras de las piezas son de ejemplo (lo dice `nota`).
// ⚠️ Nada de bajas del equipo ni de quién cubre una clase: no se anuncia en la home (orden del fundador; lo vigila lib/landing/ronda-3.test.ts).
export const DIA = {
  titulo: 'Un martes en tu estudio, con Centra.',
  texto: 'Cuatro momentos de un día normal y la parte que ya no depende de vos.',
  nota: 'Los nombres y las cifras de estas imágenes son de ejemplo.',
  momentos: [
    {
      id: 'reserva', hora: '08:10', foto: 'diaAntes', titulo: 'Eligen su reformer y reservan',
      texto: 'Desde la app o desde tu página, a la hora que quieran. Si numerás los puestos de la sala, cada cliente escoge el suyo.',
      enlace: { href: '/funcionalidades/calendario-y-salas', texto: 'Ver reservas por reformer y salas' },
    },
    {
      id: 'lista', hora: '09:30', foto: 'diaClase', titulo: 'Su lugar de los martes ya está',
      texto: 'Con una cuota activa, la clase fija se reserva sola cada semana. Vos abrís la clase, pasás lista y empezás.',
      enlace: { href: '/funcionalidades/plazas-fijas', texto: 'Ver clases fijas y recuperaciones' },
    },
    {
      id: 'bono', hora: '10:25', foto: 'diaDespues', titulo: 'Cada cliente sabe lo que le queda',
      texto: 'La sesión se descuenta al confirmar la reserva, y en su app ve las que tiene y hasta cuándo.',
      enlace: { href: '/funcionalidades/bonos-y-membresias', texto: 'Ver packs, cuotas y sus límites' },
    },
    {
      id: 'espera', hora: '19:45', foto: 'diaFuera', titulo: 'Alguien cancela y vos ya saliste',
      texto: 'La lista de espera ofrece el hueco por orden, al instante o con un plazo para aceptarlo.',
      enlace: { href: '/funcionalidades/lista-de-espera', texto: 'Cómo funciona la lista de espera' },
    },
  ],
  piezas: {
    reserva: { clase: 'Reformer · 09:30', puestos: 8, ocupados: [1, 2, 5, 6, 8], elegido: 4, pie: 'Puesto 4 elegido' },
    lista: { clase: 'Reformer · 09:30', cuenta: '8 de 8', filas: [{ nombre: 'Lucía Gómez', plan: 'Clase fija' }, { nombre: 'Javier Lozano', plan: 'Pack 10' }] },
    bono: { nombre: 'Pack 10 Reformer', quedan: 6, total: 10, caduca: 'Hasta el 14 de marzo' },
    espera: { clase: 'Mat · 20:15', estado: 'Clase completa', texto: 'Carmen Prieto pasa de la lista de espera a la clase' },
  },
} as const;

// El producto en grande: capturas REALES del panel con un estudio inventado (e2e/landing-panel-capturas.spec.ts las regenera).
// Cada punto es algo que se ve en la captura o que consta en la página de función que enlaza.
export const PRODUCTO = {
  titulo: 'Miralo por dentro.',
  texto: `Antes de elegir el software de tu estudio en ${ES ? 'España' : 'Argentina'}, comprobá cómo es usarlo. Este es el panel, con los datos de un estudio de ejemplo.`,
  etiqueta: 'Pantallas del panel de Centra',
  pestanas: [
    {
      id: 'calendario', etiqueta: 'Calendario', foto: 'productoCalendario', titulo: 'La semana entera y qué clases se están llenando.',
      puntos: ['Cada clase, con sus lugares, su sala y su instructor.', 'La ocupación de cada día, arriba del todo.', 'Un aviso cuando queda una clase por pasar lista.'],
      enlace: { href: '/funcionalidades/reservas-online', texto: 'Ver las reservas online' },
    },
    {
      id: 'cobros', etiqueta: 'Cobros', foto: 'productoCobros', titulo: 'Quién pagó, quién no y qué vence esta semana.',
      puntos: [ES ? 'Con Stripe conectado y la tarjeta guardada, las cuotas se renuevan y se cobran solas.' : 'Tus clientes pagan con Mercado Pago desde la app o desde un enlace.', ES ? 'Si un cobro falla, se reintenta y al cliente le llega un aviso.' : 'Lo que está vencido queda a la vista, con el recordatorio a un toque.', ES ? 'También registrás pagos a mano o preparás la remesa SEPA para tu banco.' : 'También registrás el efectivo, el posnet y las transferencias.'],
      enlace: { href: '/funcionalidades/cobros-recurrentes', texto: 'Ver cobros y requisitos' },
    },
    {
      id: 'clientes', etiqueta: 'Clientes', foto: 'productoClientes', titulo: 'Cada cliente, con su plan y su última clase.',
      puntos: ['Su plan, lo que le queda y cuándo vino por última vez, en una sola fila.', 'Packs, cuotas y clases sueltas conviven en la misma ficha.', 'Avisos a la vista: quien viene menos o tiene un recibo sin cobrar.'],
      enlace: { href: '/funcionalidades/ficha-de-clienta', texto: 'Ver la ficha de cada cliente' },
    },
    {
      id: 'informes', etiqueta: 'Informes', foto: 'productoInformes', titulo: 'Lo que entra, lo que se llena y lo que deja cada clase.',
      puntos: ['Cobrado, ocupación y clientes nuevos, frente al mes pasado.', 'El margen de cada clase: lo que ingresa menos lo que cuesta su instructor. No incluye alquiler ni otros gastos.', `El cierre, preparado para tu ${ES ? 'gestoría' : 'contador'}.`],
      enlace: { href: '/funcionalidades/informes-y-rentabilidad', texto: 'Ver qué miden los informes' },
    },
  ],
} as const;

// Para quien ya usa otro programa (la mayoría). Las dos listas salen de lib/landing/migracion.ts, la misma fuente que la página enlazada;
// no se nombra a nadie y no se promete que la migración la hagamos nosotros.
export const CAMBIO = {
  titulo: 'Cambiar de programa, sin empezar de cero.',
  texto: 'Exportás lo que tengas en CSV o Excel, lo soltás en el panel y revisás qué va a entrar antes de confirmar. Si algo no cuadra, se deshace con un clic.',
  llevas: 'Te lo llevás',
  noLlevas: 'Se queda',
  enlace: { href: '/soluciones/cambiar-de-software', texto: 'Ver cómo se hace el cambio' },
} as const;

export const APP = {
  titulo: 'Tu estudio, en su celular.',
  texto: 'Reservan, ven su pack y reciben tus avisos desde la app Centra en Google Play. Y en el navegador, tu portal con tu nombre, tu logo y tus colores.',
  enlace: { href: '/funcionalidades/app-para-alumnas', texto: 'Ver la app y qué podés personalizar' },
  // Capturas de la app de hoy con un estudio inventado (CAPTURAS_APP, components/web/home/piezas.tsx), cada una con su descripción.
  pantallas: ['inicio', 'reservar', 'elegirReformer', 'miPlan', 'perfil'],
} as const;

export const CTA = {
  etiqueta: 'Empezá hoy',
  titulo: 'Vos, con tu gente.',
  texto: 'Las reservas, los packs, las cuotas y los avisos ya tienen quien los lleve.',
  boton: { texto: 'Empezar hoy', href: '/crear-estudio' },
} as const;

// Los planes REALES (lib/billing/entitlements.ts → PLAN_INFO: Founding Studio 29 €, Estudio 79 €, Cadena 249 €). Founding Studio
// es gratis hasta 150 reservas en los últimos 30 días. Las filas, solo lo que el producto cumple hoy.
export const PRECIOS = {
  etiqueta: 'Planes y precios',
  titulo: 'Un plan para cada etapa de tu estudio.',
  planes: [
    {
      nombre: 'Founding Studio', texto: 'Todo lo esencial, gratis hasta 150 reservas en los últimos 30 días.', precio: 'Gratis', periodo: '', boton: 'Empezar gratis', destacado: false,
      lista: ['Calendario de clases y salas', 'Reservas online con lista de espera', 'Cuotas, packs y clases sueltas', 'Cobros con tarjeta', 'App de tus clientes con tu marca'],
    },
    {
      nombre: 'Estudio', texto: 'Más herramientas para un estudio que crece.', precio: '79 €', periodo: '/ mes', boton: 'Elegir Estudio', destacado: true,
      lista: ['Todo lo de Founding Studio', 'Sin límite de clientes ni de reservas', 'Rendimiento', 'Redacción con IA', 'Más consultas al asistente'],
    },
    {
      nombre: 'Cadena', texto: 'Para quien lleva varios estudios.', precio: '249 €', periodo: '/ mes', boton: 'Hablar con el equipo', destacado: false,
      lista: ['Todo lo de Estudio', 'Varias sedes en una sola cuenta', 'Catálogo común para todas las sedes'],
    },
  ],
  etiquetaDestacado: 'PARA CRECER',
} as const;

export const FAQ = {
  etiqueta: 'Preguntas frecuentes',
  titulo: '¿Tenés dudas? Tenemos respuestas.',
  texto: '¿Querés saber más sobre Centra? Acá tenés algunas respuestas para empezar.',
  boton: { texto: 'Ver planes', href: '/precios' },
  preguntas: [
    { q: '¿Pueden mis clientes reservar clases online?', a: 'Sí. Reservan desde la página de tu estudio o desde su propia app, a cualquier hora del día.' },
    { q: '¿Cómo se gestionan los pagos?', a: 'Podés consultar el estado de los pagos y de las cuotas desde tu panel. Las opciones de pago disponibles dependen de cómo tengas configurado tu estudio.' },
    { q: '¿Cuánto se tarda en configurar mi estudio?', a: 'Podés empezar gratis y agregar tus clases, tus salas y tus planes a tu ritmo. No te ata a nada.' },
    { q: '¿Puedo gestionar cuotas y packs?', a: 'Sí. Cuotas, packs y clases sueltas viven en el mismo sitio, cada uno con sus propias reglas.' },
    { q: '¿Dónde encuentro la información de mis clientes?', a: 'En la ficha de cada cliente: su plan, sus reservas, su asistencia y sus pagos, todo junto.' },
  ],
  abierta: 1,
} as const;

export const CONTACTO = {
  etiqueta: 'Contacto',
  titulo: 'Hablemos de tu estudio.',
  texto: 'Contanos un poco cómo trabajás. Te enseñaremos cómo puede encajar Centra en tu estudio y con tus clientes.',
  listos: '¿Listo para simplificar la gestión de tu estudio? Busquemos juntos la solución adecuada.',
  boton: { texto: 'Escribir al equipo', href: `mailto:${LEGAL.email}` },
  formulario: {
    titulo: 'Planifiquemos tu siguiente paso.',
    nombre: { etiqueta: 'Nombre', marcador: 'Tu nombre' },
    estudio: { etiqueta: 'Nombre del estudio', marcador: 'El nombre de tu estudio' },
    email: { etiqueta: 'Correo electrónico', marcador: 'Tu correo electrónico' },
    tamano: { etiqueta: 'Tamaño del estudio', marcador: 'Elegí el tamaño', opciones: ['Solo yo', 'De 2 a 5 personas', 'De 6 a 15 personas', 'Más de 15', 'Varias sedes'] },
    mensaje: { etiqueta: 'Mensaje', marcador: 'Contanos sobre tu estudio y lo que necesitás…' },
    enviar: 'Pedir una demo',
    nota: 'Tus datos solo se usarán para responder a tu consulta.',
    aviso: 'Se abre tu correo con el mensaje listo para enviar.',
    enviando: 'Enviando…',
    enviadoTitulo: 'Recibido. Te escribimos pronto.',
    enviadoTexto: 'Hemos recibido tu mensaje. Te responderemos al correo que nos diste, normalmente en un día laborable.',
    errorEnvio: `No hemos podido enviar tu mensaje. Escribinos a ${LEGAL.email}.`,
    errorRed: 'No hemos podido enviarlo. Revisá tu conexión y volvé a intentarlo.',
  },
} as const;

export const PIE = {
  lema: 'Tu estudio. Tu gente. A tu manera.',
  texto: 'Gestioná tu estudio con claridad, conectá con tus clientes y hacé más lugar para crecer.',
  columnas: [
    { titulo: 'PRODUCTO', enlaces: [{ t: 'Funciones', h: '/funcionalidades' }, { t: 'Precios', h: '/precios' }, { t: 'Soluciones', h: '/soluciones' }, { t: 'Pedir una demo', h: '#contacto' }] },
    { titulo: 'EMPRESA', enlaces: [{ t: 'Contacto', h: '#contacto' }, { t: 'Seguridad', h: '/seguridad' }, { t: 'Privacidad', h: '/privacidad' }, { t: 'Cookies', h: '/cookies' }] },
    { titulo: 'RECURSOS', enlaces: [{ t: 'Centro de ayuda', h: '/ayuda' }, { t: 'Preguntas frecuentes', h: '#faq' }, { t: 'Guías', h: '/recursos' }, { t: 'Soporte', h: '/soporte' }] },
  ],
  copyright: '© 2026 Centra',
  legal: [{ t: 'Privacidad', h: '/privacidad' }, { t: 'Términos y condiciones', h: '/terminos' }],
} as const;
