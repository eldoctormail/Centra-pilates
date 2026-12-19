import type { Metadata } from 'next';
import Link from 'next/link';
import {
  AppAlumna,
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
import { AgendaDia, PanelCobros } from '@/components/web/home/piezas';
import { FUNCIONES_DE_ESPANA as ES } from '@/lib/locale';
import { conComplementoSustituciones, respuestaCuantoCuesta } from '@/lib/landing/founding-gratis';

// Centra para estudios de YOGA (rehecha el 7-oct-2026: desde el 6-oct el
// producto se presenta para Pilates y yoga, decisión del fundador). Ya no se
// disculpa de «haber nacido para Pilates»: habla el idioma de un estudio de
// yoga —estilos, mensualidades, bonos, talleres, profesoras— con el mismo motor.
//
// ⚠️ Nada de esto es específico de yoga en el código: es el motor genérico
// (`tipos_clase`, reservas, bonos, cobros). Por eso no se promete nada «solo
// para yoga». En particular: un taller es una clase con su propio precio
// (`sesiones.precio_puntual`), que NO se vende online (se apunta en el estudio,
// lib/reservar/opciones-de-clase.ts), así que aquí no se dice que se venda desde
// la app; y la clase fija semanal va con mensualidad, no con bono.

const PATH = '/soluciones/estudio-de-yoga';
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
    q: '¿Centra sirve para un estudio de yoga?',
    a: 'Sí. Las reservas, los packs, las mensualidades, la lista de espera, los cobros y la app con tu marca funcionan igual para el yoga que para el Pilates: cada estilo es un tipo de clase con su nombre, su horario, su aforo y su precio.',
  },
  {
    q: '¿Sirve para un centro que combina yoga y Pilates?',
    a: 'Sí, es de lo más habitual. Cada disciplina es su propio tipo de clase, con su horario, su sala, su aforo y su precio, dentro del mismo estudio y la misma cuenta.',
  },
  {
    q: '¿Puedo tener talleres y clases semanales a la vez?',
    a: 'Sí. Las clases semanales se programan una vez como una serie, y un taller puede ser una clase con su propio precio y su propio aforo, en el mismo calendario.',
  },
  {
    q: '¿Qué pasa si un instructor no puede dar su clase?',
    a: `Centra busca quién puede cubrirla según su disponibilidad, la contacta con tu visto bueno y avisa a los clientes del cambio. Puede hacerlo sola, sin esperar a que lo apruebes, en el plan gratis, en Estudio y en Cadena; en Founding Studio de pago, ${conComplementoSustituciones()}.`,
  },
  {
    q: '¿Hay funciones pensadas solo para yoga?',
    a: 'No: es la misma plataforma para yoga y Pilates. Lo que cambia es cómo la configurás vos: los nombres de tus clases, tus packs, tus mensualidades y tus reglas de reserva.',
  },
  {
    q: '¿Cuánto cuesta Centra para un estudio de yoga?',
    a: respuestaCuantoCuesta(),
  },
];

