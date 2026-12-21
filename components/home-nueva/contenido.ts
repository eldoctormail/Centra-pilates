// Todo el texto de la maqueta, en español, en UN sitio: para corregir una frase se toca aquí y nada más. Solo importa el correo de contacto (lib/legal-info.ts).
// La estructura y los mensajes salen del diseño de Figma (que está en inglés); el español es traducción, con cuatro cambios
// de fondo que hay que conocer:
//   · PRECIOS: los planes del diseño (Starter/Professional/Business, 19/49/99 $) eran de ejemplo y no son los de Centra. Aquí
//     van los reales (lib/billing/entitlements.ts → `PLAN_INFO`): Founding Studio, Estudio y Cadena, en euros. Las filas de
//     cada plan son las que el producto cumple hoy (y nada de «sustituciones» ni de lo congelado).
//   · CONFIANZA: «Trusted by thousand of countries» y sus marcas (Puma, Nike…) eran de relleno: aquí van los logos de los
//     estudios que ya trabajan con Centra y dieron su consentimiento, o la sección no se pinta.
//   · HÉROE: el panel que se veía en el ordenador era de otro producto (ofertas de licitaciones, en PLN): es una captura REAL
//     del panel de Centra.
//   · FAQ: el diseño solo enseña la respuesta de «¿Cómo se gestionan los pagos?»; las otras cuatro son nuestras y dicen solo
//     lo que el producto hace hoy.
// Lo de las tarjetas de «Funciones» (calendario, gráfica, importes) es ilustrativo, como en el diseño.
import { LEGAL } from '@/lib/legal-info';
import { muestra } from '@/lib/moneda';
import { FUNCIONES_DE_ESPANA as ES } from '@/lib/locale';

export const NAV = {
  enlaces: [
    { texto: 'Inicio', href: '/' },
    { texto: 'Producto', href: '/funcionalidades' },
    { texto: 'Precios', href: '#precio' },
    { texto: 'Soluciones', href: '/soluciones' },
  ],
  login: { texto: 'Entrar', href: '/login' },
  empezar: { texto: 'Empezar gratis', href: '/crear-estudio' },
} as const;

export const HERO = {
  etiqueta: 'Gestión de estudios, reinventada',
  // El <h1> ACTUAL de la home (components/web/home/Heroe.tsx): la categoría que se busca, en pequeño, y la promesa del fundador, en grande.
  categoria: 'Software de gestión para estudios de Pilates y yoga',
  promesa: ['Tu estudio sigue funcionando', 'aunque sueltes el celular.'],
  texto: `Reservas por reformer, lugares fijos, packs, cuotas y cobros en un solo panel. Para estudios de Pilates Reformer, yoga y barre en ${ES ? 'España' : 'Argentina'}.`,
  // El botón principal es empezar gratis; la demo queda como enlace pequeño debajo.
  empezar: { texto: 'Empezar gratis', href: '/crear-estudio' },
  demo: { texto: '¿Preferís que te lo enseñe?', href: '#contacto' },
  como: { texto: 'Ver cómo funciona', href: '#funciones' },
  panel: 'El panel de Centra: las clases de hoy, sus lugares y lo que falta por hacer',
} as const;

export const CONFIANZA = {
  titulo: 'Estudios que ya trabajan con Centra',
} as const;

