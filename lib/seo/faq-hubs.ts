// ─────────────────────────────────────────────────────────────────────────────
// Preguntas frecuentes de los dos índices comerciales: /funcionalidades y
// /soluciones (Ronda 1 de la revisión de la landing, 19-oct-2026).
//
// Las 17 páginas de función y las 4 de solución ya tienen la suya, con su
// marcado. Los dos ÍNDICES no la tenían, y son justo donde cae quien busca «qué
// incluye» o «sirve para mi tipo de estudio». Se escriben como las busca una
// dueña de estudio (cobros, WhatsApp, bono y cuota a la vez, migración, sedes,
// privacidad) y la respuesta va en las dos primeras frases.
//
// ⚠️ Cada respuesta repite una afirmación que YA consta en otra página del
// producto, que a su vez sale del código. La fuente de cada una está al lado;
// si un día deja de ser cierta, se corrige aquí y en su origen. Sin cifras
// nuevas: los números salen de las mismas constantes que /precios.
//
// ⚠️ Nada de testimonios, reseñas, «el más…», «el único…» ni integraciones
// apagadas o sin contrato (ClassPass, Wellhub, Urban Sports Club, Gmail) ni
// funciones congeladas. `faq-hubs.test.ts` lo vigila, con su control.
//
// Desde el 26-dic-2026 están aquí también las de las páginas sueltas (seguridad, ayuda, soporte, desarrolladores y
// estudios), con la misma regla. No la llevan las legales (el documento es el que manda, y un resumen al lado se
// contradice en cuanto cambia), ni el glosario (cada término ya es una pregunta con su respuesta: `DefinedTermSet`),
// ni las novedades y las ediciones, que son listas de cambios.
//
// Puro y con extensiones `.ts` explícitas: lo importa `npm test`.
// ─────────────────────────────────────────────────────────────────────────────

import { PLAN_INFO } from '../billing/entitlements.ts';
import { LEGAL } from '../legal-info.ts';
import { complementosDePago, LIMITES_GRATIS, precioFoundingPago } from '../landing/founding-gratis.ts';
import { precio } from '../billing/intervalo-ui.ts';
import type { PreguntaFaq } from './faq-jsonld.ts';
import { FUNCIONES_DE_ESPANA as ES } from '../locale.ts';

// Funciones: los precios se editan desde /interno/precios. Las respuestas que
// los dicen van como getters (`get a()`), para leer el precio de ahora.
const PASARELA = ES ? 'Stripe' : 'Mercado Pago';
const precioEstudio = (): string => precio(PLAN_INFO.ESTUDIO.precioMes);
const precioCadena = (): string => precio(PLAN_INFO.CADENA.precioMes);
const precioFounding = (): string => precio(precioFoundingPago());

/** Rango que el test exige: ni una pregunta suelta ni un muro. */
export const FAQ_MIN = 4;
export const FAQ_MAX = 6;

