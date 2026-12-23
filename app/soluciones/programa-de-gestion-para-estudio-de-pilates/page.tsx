import type { Metadata } from 'next';
import Link from 'next/link';
import {
  CierreSolucion,
  FaqSolucion,
  FilaProducto,
  HeroSolucion,
  PlanesSolucion,
  ResumenSolucion,
  Situaciones,
  SolucionShell,
  TablaSolucion,
} from '@/components/soluciones/LandingSolucion';
import { paginaDe, urlDe } from '@/lib/seo/paginas';
import { AgendaDia, PanelCobros, PanelInformes } from '@/components/web/home/piezas';
import { FUNCIONES_DE_ESPANA as ES } from '@/lib/locale';
import { precio } from '@/lib/billing/intervalo-ui';
import { precioFoundingPago, respuestaCuantoCuesta, siPasas } from '@/lib/landing/founding-gratis';

// Página de la búsqueda «programa de gestión para un estudio de pilates en
// España» (11-oct-2026, auditoría SEO): la que no tenía ninguna página propia.
// La home responde a «software para estudios de Pilates»; esta, a quien busca el
// PROGRAMA que lleva el negocio entero y quiere saber qué debe incluir.
//
// ⚠️ Cada afirmación sale de lo que ya dice el producto y sus páginas:
// /funcionalidades/*, /precios y public/llms.txt. En particular, de la
// facturación solo se promete la numeración legal: sin Veri*Factu la factura
// sale sin huella ni QR, y Veri*Factu no está activo en ningún estudio (21-oct-2026).
// Sin cifras de clientes ni testimonios: no los hay.

const PATH = '/soluciones/programa-de-gestion-para-estudio-de-pilates';
const pagina = paginaDe(PATH)!;

export const metadata: Metadata = {
  title: pagina.titulo,
  description: pagina.descripcion,
  alternates: { canonical: urlDe(PATH) },
  openGraph: {
    siteName: 'Centra',
    type: 'website',
    locale: 'es_ES',
    title: pagina.titulo,
    description: pagina.descripcion,
    url: urlDe(PATH),
  },
};

// Función, no constante: los precios salen del catálogo (lib/billing/precios-plataforma.ts).
const faq = () => [
  {
    q: '¿Puedo combinar lugares fijos y reservas libres en una clase de Pilates Reformer?',
    a: 'Sí. Por ejemplo, si tenés seis reformers y dos clientes con lugar fijo en la clase del martes, quedan cuatro lugares para reservas libres antes de que se anote nadie más. Cada cliente con lugar fijo necesita una cuota que incluya esa clase.',
  },
  {
    q: '¿Las 150 reservas gratuitas se cuentan por mes calendario?',
    a: 'No. Centra cuenta las reservas de los últimos 30 días. El contador no vuelve a cero el día 1. Podés consultar los planes y sus condiciones en la página de precios.',
  },
  {
    q: '¿Qué es un programa de gestión para un estudio de Pilates?',
    a: 'Es el software con el que se lleva el estudio entero: el calendario de clases y salas, las reservas de los clientes, los packs y las cuotas, los cobros, las facturas y el equipo de instructores. La diferencia con una agenda de turnos es que entiende el aforo por sala o por reformer, las listas de espera y los packs de sesiones.',
  },
  {
    q: `¿Cuánto cuesta un programa de gestión para un estudio de Pilates en ${ES ? 'España' : 'Argentina'}?`,
    a: `En Centra, ${respuestaCuantoCuesta()}`,
  },
  {
    q: ES ? '¿Sirve para cobrar y facturar en España?' : '¿Sirve para cobrar y facturar en Argentina?',
    a: ES
      ? 'Sí. Cobrá con tarjeta a través de tu cuenta de Stripe, sin comisión de Centra, y reintentá solo los cobros con tarjeta que fallan; si cobrás por domiciliación, te prepara la remesa SEPA para que la presentes en tu banco. Las facturas salen con numeración legal correlativa. Veri*Factu (la huella, el QR y el envío a la AEAT) todavía no está activo en ningún estudio: en la página de facturación está el detalle.'
      : 'Sí. Cobrá online a través de tu cuenta de Mercado Pago, sin comisión de Centra, y en el mostrador anotás efectivo, posnet, transferencia o QR. Desde cada cobro emitís la factura electrónica de ARCA, con su CAE, con tu propio certificado.',
  },
  {
    q: '¿Mis clientes tienen que descargarse una app?',
    a: 'No hace falta. Reservan desde el navegador del celular con el enlace de tu estudio, y si quieren la agregan a su pantalla de inicio y se comporta como una app, con tu nombre, tu icono y tus colores.',
  },
  {
    q: '¿Puedo pasar mis datos desde otro programa?',
    a: 'Sí. El importador lee archivos CSV o Excel de cualquier programa; te enseña lo que va a traer antes de guardarlo y podés deshacerlo con un botón. La migración no se cobra aparte.',
  },
  {
    q: '¿Sirve también para un estudio de yoga o uno que combine las dos cosas?',
    a: 'Sí. Cada disciplina es su propio tipo de clase, con su horario, su sala, su aforo, su precio y sus reglas de reserva, dentro del mismo estudio.',
  },
];