export const FUNCIONES = {
  etiqueta: 'Funciones',
  titulo: 'Todo lo que tu estudio necesita, en un solo lugar.',
  reservas: {
    titulo: 'Cada reformer, un lugar',
    texto: 'Cada sala tiene su aforo. Si definís sus puestos, tus clientes eligen su reformer al reservar; cada tipo de clase conserva sus reglas.',
    chips: ['Aforo por sala', 'Puestos numerados', 'Reglas por clase'],
    enlace: { href: '/funcionalidades/calendario-y-salas', texto: 'Ver reservas por reformer y salas' },
    instantanea: 'Reserva al instante',
    recordatorios: 'Recordatorios automáticos',
    mes: 'octubre de 2026',
    dias: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
    numeros: [13, 14, 15, 16, 17, 18, 19],
    elegido: 16,
  },
  clases: {
    titulo: 'Su clase fija, cada semana',
    texto: 'Con una cuota activa, su lugar semanal se reserva solo. Podés pausarlo con fechas y elegir qué pasa con sus reservas si se queda sin cuota.',
    chips: ['Clase fija con cuota', 'Pausa con fechas', 'Recuperaciones con reglas'],
    enlace: { href: '/funcionalidades/plazas-fijas', texto: 'Ver clases fijas y recuperaciones' },
    panel: 'Mis clases',
    pestanas: ['Próximas', 'En curso', 'Completadas'],
    filas: [
      { nombre: 'Pilates Flow', cuando: 'Hoy', hoy: true },
      { nombre: 'Yoga de mañana', cuando: 'Mar', hoy: false },
      { nombre: 'Barre Fuerza', cuando: 'Jue', hoy: false },
    ],
    mas: 'Ver más',
  },
  clientes: {
    titulo: 'Cada cliente, más cerca',
    texto: 'Packs, cuotas y clases sueltas pueden convivir en el mismo cliente, con límites y tipos de clase distintos. Su ficha reúne reservas, asistencia y pagos.',
    chips: ['Fichas', 'Cuotas y packs', 'Asistencia', 'Reservas', 'Constancia'],
    enlace: { href: '/funcionalidades/bonos-y-membresias', texto: 'Ver packs, cuotas y sus límites' },
    lateral: 'Cliente',
    central: 'Cliente',
  },
  pagos: {
    titulo: 'Cuotas y cobros, con seguimiento',
    texto: 'Con Stripe conectado, cobra con tarjeta y revisa los reintentos cuando un pago falla. También podés registrar pagos manuales o preparar una remesa SEPA para tu banco.',
    chips: ['Tarjeta con Stripe', 'Pagos manuales', 'Remesas SEPA', 'Recibos'],
    enlace: { href: '/funcionalidades/cobros-recurrentes', texto: 'Ver cobros y requisitos' },
    recibido: 'Pago recibido',
    importe: muestra(120, 2),
    ingresos: 'Ingresos del mes',
    total: muestra(12400, 0),
    variacion: '+12 % sobre el mes pasado',
  },
  datos: {
    titulo: 'El margen de cada clase',
    texto: 'Cruza los ingresos de quienes asistieron con el coste del instructor. Consulta ocupación y margen por clase; ese margen no incluye alquiler ni otros gastos del estudio.',
    chips: ['Analítica', 'Ingresos', 'Ocupación', 'Informes', 'Actividad'],
    enlace: { href: '/funcionalidades/informes-y-rentabilidad', texto: 'Ver qué miden los informes' },
    panel: 'Actividad del estudio',
    periodo: 'Esta semana',
    barras: [
      { h: '06 h', v: 18 },
      { h: '09 h', v: 24 },
      { h: '12 h', v: 32 },
      { h: '15 h', v: 46 },
      { h: '18 h', v: 12 },
    ],
    actividad: '+24 %',
    actividadEtiqueta: 'Actividad',
  },
} as const;

export const BENEFICIOS = {
  etiqueta: 'Ventajas',
  titulo: `Por qué elegir Centra para tu estudio en ${ES ? 'España' : 'Argentina'}.`,
  texto: 'Para elegir el mejor software para tu estudio, comprobá cómo resuelve tu día a día: una cancelación, una baja del equipo, una cuota o la app de tus clientes.',
  lista: [
    { titulo: 'El lugar libre tiene su siguiente paso.', detalle: 'La lista de espera ofrece el hueco por orden, al instante o con un plazo de aceptación. El pack se descuenta al confirmar.', href: '/funcionalidades/lista-de-espera', enlace: 'Cómo funciona la lista de espera' },
    { titulo: 'Si falta un instructor, tenés un proceso.', detalle: 'Centra busca candidatas por disponibilidad y propone quién puede cubrir. Vos aprobás el contacto o configurás el modo autónomo; revisá las condiciones de tu plan.', href: '/funcionalidades/sustituciones', enlace: 'Ver sustituciones y condiciones' },
    { titulo: 'Tus reglas de venta, en el catálogo.', detalle: 'Packs por disciplina, cuotas con límites semanales y mensuales, caducidades y recuperaciones diferenciadas de las sesiones de pack.', href: '/funcionalidades/bonos-y-membresias', enlace: 'Ver cómo se configura cada plan' },
    { titulo: 'Tus clientes reservan con tu marca.', detalle: 'El portal lleva tu nombre, logo y colores y se instala desde el navegador. En iPhone también está la app de Centra; la personalización no implica una app propia en las tiendas.', href: '/funcionalidades/app-para-alumnas', enlace: 'Ver la app y sus límites' },
  ],
} as const;