export const FAQ_FUNCIONALIDADES: PreguntaFaq[] = [
  {
    // Fuente: lib/landing/founding-gratis.ts (TODO_MENOS_SEDES, complementosDePago) y
    // `ADDONS` en lib/billing/entitlements.ts (#2784: tres complementos en el Founding de pago).
    q: '¿Hay funciones que se pagan aparte?',
    get a() { return `Mientras es gratis, no: Founding Studio incluye todas las funcionalidades menos varias sedes ${LIMITES_GRATIS}. Si pasás de ahí, cuesta ${precioFounding()}/mes, sin tope, y con ese plan ${complementosDePago()} se contratan aparte; el plan Estudio los incluye. Varias sedes es lo que agrega el plan Cadena, de ${precioCadena()}/mes.`; },
  },
  {
    // Fuente: /funcionalidades/bonos-y-membresias (primera pregunta) y
    // /soluciones/estudio-de-pilates-reformer (cobrar distinto reformer y mat).
    q: '¿Puede un cliente tener un pack y una cuota a la vez?',
    a: 'Sí, y es más común de lo que parece: la cuota mensual para el mat y un pack suelto para el reformer, por ejemplo. Cada plan cubre los tipos de clase que le digas y, al reservar, se usa el que corresponda.',
  },
  {
    // Fuente: /funcionalidades/cobros-recurrentes (comisión, Stripe y remesa
    // SEPA 19.14: «generarla no cobra el dinero, lo presenta tu banco»).
    q: ES
      ? '¿Puedo cobrar con tarjeta y por domiciliación SEPA? ¿Se lleva Centra comisión?'
      : '¿Puedo cobrar online y en el mostrador? ¿Se lleva Centra comisión?',
    a: ES
      ? 'Sí a las dos cosas, y Centra no agrega comisión propia. La tarjeta se cobra desde tu cuenta de Stripe, y lo único que pagás aparte es la comisión de Stripe. Para la domiciliación, Centra genera la remesa SEPA (el cuaderno 19.14 de tu banco) con los recibos del periodo y guarda los mandatos de tus clientes; la presentás vos en tu banco.'
      : 'Sí a las dos cosas, y Centra no agrega comisión propia. Online, tus clientes pagan con Mercado Pago desde su app y el dinero va a tu cuenta; lo único que pagás aparte es la comisión de Mercado Pago. En el mostrador anotás efectivo, posnet, transferencia o QR.',
  },
  {
    // Fuente: lib/notificaciones/recordatorio-clase.ts (24 h antes: app + email
    // + WhatsApp «si el estudio lo conectó», respetando la preferencia de la
    // alumna) y /funcionalidades/automatizaciones-y-avisos.
    q: '¿Los recordatorios de clase salen por WhatsApp?',
    a: 'Sí, si conectás tu propio número de WhatsApp Business desde Configuración. El recordatorio de clase va de serie y entonces sale también por WhatsApp a quien no lo haya desactivado; sin WhatsApp conectado sigue saliendo por email y por notificación en la app.',
  },
  {
    // Fuente: /funcionalidades/facturacion y lib/factura-automatica.ts: viene
    // ENCENDIDA (`facturar_automatico` true de serie, migr 20261008231750) y, sin
    // Veri*Factu —no activo en ningún estudio—, la factura sale sin huella ni QR
    // y sin envío (migr 20261002191517). El efectivo no emite la factura solo.
    q: ES
      ? '¿Emite Centra las facturas por mí?'
      : '¿Emite Centra la factura electrónica de ARCA?',
    a: ES
      ? 'Sí, y viene encendido: con tu CUIT, cada cobro, salvo el efectivo, genera su factura con numeración correlativa, y el cierre de año sale listo para tu gestoría. Si te las hace la gestoría, apagalo en Configuración → Cobros y facturas. Veri*Factu (la huella, el QR y el envío a la AEAT) todavía no está activo en ningún estudio.'
      : 'Sí, desde cada recibo cobrado: Centra le pide el CAE a ARCA con tu certificado y tu punto de venta, y la factura (A, B o C) sale con el QR de ARCA. Se emite con un botón desde el recibo, no sola al cobrar.',
  },
  {
    // Fuente: /seguridad (base de datos en la UE, aislamiento por estudio,
    // proveedores listados en la política de privacidad), /funcionalidades/
    // ficha-de-clienta y puedeVerFichaClinica / semáforo en lib/permisos-reglas.ts.
    q: '¿Dónde se guardan los datos de mis clientes y quién ve los de salud?',
    a: ES
      ? 'En la Unión Europea (Fráncfort), con cada estudio aislado de los demás en la propia base de datos. Los datos de salud se guardan con el consentimiento del cliente: los ve el propietario y, de sus clientes, cada instructor; recepción y gerencia solo ven un semáforo de color. Los proveedores que pueden tratar datos fuera de la UE están listados en la política de privacidad.'
      : 'En la base de datos de Centra, con cada estudio aislado de los demás. Los datos de salud se guardan con el consentimiento del cliente: los ve el propietario y, de sus clientes, cada instructor; recepción y gerencia solo ven un semáforo de color. Los proveedores que usamos, con su ubicación, están listados en la política de privacidad.',
  },
];

