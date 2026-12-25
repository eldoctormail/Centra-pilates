import { PLANS } from '@/components/landing/data';
import { BASE_URL } from '@/lib/seo/paginas';
import { condicionesFoundingPublicas, TODO_MENOS_SEDES, precioMesWeb } from '@/lib/landing/founding-gratis';
import { ID_ORGANIZACION } from '@/components/OrganizationStructuredData';
import { FUNCIONES_DE_ESPANA as ES } from '@/lib/locale';
import { MONEDA } from '@/lib/moneda';
import { EN_PAIS, PLATAFORMA } from './entidad.ts';
import { imagenLd, imagenesDePagina } from '@/lib/seo/imagenes-web';

// UN solo nodo SoftwareApplication (`/#software`) para todo el sitio: lo pintan
// la home y /precios con ESTE mismo objeto. Antes cada una tenía el suyo con el
// mismo @id y datos distintos (el de /precios sin IVA, sin disponibilidad y con
// otro texto), y un buscador que lee las dos páginas ve una entidad que se
// contradice. Si cambia un plan, cambia en PLANS y aquí no hay nada que tocar.

/**
 * Las ofertas de schema.org de los tres planes. Cada plan con su periodo
 * (mensual, IVA incluido) y la página de precios: sin `unitCode`, una cifra no
 * dice si es al mes o para siempre, y los buscadores con IA citan justo eso.
 * Founding Studio es gratis desde el 15-oct-2026: precio 0, con sus límites en
 * la descripción (lib/landing/founding-gratis.ts).
 */
export function ofertasPlanesLd() {
  return PLANS.map((plan) => {
    const price = precioMesWeb(plan.id);
    return {
      '@type': 'Offer',
      name: plan.name,
      price,
      priceCurrency: MONEDA,
      description: plan.id === 'BASE' ? `${condicionesFoundingPublicas()} En el nivel gratuito: ${TODO_MENOS_SEDES.toLowerCase()}.` : plan.desc,
      url: `${BASE_URL}/precios`,
      availability: 'https://schema.org/InStock',
      eligibleRegion: { '@type': 'Country', name: 'ES' },
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price,
        priceCurrency: MONEDA,
        valueAddedTaxIncluded: true,
        referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MON' },
      },
    };
  });
}

export function softwareApplicationLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': `${BASE_URL}/#software`,
    name: 'Centra',
    applicationCategory: 'BusinessApplication',
    // Web (panel y app de la alumna desde el navegador) y Android (la app Centra en Google Play). iOS no: no hay app en App Store.
    operatingSystem: 'Web, Android',
    url: BASE_URL,
    publisher: { '@id': ID_ORGANIZACION },
    description:
      `Centra es una ${PLATAFORMA} para centros y estudios boutique de Pilates (Reformer, Mat o suelo), yoga y barre${EN_PAIS}. Centraliza las reservas online, los lugares fijos, las recuperaciones, las membresías y los packs, los cobros recurrentes, la facturación, el equipo y la app con la que reservan los clientes.`,
    inLanguage: ES ? 'es-ES' : 'es-AR',
    image: `${BASE_URL}/compartir/software-gestion-estudios-pilates-yoga-barre.jpg`,
    screenshot: imagenLd(imagenesDePagina('/')[0]),
    // Lo que el producto hace hoy, en las palabras de la página (nada congelado
    // ni «próximamente»; ver lib/frozen-features.ts).
    featureList: [
      'Reservas online por clase y por reformer, con lista de espera',
      'Lugares fijos semanales y recuperaciones según las reglas del estudio',
      ES ? 'Packs, cuotas mensuales y cobros con tarjeta con reintento, y remesa SEPA para el banco' : 'Packs, cuotas mensuales y cobros con Mercado Pago',
      'App con el nombre, el logo y los colores del estudio',
      ES ? 'Facturas con numeración legal' : 'Factura electrónica de ARCA',
      'Calendario por salas',
      'Importación desde Excel y otros programas, con acta y botón de deshacer',
      'Asistente «Preguntale a Centra»: consulta datos y prepara clases, salas, eventos y turnos con confirmación',
      'Varias sedes con un solo acceso y los datos separados',
      'Gestión de instructores, disponibilidad y sustituciones con tu visto bueno',
    ],
    keywords: 'programa para centros de Pilates, programa para centros de yoga, programa para estudios de barre, software de gestión para estudios de Pilates, yoga y barre',
    audience: { '@type': 'Audience', audienceType: 'Centros y estudios boutique de Pilates, yoga y barre' },

    // TODO: añadir `aggregateRating` ({ '@type': 'AggregateRating', ratingValue,
    // reviewCount }) en cuanto haya reseñas reales del SOFTWARE Centra
    // (p. ej. G2/Capterra, o un módulo de testimonios propio) — nunca un valor
    // inventado, Google Rich Results lo penaliza. `lib/inngest/valoraciones.ts`
    // es un sistema distinto: valora las CLASES de cada estudio, no el producto.
    offers: ofertasPlanesLd(),
  };
}