export const APP = {
  titulo: 'Tu estudio, en su celular.',
  texto: 'Reservan, ven su pack y reciben tus avisos desde la app Centra en Google Play.',
  // Las imágenes de la ficha de Google Play, rediseñadas con la marca Centra (estudio y datos de muestra).
  pantallas: [
    { n: '1-reserva', alt: 'Reservá tus clases: el horario del estudio en la app, con los lugares libres' },
    { n: '2-lugar', alt: 'Elegí tu lugar: el mapa de la sala para elegir tu reformer' },
    { n: '3-todo', alt: 'Todo en un lugar: clases, reservas, packs, comunidad, créditos y mensajes' },
    { n: '4-reservas', alt: 'Gestioná tus reservas, también tu puesto en la lista de espera' },
    { n: '5-pack', alt: 'Controlá tu pack: las sesiones que quedan y hasta cuándo' },
  ],
} as const;

export const CTA = {
  etiqueta: 'Empezá hoy',
  titulo: 'Tu estudio merece una forma mejor de gestionarse.',
  texto: 'Una experiencia de reserva a la altura de tus clases, desde la primera reserva hasta la última sesión.',
  boton: { texto: 'Empezar hoy', href: '/crear-estudio' },
} as const;

// Los planes REALES (lib/billing/entitlements.ts → PLAN_INFO: Founding Studio 29 €, Estudio 79 €, Cadena 249 €). Founding Studio
// es gratis hasta 150 reservas al mes. Las filas, solo lo que el producto cumple hoy.
export const PRECIOS = {
  etiqueta: 'Planes y precios',
  titulo: 'Un plan para cada etapa de tu estudio.',
  planes: [
    {
      nombre: 'Founding Studio', texto: 'Todo lo esencial, gratis hasta 150 reservas al mes.', precio: 'Gratis', periodo: '', boton: 'Empezar gratis', destacado: false,
      lista: ['Calendario de clases y salas', 'Reservas online con lista de espera', 'Cuotas, packs y clases sueltas', 'Cobros con tarjeta', 'App de tus clientes con tu marca'],
    },
    {
      nombre: 'Estudio', texto: 'Más herramientas para un estudio que crece.', precio: '79 €', periodo: '/ mes', boton: 'Elegir Estudio', destacado: true,
      lista: ['Todo lo de Founding Studio', 'Sin límite de clientes ni de reservas', 'Centro de Control', 'Redacción con IA', 'Más consultas al asistente'],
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
  boton: { texto: 'Ver planes', href: '#precio' },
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
  texto: 'Gestioná tu estudio con claridad, conectá con tus clientes y haz más sitio para crecer.',
  columnas: [
    { titulo: 'PRODUCTO', enlaces: [{ t: 'Funciones', h: '/funcionalidades' }, { t: 'Precios', h: '/precios' }, { t: 'Soluciones', h: '/soluciones' }, { t: 'Pedir una demo', h: '#contacto' }] },
    { titulo: 'EMPRESA', enlaces: [{ t: 'Contacto', h: '#contacto' }, { t: 'Seguridad', h: '/seguridad' }, { t: 'Privacidad', h: '/privacidad' }, { t: 'Cookies', h: '/cookies' }] },
    { titulo: 'RECURSOS', enlaces: [{ t: 'Centro de ayuda', h: '/ayuda' }, { t: 'Preguntas frecuentes', h: '#faq' }, { t: 'Guías', h: '/recursos' }, { t: 'Soporte', h: '/soporte' }] },
  ],
  copyright: '© 2026 Centra',
  legal: [{ t: 'Privacidad', h: '/privacidad' }, { t: 'Términos y condiciones', h: '/terminos' }],
} as const;

// Textos alternativos de las fotos (las que dejó el fundador en el escritorio; derivadas en public/landing-nueva/).
export const ALT = {
  hierba: '',
  alumna1: 'Un cliente de pilates ante el espejo de un estudio, con su celular',
  alumna2: 'Un cliente con su celular en una sala de entrenamiento',
  alumna3: 'Un cliente sobre un reformer de pilates, ante el espejo',
  cobros: 'Un cliente consulta en su celular el pago de una clase',
  postura: 'Un cliente en una postura de pilates, con luz cálida de estudio',
  meditacion: 'Dos clientes meditando sobre sus esterillas, con luz cálida de estudio',
  retrato: 'Un cliente con auriculares, con los ojos cerrados y luz natural',
} as const;