export const FAQ_SOLUCIONES: PreguntaFaq[] = [
  {
    // Fuente: el entradilla de /soluciones («el mismo producto y el mismo precio
    // público») y la pregunta «¿Hay funciones pensadas solo para yoga?» de
    // /soluciones/estudio-de-yoga.
    q: '¿Es distinto el programa o el precio según sea Pilates, yoga o barre?',
    a: 'No. Es el mismo producto y el mismo precio público para todos los tipos de estudio. Lo que cambia es cómo lo configurás (tus tipos de clase, tus salas, tus packs y tus reglas de reserva), y cada página de esta sección cuenta Centra desde lo que más le importa a ese estudio.',
  },
  {
    // Fuente: /soluciones/estudio-de-yoga y /soluciones/estudio-de-pilates-reformer
    // («cada disciplina es su propio tipo de clase»).
    q: '¿Sirve para un estudio que combina Pilates, yoga y barre?',
    a: 'Sí. Cada disciplina (reformer, mat, yoga o barre) es su propio tipo de clase, con su horario, su sala, su aforo, su precio y sus reglas de reserva, dentro del mismo estudio y la misma cuenta.',
  },
  {
    // Fuente: /precios y lib/landing/founding-gratis.ts; «con IVA» y «sin
    // permanencia» como en /soluciones/estudio-de-yoga y /precios.
    q: '¿Cuánto cuesta y hace falta tarjeta para empezar?',
    get a() { return `Founding Studio es gratis ${LIMITES_GRATIS} con todas las funcionalidades menos varias sedes, y se empieza sin tarjeta; si pasás de ahí, ${precioFounding()}/mes, y con ese plan ${complementosDePago()} van aparte. Estudio cuesta ${precioEstudio()}/mes con IVA y Cadena, ${precioCadena()}/mes. Todos sin permanencia.`; },
  },
  {
    // Fuente: /soluciones/estudio-de-pilates-reformer y
    // /funcionalidades/app-para-alumnas («sin pasar por ninguna tienda»).
    q: '¿Mis clientes tienen que descargarse una app?',
    a: 'No hace falta. Reservan desde el navegador del celular con el enlace de tu estudio y, si quieren, la agregan a su pantalla de inicio: se comporta como una app, con tu nombre, tu icono y tus colores.',
  },
  {
    // Fuente: /soluciones/cambiar-de-software (acta, deshacer, tarjetas no se
    // migran) y /precios («la migración no se cobra aparte»).
    q: '¿Puedo traer mis clientes y mis packs desde otro programa?',
    a: 'Sí. El importador lee archivos CSV o Excel de cualquier programa y te enseña lo que va a traer antes de guardarlo. Podés deshacer la importación con un botón y la migración no se cobra aparte. Las tarjetas guardadas no se migran: cada cliente introduce la suya una vez.',
  },
  {
    // Fuente: /funcionalidades/multi-centro (preguntas 1, 2 y 4) y /precios.
    q: '¿Y si tengo más de una sede?',
    get a() { return `Con el plan Cadena, que cubre varios centros bajo la misma suscripción (${precioCadena()}/mes) y un solo acceso. Trabajás en una sede cada vez y los datos de los clientes de cada sede están separados; no hay un panel que sume las cifras de todos los centros.`; },
  },
];

