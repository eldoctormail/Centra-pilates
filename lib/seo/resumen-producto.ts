import { PLAN_INFO } from '../billing/entitlements.ts';
import { precio } from '../billing/intervalo-ui.ts';
import { condicionesFoundingPublicas } from '../landing/founding-gratis.ts';
import { EN_PAIS, PLATAFORMA } from './entidad.ts';
import { FUNCIONES_DE_ESPANA as ES } from '../locale.ts';

export type RespuestaProducto = {
  id: string;
  q: string;
  a: string;
  fuentes: readonly { href: string; texto: string }[];
};

// Respuestas públicas de la página de entidad. El HTML y FAQPage consumen el mismo
// contenido; las condiciones numéricas se derivan de las reglas del producto.
// ⚠️ Función, no constante: los precios se editan desde /interno/precios y una
// constante se quedaría con el valor que tuviera al cargar el módulo.
// En Centra (Argentina) las respuestas cambian lo que es de España: cobros con
// Mercado Pago, factura de ARCA y las integraciones que tiene sentido nombrar.
export function resumenProducto(): readonly RespuestaProducto[] {
  return [
    {
      id: 'que-es',
      q: '¿Qué es Centra y para quién está pensado?',
      a: `Centra es una ${PLATAFORMA} para centros y estudios boutique de Pilates (Reformer, Mat o suelo), yoga y barre${EN_PAIS}. Centraliza en un solo sitio las reservas online, los lugares fijos, las recuperaciones, las membresías y los packs, los cobros recurrentes, la facturación, el equipo y la app con la que reservan los clientes. Cada disciplina se configura como un tipo de clase, y otras disciplinas pueden configurarse igual cuando encajan en el motor de reservas (clases con horario, sala, aforo e instructor); es la misma plataforma para un estudio independiente y para varias sedes bajo una misma marca.`,
      fuentes: [{ href: '/funcionalidades', texto: 'Ver las funcionalidades' }, { href: '/soluciones/programa-de-gestion-para-estudio-de-pilates', texto: 'Para centros de Pilates' }, { href: '/soluciones/estudio-de-yoga', texto: 'Para centros de yoga' }, { href: '/soluciones/estudio-de-barre', texto: 'Para estudios de barre' }],
    },
    {
      id: 'reservas-y-espera',
      q: '¿Cómo gestiona las reservas, las cancelaciones y la lista de espera?',
      a: `Las clientes pueden reservar y cancelar desde su portal. El estudio configura las reglas de reserva y cancelación por tipo de clase. Cuando queda ${ES ? 'un lugar libre' : 'un lugar libre'}, la lista de espera permite ofrecer${ES ? 'la' : 'lo'} a la siguiente persona con un plazo de aceptación; el pack se descuenta al confirmar, no al recibir la oferta.`,
      fuentes: [{ href: '/funcionalidades/reservas-online', texto: 'Reservas online' }, { href: '/funcionalidades/lista-de-espera', texto: 'Reglas de la lista de espera' }, { href: '/funcionalidades/cancelaciones-y-politicas', texto: 'Cancelaciones y políticas' }],
    },
    {
      id: 'plazas-y-recuperaciones',
      q: '¿Cómo gestiona Centra los lugares fijos y las recuperaciones de Pilates?',
      a: 'La clase fija reserva el lugar semanal de un cliente con una cuota activa que incluya esa clase. Podés aprobar las peticiones de su app o automatizar la aprobación de las que cumplen tus reglas. Cancelar a tiempo una clase fija con límite semanal puede generar una recuperación; si activás el reparto semanal, se comprueba al cerrar la semana. Cancelar una reserva normal con pack devuelve la sesión al pack. Las recuperaciones no permiten superar el máximo mensual de la cuota. La clase fija queda fuera de ese máximo salvo que la cuota active «se para en su máximo» para los meses de cinco semanas.',
      fuentes: [{ href: '/funcionalidades/plazas-fijas', texto: 'Clases fijas y aprobación' }, { href: '/ayuda/bonos/recuperaciones', texto: 'Cuándo se concede una recuperación' }, { href: '/ayuda/bonos/limite-mensual-de-clases', texto: 'Límites de la cuota' }],
    },
    {
      id: 'precios-y-condiciones',
      q: '¿Cuánto cuesta Centra y qué condiciones tiene el plan gratis?',
      a: `${condicionesFoundingPublicas()} Estudio cuesta ${precio(PLAN_INFO.ESTUDIO.precioMes)}/mes y Cadena ${precio(PLAN_INFO.CADENA.precioMes)}/mes, con IVA incluido. No hay permanencia. Las condiciones y opciones de pago vigentes se explican en la página de precios.`,
      fuentes: [{ href: '/precios', texto: 'Precios, límites y complementos' }],
    },
    {
      id: 'app-y-sedes',
      q: '¿Incluye una app para clientes y permite gestionar varias sedes?',
      a: 'El portal para clientes puede llevar el nombre, logo y colores del estudio y se instala desde el navegador. La gestión de varias sedes corresponde al plan Cadena: un solo acceso y un selector de sede, con datos separados. No hay una vista que sume todas las sedes a la vez.',
      fuentes: [{ href: '/funcionalidades/app-para-alumnas', texto: 'App y portal para clientes' }, { href: '/funcionalidades/multi-centro', texto: 'Qué comparte cada sede' }],
    },
    ES
      ? {
          id: 'integraciones',
          q: '¿Qué integraciones tiene y cuáles están en beta o pendientes?',
          a: 'La ayuda documenta Stripe, WhatsApp, Google Calendar, Zoom, Kisi, Klaviyo, Mailchimp y Zapier, con las condiciones de cada conexión. Google Calendar y las sincronizaciones de Klaviyo y Mailchimp se ejecutan al tocar «Sincronizar ahora». ClassPass se registra manualmente. Urban Sports Club está en beta con estudios participantes, sin disponibilidad general. Wellhub todavía no tiene la conexión general abierta ni un plazo de activación confirmado.',
          fuentes: [{ href: '/ayuda/integraciones/integraciones-disponibles', texto: 'Disponibilidad y límites de cada integración' }],
        }
      : {
          id: 'integraciones',
          q: '¿Cómo cobra y qué integraciones tiene?',
          a: 'Los clientes pagan packs y cuotas desde su app con Mercado Pago; en el mostrador se registra efectivo, posnet y transferencia. La ayuda documenta además WhatsApp, Google Calendar, Zoom y Zapier, con las condiciones de cada conexión. Google Calendar se sincroniza al tocar «Sincronizar ahora».',
          fuentes: [{ href: '/ayuda/integraciones/integraciones-disponibles', texto: 'Disponibilidad y límites de cada integración' }],
        },
    {
      id: 'facturacion-y-api',
      q: '¿Qué facturación ofrece y cómo se conecta un programa externo?',
      a: ES
        ? 'Centra emite facturas con numeración legal correlativa. El envío automático de registros a la AEAT mediante Veri*Factu no está activo actualmente. Para integraciones propias existe una API v1 con contrato OpenAPI; los datos de un estudio requieren credenciales y permisos. Centra B2Agents es un proyecto futuro, no un servicio anunciado como disponible.'
        : 'Centra emite la factura electrónica de ARCA (A, B o C, con su CAE y el QR) desde cada recibo cobrado, con el certificado y el punto de venta del estudio. Para integraciones propias existe una API v1 con contrato OpenAPI; los datos de un estudio requieren credenciales y permisos.',
      fuentes: [{ href: '/funcionalidades/facturacion', texto: ES ? 'Facturación y estado de Veri*Factu' : 'Factura electrónica de ARCA' }, { href: '/desarrolladores', texto: 'API, autenticación y permisos' }],
    },
  ];
}