export default function EstudioDeYogaPage() {
  return (
    <SolucionShell path={PATH}>
      <HeroSolucion
        miga="Estudio de yoga"
        busqueda="Software para estudios de yoga"
        titular={<>Tu estudio de yoga, sin perseguir reservas ni cuotas.</>}
        entrada={<>Tus clientes reservan desde una app con el nombre de tu estudio, los packs y las mensualidades se cobran solos y la lista de espera llena el hueco de quien cancela. Hatha, vinyasa, yin o prenatal: cada estilo con su horario, su aforo y su precio.</>}
        foto={{
          src: '/landing/fotos-aportadas/alumna-con-movil-y-esterilla-de-yoga-864.webp',
          srcAvif: '/landing/fotos-aportadas/alumna-con-movil-y-esterilla-de-yoga-864.avif',
          alt: 'Cliente sonriendo con el celular y una esterilla de yoga',
          ancho: 864,
          alto: 1080,
          encuadre: '50% 20%',
        }}
        avisos={[
          { etiqueta: 'Reserva · Vinyasa 19:30', estado: 'Confirmada', texto: 'Ana reservó desde la app' },
          { etiqueta: 'Mensualidad de octubre', estado: 'Cobrada', texto: 'Con su tarjeta guardada' },
        ]}
        pieFoto="Cliente con el celular y una esterilla de yoga, con dos avisos de ejemplo de Centra: una reserva confirmada en una clase de vinyasa y una mensualidad cobrada."
      />

      <ResumenSolucion
        pregunta="¿Qué software necesita un estudio de yoga?"
        datos={[
          { cifra: '24/7', texto: 'Reservas y cancelaciones desde el celular, con tus reglas' },
          { cifra: '0 %', texto: 'Comisión de Centra sobre lo que cobrás' },
          { cifra: 'Gratis', texto: 'Founding Studio, con la app con tu marca, hasta 150 reservas al mes' },
        ]}
      >
        Uno que te quite el trabajo de mostrador: reservas online con lista de espera, packs y mensualidades que se
        cobran y se renuevan solos, una app con la marca de tu estudio para tus clientes y un sitio donde ver quién viene
        y cuánto deja cada clase. Centra hace todo eso para estudios de yoga y de Pilates, gratis hasta 150 reservas
        al mes, y sin permanencia.
      </ResumenSolucion>

      <Situaciones
        titulo="Una semana normal en un estudio de yoga"
        items={[
          { hora: 'Domingo · 22:10', titulo: 'Reservan sin escribirte', texto: 'El cliente abre la app de tu estudio, ve la clase de vinyasa del lunes con lugares libres y reserva. Vos no contestás ningún mensaje.' },
          { hora: 'Día 1 del mes', titulo: 'Las mensualidades se cobran solas', texto: 'La cuota se cobra con la tarjeta guardada y, si una falla, Centra vuelve a intentarlo antes de avisarte.' },
          { hora: 'Sábado', titulo: 'Un taller con su propio precio', texto: 'El taller de inversiones va en el mismo calendario que tus clases semanales, con su aforo y su precio.' },
        ]}
      />

      <FilaProducto
        eyebrow="Horario por estilos"
        titulo="Cada estilo con su horario, su aforo y sus reglas"
        pieza={{ descripcion: 'Ejemplo del día en el calendario de Centra: tres clases con su ocupación y una llena con dos clientes en lista de espera.', contenido: <AgendaDia /> }}
        puntos={[
          'Series semanales que programás una vez',
          'Talleres y clases especiales con su propio precio',
          'Lista de espera automática cuando una clase se llena',
        ]}
        enlace={{ href: '/funcionalidades/clases-recurrentes', texto: 'Clases recurrentes' }}
      >
        <p>Hatha, vinyasa, yin o prenatal son tipos de clase: les ponés nombre, sala, aforo y precio, y cada uno puede tener sus propias reglas de reserva y cancelación. Si tu estudio también da Pilates, conviven en el mismo calendario.</p>
      </FilaProducto>

      <FilaProducto
        invertida
        eyebrow="Packs y mensualidades"
        titulo="Clase suelta, pack y mensualidad, a la vez"
        pieza={{ descripcion: 'Ejemplo del resumen de cobros de Centra: quién ha pagado, quién se reintenta solo y las próximas cuotas.', contenido: <PanelCobros completo /> }}
        puntos={[
          'Mensualidades con o sin límite de clases a la semana',
          'Packs con caducidad, que podés ampliar en lote si cerrás en agosto',
          ES ? 'Cobro con tarjeta, con reintentos cuando falla, y remesa SEPA para tu banco' : 'Cobro online con Mercado Pago, y efectivo, posnet o transferencia en el mostrador',
        ]}
        enlace={{ href: '/funcionalidades/bonos-y-membresias', texto: 'Packs y cuotas' }}
      >
        <p>Un estudio de yoga vende de todo: la clase suelta para quien viene de paso, el pack para quien viene a ratos y la mensualidad para las de siempre. En Centra conviven en el mismo cliente, cada uno con su caducidad, y se cobran sin que tengas que perseguir a nadie.</p>
      </FilaProducto>

      <TablaSolucion
        titulo="Cómo vende un estudio de yoga, y cómo se monta en Centra"
        cabeceras={['Lo que vendés', 'Para quién', 'En Centra']}
        filas={[
          ['Clase suelta', 'Quien viene de paso o a probar', 'Una tarifa puntual que gasta una sesión'],
          ['Pack de 10 clases', 'Quien viene a ratos', 'Pack con caducidad, de un estilo o de todos'],
          ['Mensualidad', 'Los clientes de siempre', 'Cuota mensual con o sin límite semanal'],
          ['Clase fija semanal', 'Quien quiere su sitio de los martes', 'Lugar fijo que se reserva solo, con mensualidad'],
          ['Taller', 'Un sábado con un tema propio', 'Una clase con su propio precio y aforo'],
        ]}
      />

      <FilaProducto
        eyebrow="App con tu marca"
        titulo="Tu estudio, en la pantalla de inicio de tus clientes"
        pieza={{ descripcion: 'Mi plan en la app de un cliente, en un iPhone: su pack con las sesiones que le quedan, su próxima clase, la tienda y sus recibos.', contenido: <AppAlumna captura="miPlan" />, movil: true }}
        puntos={[
          'En todos los planes, también en el gratuito',
          'Avisos de sus reservas y de la lista de espera',
          'Sin comisión de Centra sobre lo que venden',
        ]}
        enlace={{ href: '/funcionalidades/app-para-alumnas', texto: 'Cómo es la app de tus clientes' }}
      >
        <p>Tus clientes instalan la app de tu estudio desde el navegador, con tu nombre, tu icono y tus colores; y en Android tienen además la app de Centra en Google Play. Desde ahí reservan, compran su pack y ven sus próximas clases.</p>
      </FilaProducto>

      <FilaProducto
        invertida
        eyebrow="Tus clientes"
        titulo="Saber quién viene y qué necesita"
        captura={{ src: '/producto/v2/panel-clientas-1110.webp', alt: 'Listado de clientes del panel de Centra con datos de muestra: filtros por estado y una fila por cliente con su plan, su saldo, su última clase y avisos', ancho: 1110, alto: 489 }}
        puntos={[
          'Asistencia, pack e historial de cada cliente',
          'Ficha de salud con lesiones y adaptaciones, visible solo para quien debe verla',
          'Una regla, si la encendés, que pregunta por quien lleva tiempo sin venir',
        ]}
        enlace={{ href: '/funcionalidades/ficha-de-clienta', texto: 'La ficha de cada cliente' }}
      >
        <p>En una clase prenatal o con clientes que vienen de una lesión, saber lo que cada una necesita importa. La ficha lo reúne, y la parte de salud solo la ve quien la tiene que ver. Si un instructor no puede dar su clase, Centra <Link href="/funcionalidades/sustituciones">busca quién la cubre</Link> y avisa a los clientes.</p>
      </FilaProducto>

      <PlanesSolucion titulo="Lo que cuesta Centra para un estudio de yoga" />

      <FaqSolucion titulo="Preguntas sobre Centra para estudios de yoga" items={faq()} />

      <CierreSolucion
        titulo="Probalo con tu estudio de yoga."
        texto="Montá tu horario, tus packs y tu app en tu primera sesión. Empezá gratis, sin tarjeta y sin permanencia."
      />
    </SolucionShell>
  );
}