export const FAQ_SEGURIDAD: PreguntaFaq[] = [
  {
    // Fuente: PILLARS de app/seguridad/page.tsx («Datos en Europa, RGPD») y la tabla de proveedores de /privacidad.
    q: '¿Dónde se guardan los datos de mi estudio?',
    a: ES
      ? 'En la Unión Europea: la base de datos está en Fráncfort. Algunos proveedores que usamos pueden tratar datos fuera de la UE; están todos en la política de privacidad, cada uno con su ubicación.'
      : 'En la base de datos de Centra, con cada estudio aislado de los demás. Los proveedores que usamos, con su ubicación, están en la política de privacidad.',
  },
  {
    // Fuente: «Cada estudio, aislado» y «Acceso protegido».
    q: '¿Puede otro estudio ver a mis clientes?',
    a: 'No. Cada estudio accede solo a sus propios datos, y esa barrera está en la base de datos, no solo en la pantalla. Dentro de tu equipo, cada persona ve lo que le corresponde por su rol.',
  },
  {
    // Fuente: «Pagos que no tocan tu servidor» y NEVER.
    q: '¿Centra guarda los números de tarjeta de mis clientes?',
    a: 'No. Los cobros con tarjeta se procesan con ' + PASARELA + ', que es quien guarda esos datos. En los servidores de Centra no hay ningún número de tarjeta.',
  },
  {
    // Fuente: «Datos de salud, con consentimiento».
    q: '¿Cómo se tratan las lesiones y los datos de salud?',
    a: 'Con consentimiento explícito del cliente y acceso limitado según el rol. ' + (ES ? 'Son datos de categoría especial en el RGPD' : 'Son datos sensibles para la Ley 25.326') + ', así que la ficha de salud va aparte del resto de sus datos.',
  },
  {
    // Fuente: «Copias de seguridad».
    q: '¿Hay copias de seguridad?',
    a: 'Sí, una copia diaria que se guarda fuera de la propia base de datos. La restauración desde el panel está desactivada temporalmente: si necesitás recuperar algo, lo hacemos con vos desde soporte.',
  },
  {
    // Fuente: «Tus datos son tuyos».
    q: '¿Me llevo mis datos si dejo Centra?',
    a: 'Sí. No hay permanencia y podés exportar tus clientes, tu historial y tus facturas cuando quieras. Si te vas, te llevás tus clientes, sus reservas, sus cobros y tus facturas.',
  },
];

export const FAQ_AYUDA: PreguntaFaq[] = [
  {
    // Fuente: empezar/crear-tu-cuenta.
    q: '¿Qué necesito para empezar con Centra?',
    a: `Tu email y el nombre de tu estudio, nada más: no se pide tarjeta. Te llega un código de 6 cifras al correo, lo escribís y entrás en tu panel. Empezás en Founding Studio, gratis ${LIMITES_GRATIS}.`,
  },
  {
    // Fuente: clientes/importar-clientes.
    q: '¿Cómo paso mis clientes desde otro programa?',
    a: 'Exportá tus clientes a un CSV o un Excel y subilo desde Clientes, Importar clientes. La única columna imprescindible es el nombre. Las filas con un email mal escrito o repetido se marcan antes de importar. Los packs y las clases fijas tienen su propio importador.',
  },
  {
    // Fuente: widget/que-es-el-widget y widget/instalar-en-wordpress.
    q: '¿Puedo poner las reservas en la web que ya tengo?',
    a: 'Sí. En Configuración, Mi web, elegís qué querés enseñar (el horario, los precios, la clase de prueba…), copiás el código y lo pegás en tu web. En WordPress basta con un bloque de HTML personalizado, sin instalar ningún plugin.',
  },
  {
    // Fuente: portal/acceso-de-una-clienta y portal/descargar-la-app.
    q: '¿Cómo entran mis clientes en la app?',
    a: 'Con el correo que tienen en su ficha y un código de 6 cifras que les llega al momento: no tenés que crearles un usuario. ' + (ES
      ? 'En iPhone, la app Centra está en el App Store; en Android abren tu enlace en el navegador y pueden agregarlo a la pantalla de inicio.'
      : 'En Android, la app Centra está en Google Play; en iPhone abren tu enlace en el navegador y pueden agregarlo a la pantalla de inicio.'),
  },
  {
    // Fuente: pagos/conectar-stripe.
    q: '¿Qué hace falta para cobrar con tarjeta?',
    a: ES
      ? 'Conectar tu cuenta de Stripe desde Configuración, Integraciones. Desde ese momento tus clientes pueden guardar su tarjeta y las cuotas se cobran solas. Sin Stripe podés seguir anotando los cobros en efectivo o por transferencia.'
      : 'Conectar tu cuenta de Mercado Pago desde Configuración, Integraciones. Desde ese momento tus clientes pagan desde su app y el dinero va a tu cuenta. Sin Mercado Pago podés seguir anotando los cobros en efectivo, con posnet o por transferencia.',
  },
];