export default function ProgramaDeGestionPage() {
  return (
    <SolucionShell path={PATH}>
      <HeroSolucion
        miga="Programa de gestión"
        busqueda={`Programa de gestión para un estudio de Pilates en ${ES ? 'España' : 'Argentina'}`}
        titular={<>Gestioná los lugares de Reformer, los packs y las cuotas.</>}
        entrada={<>Definí cuántas personas caben en cada sala, quién tiene lugar fijo y qué clases incluye cada cuota. Desde el mismo panel podés revisar cobros, emitir facturas y organizar sustituciones.</>}
        foto={{
          src: '/landing/fotos/sala-pilates-espejos-arco-anoche-movil-1170.webp',
          srcAvif: '/landing/fotos/sala-pilates-espejos-arco-anoche-movil-1170.avif',
          alt: 'Sala de un estudio de Pilates con espejos y un arco iluminado por la noche',
          ancho: 1170,
          alto: 1463,
        }}
        avisos={[
          { etiqueta: 'Reserva · Sala 1', estado: 'Confirmada', texto: 'Lucía reservó el jueves a las 10:00' },
          { etiqueta: 'Cuota mensual', estado: 'Cobrada', texto: 'Carmen · tarjeta guardada' },
        ]}
        pieFoto="Sala de un estudio de Pilates con dos avisos de ejemplo de Centra: una reserva confirmada en la sala 1 y una cuota mensual cobrada con tarjeta guardada."
      />

      <ResumenSolucion
        pregunta={`¿Qué debe hacer un programa de gestión para un estudio de Pilates en ${ES ? 'España' : 'Argentina'}?`}
        datos={[
          { cifra: 'Gratis', texto: 'Centra Founding Studio, hasta 150 reservas en los últimos 30 días' },
          ES
            ? { cifra: 'UE', texto: 'Base de datos en la Unión Europea, con soporte en español' }
            : { cifra: 'ARCA', texto: 'Factura electrónica con CAE, y soporte en español' },
        ]}
      >
        Imaginá que tenés seis reformers y una sala de suelo para doce personas. En Centra definís el aforo de
        cada sala en el <Link href="/funcionalidades/calendario-y-salas">calendario</Link> y elegís qué clases admite
        cada <Link href="/funcionalidades/bonos-y-membresias">pack o cuota</Link>. Si se ocupan los seis reformers y
        alguien cancela, la <Link href="/funcionalidades/lista-de-espera">lista de espera</Link> permite ofrecer
        ese lugar a la siguiente persona. El aforo de suelo sigue siendo de doce.
      </ResumenSolucion>

      <Situaciones
        titulo="Cómo gestionás las reservas, las sustituciones y el cobro mensual"
        items={[
          { hora: 'Lunes · 7:30', titulo: 'Los clientes reservan desde el celular', texto: 'Al reservar desde el enlace del estudio, cada cliente ve los lugares disponibles. Cuando se completa el aforo, puede anotarse a la lista de espera.' },
          { hora: 'Miércoles · 9:00', titulo: 'Un instructor no puede venir', texto: 'Centra busca quién puede cubrirla según su disponibilidad, la contacta con tu visto bueno y avisa a los clientes del cambio.' },
          ES
            ? { hora: 'Día 1 · 8:00', titulo: 'Se cobra la cuota del mes', texto: 'Se cobra con la tarjeta guardada, y si un cobro falla se reintenta solo en vez de dejarte una lista de impagos. Si cobrás por domiciliación, tenés lista la remesa SEPA para tu banco.' }
            : { hora: 'Día 1 · 8:00', titulo: 'Tocá renovar la cuota', texto: 'A cada cliente le llega el aviso y paga desde su app con Mercado Pago. Lo que falta cobrar queda a la vista en Cobros, sin listas a mano.' },
        ]}
      />

      <FilaProducto
        eyebrow="Calendario y reservas"
        titulo="El calendario, las salas y las reservas en un mismo sitio"
        pieza={{ descripcion: 'Ejemplo del día en el calendario de Centra: tres clases con su ocupación y una llena con dos clientes en lista de espera.', contenido: <AgendaDia /> }}
        puntos={[
          'Series de clases recurrentes y varias salas, cada una con su aforo',
          'Reservas y cancelaciones desde el celular, con las reglas que pongas por tipo de clase',
          'Lista de espera que ofrece sola el lugar que se libera',
        ]}
        enlace={{ href: '/funcionalidades/reservas-online', texto: 'Reservas y pagos online' }}
      >
        <p>Es lo primero que se nota: dejás de contestar mensajes para reservar y cancelar. Las <Link href="/funcionalidades/plazas-fijas">lugares fijos</Link> reservan solos cada semana el sitio de tus clientes de siempre.</p>
      </FilaProducto>

      <FilaProducto
        invertida
        eyebrow="Packs, cuotas y cobros"
        titulo="Cobros que no dependen de que alguien se acuerde"
        pieza={{ descripcion: 'Ejemplo del resumen de cobros de Centra: quién ha pagado, quién se reintenta solo y las próximas cuotas.', contenido: <PanelCobros completo /> }}
        puntos={[
          'Packs de sesiones con caducidad y cuotas mensuales con renovación automática',
          ES ? 'Cobro con tarjeta, directo a tu cuenta de Stripe, y remesa SEPA para tu banco' : 'Cobro online, directo a tu cuenta de Mercado Pago',
          'Centra no agrega comisión sobre lo que cobrás',
        ]}
        enlace={{ href: '/funcionalidades/cobros-recurrentes', texto: ES ? 'Cobros automáticos y SEPA' : 'Cobros con Mercado Pago' }}
      >
        <p>Los <Link href="/funcionalidades/bonos-y-membresias">packs y las cuotas</Link> pueden ser de un tipo de clase concreto, así que el reformer y el mat tienen cada uno su precio. Las facturas se emiten automáticamente, con <Link href="/funcionalidades/facturacion">numeración legal correlativa</Link>.</p>
      </FilaProducto>

      <FilaProducto
        eyebrow="Equipo e informes"
        titulo="Instructores, sustituciones y números del estudio"
        pieza={{ descripcion: 'Ejemplo de los informes de Centra: lo que deja cada clase y la ocupación por tipo.', contenido: <PanelInformes completo /> }}
        puntos={[
          'Disponibilidad, vacaciones y tarifa por hora de cada instructor',
          'Ocupación por tipo de clase y retención de tus clientes',
          'Sustituciones con tu visto bueno, o solas en el plan gratis, Estudio y Cadena',
        ]}
        enlace={{ href: '/funcionalidades/gestion-de-instructoras', texto: 'Gestión de instructores' }}
      >
        <p>El informe te dice qué clases te dan dinero y cuáles no, con el coste real del instructor que las da. Así decidís qué franjas merece la pena mantener.</p>
      </FilaProducto>

      <TablaSolucion
        titulo="Qué mirar al elegir un programa para tu estudio"
        intro={<p>Diez minutos con esta lista evitan el error más caro: contratar algo pensado para otro tipo de negocio. {ES ? <> Hay una versión más larga en la <Link href="/recursos/checklist-elegir-software-estudio">checklist para elegir software</Link>.</> : null}</p>}
        cabeceras={['Qué comprobar', 'Por qué importa', 'En Centra']}
        filas={[
          ['Aforo por sala o por reformer', 'Un estudio vende lugares, no turnos sueltos', 'Aforo propio por sala y lugares por reformer'],
          ['Packs, cuotas y lista de espera', 'Es como se vende y se llena una clase', 'Los tres, con reglas por tipo de clase'],
          ES
            ? ['Cobro con tarjeta y SEPA', 'La mayoría de cuotas se cobran así en España', 'Tarjeta con Stripe y remesa SEPA para tu banco, sin comisión de Centra']
            : ['Cobro online y en el mostrador', 'Los clientes pagan con Mercado Pago, en efectivo o por transferencia', 'Mercado Pago, efectivo, posnet, transferencia y QR, sin comisión de Centra'],
          ES
            ? ['Facturas con numeración legal', 'Se exige a quien emite facturas', 'Numeración legal correlativa; Veri*Factu, todavía no activo']
            : ['Factura electrónica', 'ARCA la exige a quien factura', 'Factura electrónica de ARCA con su CAE, desde cada cobro'],
          ['Sustitución de instructores', 'Una baja no debería cancelar la clase', 'Propone candidatas, contacta y avisa'],
          ['Precio público y permanencia', 'Para comparar sin pedir demo', `Gratis hasta 150 reservas en los últimos 30 días; ${siPasas()} con IVA. Sin permanencia`],
          ['Importar tus datos', 'Cambiar de programa no debe costar el histórico', 'Importador con acta y botón de deshacer'],
        ]}
      />

      <TablaSolucion
        titulo="¿Cuándo pasarías del plan gratuito al de pago?"
        intro={<p>Sumá las reservas de todas tus clases en los últimos 30 días. Estos ejemplos suponen seis reservas por clase. Consultá los <Link href="/precios">precios y condiciones</Link>.</p>}
        cabeceras={['Clases en 30 días', 'Reservas totales', 'Founding Studio']}
        filas={[
          ['24 clases', '144 reservas', 'Gratis'],
          ['25 clases', '150 reservas', 'Gratis'],
          ['26 clases', '156 reservas', `${precio(precioFoundingPago())}/mes con IVA`],
        ]}
      />

      <PlanesSolucion titulo="Lo que cuesta el programa" />

      <FaqSolucion titulo="Preguntas sobre el programa de gestión" items={faq()} />

      <CierreSolucion
        titulo="Tu estudio, funcionando solo."
        texto="Montá tu horario y tu página de reservas en tu primera sesión. Empezá gratis, sin tarjeta y sin permanencia."
      />
    </SolucionShell>
  );
}