export const FAQ_SOPORTE: PreguntaFaq[] = [
  {
    // Fuente: la propia página de soporte.
    q: '¿Cómo contacto con el soporte de Centra?',
    a: `Escribí a ${LEGAL.email} con el correo de tu cuenta, el nombre del estudio y lo que estabas intentando hacer. Si es un fallo de la app, agregá el modelo de teléfono y la hora aproximada.`,
  },
  {
    q: '¿Puede Centra cambiarme una reserva o devolverme una clase?',
    a: 'No: las reservas, los packs y los pagos los gestiona tu estudio. Escribile desde Ayuda, en la app, y tendrás ahí sus datos de contacto.',
  },
  {
    q: '¿Cómo borro mi cuenta de Centra?',
    a: 'Desde la app, en Perfil, Privacidad y datos, Borrar mi cuenta de Centra. Se borra al momento. Tu estudio conserva lo que la ley le obliga a guardar, como las facturas y los pagos.',
  },
  {
    q: '¿Dónde están las instrucciones para mi estudio?',
    a: 'En el Centro de Ayuda, con cada tarea paso a paso, y en Novedades, con lo último que ha cambiado. Desde el panel también podés abrir soporte directamente.',
  },
];

export const FAQ_DESARROLLADORES: PreguntaFaq[] = [
  {
    // Fuente de todas: el texto de app/desarrolladores/page.tsx, que describe el contrato OpenAPI que sirve la API.
    q: '¿Tiene Centra una API pública?',
    a: 'Sí, la API v1. La documentación y la especificación OpenAPI 3.1 son públicas; los datos de clientes, reservas y cobros piden una credencial del estudio.',
  },
  {
    q: '¿Cómo consigo una clave de la API?',
    a: 'La crea el propietario del estudio en Configuración, Integraciones. Las claves de API son de lectura. Las aplicaciones que se conectan con OAuth usan los permisos que el estudio les ha concedido.',
  },
  {
    q: '¿Cuántos resultados devuelve cada petición?',
    a: 'Cincuenta por defecto y 200 como máximo, con el parámetro limite. Para seguir, usá el valor de X-Siguiente-Cursor mientras la cabecera X-Hay-Mas sea true.',
  },
  {
    q: '¿Puedo conectar un agente de IA a Centra?',
    a: 'Sí, con la API v1 y las mismas credenciales y permisos que cualquier otra integración. Hoy no hay un servicio aparte para agentes: la base es el contrato OpenAPI.',
  },
];

export const FAQ_ESTUDIOS: PreguntaFaq[] = [
  {
    // Fuente: QUE_PUEDES y DESDE_LA_APP de components/web/estudios/PortalEstudios.tsx.
    q: '¿Cómo encuentro un estudio de Pilates, yoga o barre cerca de mí?',
    a: 'Buscá por ciudad o provincia y por el tipo de clase que querés. Cada estudio tiene su ficha, con la dirección, el horario, los precios que publica y el botón para reservar.',
  },
  {
    q: '¿Puedo reservar una clase sin llamar al estudio?',
    a: 'Sí. Mirás el horario, elegís día y hora y reservás tu lugar online. Si la clase está completa y el estudio tiene lista de espera, podés anotarte.',
  },
  {
    q: '¿A quién le pago la clase, a Centra o al estudio?',
    a: 'Al estudio. Centra es el programa con el que gestiona sus clases: los precios, las cancelaciones y las devoluciones los decide cada estudio.',
  },
  {
    // Fuente: portal/descargar-la-app y portal/acceso-de-una-clienta.
    q: '¿Hay una app para reservar?',
    a: 'Sí. ' + (ES
      ? 'En iPhone, la app Centra está en el App Store y se entra con el correo que usás en tu estudio. En Android, abrí el enlace de tu estudio en el navegador y agregalo a la pantalla de inicio.'
      : 'En Android, la app Centra está en Google Play y se entra con el correo que usás en tu estudio. En iPhone, abrí el enlace de tu estudio en el navegador y agregalo a la pantalla de inicio.'),
  },
];
