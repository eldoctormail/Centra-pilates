// La portada de cada página de función: su foto (o su objeto), la pieza del producto que va encima, la pantalla real que
// se enseña debajo y la foto del cierre. Un sitio para las 22, para que ninguna repita la imagen de otra.
//
// ⚠️ Los datos de las piezas son un ejemplo y tienen que cuadrar con lo que cuenta la página (los mismos plazos, los mismos importes):
// si cambia el texto, cambia la pieza. Las fotos salen de scripts/funcionalidades-portadas.mjs; los objetos son copia de los de public/inicio/ (los del panel) con
// un nombre que los describe. Todas en public/producto/portadas/.
import type { NombreFoto } from '../home-nueva/fotos.ts';
import { FUNCIONES_DE_ESPANA as ES } from '../../lib/locale.ts';
import { DISCIPLINAS } from '../soluciones/disciplinas/fotos.ts';
import { MONEDA, muestra } from '../../lib/moneda.ts';

// El pack del ejemplo cuesta lo mismo que dicen el posnet y la caja dibujados ($45.000).
const PACK = MONEDA === 'EUR' ? '95,00 €' : '$ 45.000';
const GERENCIA = ES ? 'Gràcia' : 'Palermo';
const SEGUNDA_SEDE = ES ? 'Sant Cugat' : 'Vicente López';

export interface FilaPieza {
  texto: string;
  detalle?: string;
  /** A la derecha: un importe o una hora. */
  valor?: string;
  estado?: { texto: string; tono: 'ok' | 'aviso' | 'neutro' };
  /** Fila marcada como hecha. */
  hecho?: boolean;
}

export interface Pieza {
  titulo?: string;
  dato?: string;
  /** Una cifra grande con su barra (`parte`, de 0 a 1). */
  cifra?: { valor: string; etiqueta: string; parte: number };
  filas?: FilaPieza[];
  /** La última línea va en grande (un total). */
  total?: { texto: string; valor: string };
  aviso?: string;
}

export interface Portada {
  /** Sin imagen, la pieza va sola y en grande. `objeto`: un render sobre su propio fondo, no una foto a sangre. */
  imagen?: { tipo: 'foto'; archivo: string; alt: string; encuadre?: string } | { tipo: 'objeto'; src: string; alt: string; fondo: string };
  pieza: Pieza;
  /** Lo que cuenta la pieza, para quien no la ve. */
  descripcion: string;
  /** La pantalla real, a lo ancho, bajo la portada. */
  pantalla?: { foto: NombreFoto; alt: string; pie: string };
  cierre: 'meditacion' | 'postura' | 'retrato' | 'alumna3';
}

const GRIS = '#f1f1f1';
const objeto = (nombre: string, alt: string, fondo = GRIS) => ({ tipo: 'objeto' as const, src: `/producto/portadas/${nombre}.webp`, alt, fondo });
const foto = (archivo: string, alt: string, encuadre?: string) => ({ tipo: 'foto' as const, archivo, alt, encuadre });

export const PORTADAS: Record<string, Portada> = {
  'reservas-online': {
    imagen: foto('mujer-esterilla-reserva-clase-movil', 'Una mujer con la esterilla al hombro mira su celular'),
    pieza: { titulo: 'Reformer · hoy 9:30', dato: 'Reservada a las 7:02', filas: [
      { texto: 'Reformer 4', detalle: 'Elegido en el mapa de la sala', hecho: true },
      { texto: '1 sesión de su pack', detalle: 'Le quedan 5', hecho: true },
    ] },
    descripcion: 'Ejemplo de una reserva hecha desde el celular a las 7:02: el reformer que eligió y la sesión que gasta de su pack.',
    cierre: 'retrato',
  },
  'lista-de-espera': {
    imagen: foto('reformers-negros-sala-pilates', 'Reformers tapizados en negro, vacíos, en una sala de Pilates'),
    pieza: { titulo: 'Se libera un lugar', dato: 'Reformer · mañana 19:00', filas: [
      { texto: 'Lucía Gómez', detalle: 'Primero de la cola', estado: { texto: 'Avisado', tono: 'ok' } },
      { texto: 'Marta Prieto', detalle: 'Segundo', estado: { texto: 'En espera', tono: 'neutro' } },
    ], aviso: 'Lucía tiene 2 horas para aceptar. Su pack no se toca hasta entonces.' },
    descripcion: 'Ejemplo de la lista de espera: al liberarse un lugar se avisa al primero de la cola, que tiene dos horas para aceptar.',
    cierre: 'postura',
  },
  'calendario-y-salas': {
    imagen: objeto('sala-reformers-miniatura-8-lugares', 'Una sala en miniatura con cuatro reformers y una pegatina de 8 lugares'),
    pieza: { titulo: 'Sala Reformer', dato: 'Esta semana', cifra: { valor: '7 de 8', etiqueta: 'puestos disponibles', parte: 7 / 8 }, filas: [
      { texto: 'Reformer 5', detalle: 'Averiado, sin fecha de vuelta', estado: { texto: 'Fuera de servicio', tono: 'aviso' } },
    ] },
    descripcion: 'Ejemplo de una sala con un reformer averiado: el aforo de sus clases baja solo de ocho a siete puestos.',
    pantalla: { foto: 'productoCalendario', alt: 'Calendario semanal del panel de Centra con datos de ejemplo: las clases de cada día con su instructor y sus lugares, y la ocupación arriba', pie: 'El calendario del panel, con los datos de un estudio de ejemplo.' },
    cierre: 'meditacion',
  },
  'clases-recurrentes': {
    imagen: foto('tres-mujeres-misma-postura-clase', 'Tres mujeres hacen la misma postura delante de una cristalera'),
    pieza: { titulo: 'Reformer · martes 19:00', dato: 'Se acaba en 2 semanas', filas: [
      { texto: '12 semanas más', detalle: 'Mismo instructor, sala y aforo', hecho: true },
      { texto: 'Un martes se salta', detalle: 'El centro cierra ese día', estado: { texto: 'Sin clase', tono: 'neutro' } },
    ] },
    descripcion: 'Ejemplo de una serie que está a punto de acabarse: se renueva doce semanas más y se salta el día que el centro cierra.',
    cierre: 'postura',
  },
  'plazas-fijas': {
    imagen: foto('clienta-selfie-espejo-reformers', 'Un cliente se hace una foto en el espejo de un estudio con reformers'),
    pieza: { titulo: 'Su sitio de los martes', dato: 'Reformer · 19:00', filas: [
      { texto: 'Martes 5', estado: { texto: 'Reservada', tono: 'ok' } },
      { texto: 'Martes 12', detalle: 'De viaje', estado: { texto: 'En pausa', tono: 'neutro' } },
      { texto: 'Martes 19', estado: { texto: 'Reservada', tono: 'ok' } },
    ] },
    descripcion: 'Ejemplo de una clase fija de los martes: se reserva sola cada semana, menos la que está en pausa.',
    cierre: 'meditacion',
  },
  'cancelaciones-y-politicas': {
    imagen: foto('sala-reformers-vacia', 'Una sala de reformers vacía'),
    pieza: { titulo: 'Cancela a las 18:40', dato: 'Reformer de las 19:00', filas: [
      { texto: 'La sesión no vuelve a su pack', detalle: 'Fuera del plazo que pusiste' },
      { texto: 'El lugar queda libre', detalle: 'Se ofrece a la lista de espera', hecho: true },
    ] },
    descripcion: 'Ejemplo de una cancelación veinte minutos antes: no recupera la sesión, pero el lugar se libera para la lista de espera.',
    cierre: 'retrato',
  },
  'control-de-asistencia': {
    imagen: foto('clienta-sonriente-caja-reformer', 'Un cliente sonríe sentado en la caja de un reformer'),
    pieza: { titulo: 'Lucía Gómez', dato: 'QR leído a las 18:52', filas: [
      { texto: 'Reformer · 19:00', detalle: 'Reserva confirmada', estado: { texto: 'Entrá', tono: 'ok' } },
    ], cifra: { valor: '7 de 8', etiqueta: 'llegaron', parte: 7 / 8 } },
    descripcion: 'Ejemplo del control de asistencia: al leer su QR, Centra comprueba que tiene lugar en la clase de las 19:00.',
    cierre: 'meditacion',
  },
  'app-para-alumnas': {
    imagen: objeto('movil-app-estudio-pilates', 'Un celular con la app de un estudio de Pilates'),
    pieza: { titulo: 'Tu próxima clase', dato: 'Hoy, 19:00', filas: [
      { texto: 'Reformer', detalle: 'Con Marta, en Sala Reformer', estado: { texto: 'Confirmada', tono: 'ok' } },
      { texto: 'Pack 10 Reformer', detalle: 'Te quedan 6 sesiones' },
    ] },
    descripcion: 'Ejemplo de lo que ve un cliente en la app: su próxima clase y las sesiones que le quedan en el pack.',
    cierre: 'alumna3',
  },
  'cobros-recurrentes': {
    imagen: foto('clienta-consulta-movil-cuota-estudio', 'Un cliente de un estudio consulta su celular', 'center 20%'),
    pieza: { titulo: 'Cuota mensual', dato: muestra(119, 2), filas: ES ? [
      { texto: 'Día 1', detalle: 'La tarjeta falla', estado: { texto: 'Se reintenta', tono: 'aviso' } },
      { texto: 'Día 3', detalle: 'Primer reintento', estado: { texto: 'Cobrada', tono: 'ok' } },
    ] : [
      { texto: 'Día 1', detalle: 'Le llega el aviso para renovar', estado: { texto: 'Pendiente', tono: 'aviso' } },
      { texto: 'Día 3', detalle: 'Pagá desde la app con Mercado Pago', estado: { texto: 'Cobrada', tono: 'ok' } },
    ] },
    descripcion: ES
      ? 'Ejemplo de una cuota cuya tarjeta falla el día 1 y se cobra sola en el reintento del día 3.'
      : 'Ejemplo de una cuota que avisa el día 1 y se paga el día 3 desde la app, con Mercado Pago.',
    pantalla: { foto: 'productoCobros', alt: 'Pantalla de cobros del panel de Centra con datos de ejemplo: lo cobrado este mes, lo pendiente y las próximas cuotas', pie: 'La pantalla de cobros, con los datos de un estudio de ejemplo.' },
    cierre: 'postura',
  },
  'bonos-y-membresias': {
    imagen: objeto('tarjeta-pack-10-clases', 'Una caja con pegatinas de un estudio y una tarjeta de pack de 10 clases'),
    pieza: { titulo: 'Pack 10 Mat', dato: PACK, cifra: { valor: '6 de 10', etiqueta: 'sesiones por usar', parte: .6 }, filas: [
      { texto: 'Vale para Mat', detalle: 'Y no para Reformer ni Barre' },
      { texto: 'Caduca a los 90 días' },
    ] },
    descripcion: 'Ejemplo de un pack de diez sesiones de Mat con seis por usar, su caducidad y las clases para las que vale.',
    pantalla: { foto: 'productoPlanes', alt: 'Pantalla de membresías del panel de Centra con datos de ejemplo: cada cuota, pack y clase suelta con sus sesiones, su precio y cuántos clientes la tienen', pie: 'Las tarifas de un estudio de ejemplo, en el panel.' },
    cierre: 'meditacion',
  },
  'tpv-y-caja': {
    imagen: objeto('posnet-tarjeta-cobro', 'Un posnet con el pago aprobado y una tarjeta'),
    pieza: { titulo: 'Venta en el mostrador', dato: 'Lucía Gómez', filas: [
      { texto: 'Pack 10 Mat', valor: PACK },
      { texto: 'En su ficha', detalle: '10 sesiones por usar', hecho: true },
    ], total: { texto: 'Con tarjeta', valor: PACK } },
    descripcion: 'Ejemplo de una venta en la Caja: un pack cobrado con tarjeta, con sus diez sesiones ya en la ficha del cliente.',
    pantalla: { foto: 'productoCaja', alt: 'La Caja del panel de Centra con datos de ejemplo: el catálogo de packs y productos y, a la derecha, el ticket de un cliente con el IVA desglosado y el total', pie: 'La Caja, con los datos de un estudio de ejemplo.' },
    cierre: 'retrato',
  },
  facturacion: {
    pieza: { titulo: 'Factura 2027-0142', dato: 'Pack 5 Reformer', filas: [
      { texto: 'Base imponible', valor: muestra(71.9, 2) },
      { texto: 'IVA (21 %)', valor: muestra(15.1, 2) },
    ], total: { texto: 'Total', valor: muestra(87, 2) }, aviso: ES ? 'Emitida al cobrar. El número lo pone Centra y no se repite.' : 'La autoriza ARCA, con su CAE y su QR.' },
    descripcion: 'Ejemplo de una factura emitida al cobrar un pack: base imponible, IVA y total, con su número correlativo.',
    cierre: 'postura',
  },
  'cierre-de-ano': {
    imagen: foto('calculadora-notas-cierre-de-ano', 'Una calculadora sobre unas notas'),
    pieza: { titulo: 'Resumen de 2026', filas: [
      { texto: 'Base imponible', valor: muestra(48200, 2) },
      { texto: 'IVA repercutido', valor: muestra(10122, 2) },
    ], total: { texto: 'Total facturado', valor: muestra(58322, 2) }, aviso: 'Cuarto trimestre enviado a tu gestoría el 1 de enero.' },
    descripcion: 'Ejemplo del cierre de año: base imponible, IVA repercutido y total facturado, con el trimestre enviado a la gestoría.',
    cierre: 'retrato',
  },
  'ficha-de-clienta': {
    imagen: objeto('archivador-fichas-de-clientes', 'Un archivador del que salen volando fichas de clientes'),
    pieza: { titulo: 'Lucía Gómez', dato: 'Viene desde 2025', filas: [
      { texto: 'Reformer 2 por semana', detalle: 'Le quedan 3 sesiones este mes' },
      { texto: 'Última clase', detalle: 'Reformer, el martes con Marta' },
      { texto: 'Cuidado con la rodilla derecha', detalle: 'Solo lo lee quien le da clase', estado: { texto: 'Adaptar', tono: 'aviso' } },
    ] },
    descripcion: 'Ejemplo de la ficha de un cliente: su plan, su última clase y la limitación que tiene que conocer quien le da clase.',
    pantalla: { foto: 'productoFicha', alt: 'Ficha de un cliente en el panel de Centra con datos de ejemplo: su plan, su próxima clase, su última asistencia, lo que tiene pendiente y sus datos de contacto', pie: 'La ficha de un cliente, con datos de ejemplo.' },
    cierre: 'alumna3',
  },
  'clase-de-prueba': {
    imagen: objeto('entrada-clase-de-prueba-esterilla', 'Una entrada de «clase de prueba» sobre una esterilla'),
    pieza: { titulo: 'Clase de prueba', dato: muestra(10), filas: [
      { texto: 'Nunca vino ni compró', detalle: 'Puede estrenarla', hecho: true },
      { texto: 'Una sola vez', detalle: 'Y con una clase concreta', hecho: true },
    ] },
    descripcion: 'Ejemplo de una clase de prueba: Centra comprueba que la persona es nueva antes de dejarle estrenarla.',
    cierre: 'meditacion',
  },
  'automatizaciones-y-avisos': {
    imagen: objeto('sobre-campana-avisos-a-clientes', 'Un sobre abierto entre una campana y un globo de mensaje'),
    pieza: { titulo: 'Avisos de hoy', filas: [
      { texto: 'Mañana tenés Reformer a las 9:30', detalle: 'Recordatorio, de serie', estado: { texto: 'Enviado', tono: 'ok' } },
      { texto: 'Te queda 1 sesión en el pack', detalle: 'Regla que encendiste vos', estado: { texto: 'Enviado', tono: 'ok' } },
    ] },
    descripcion: 'Ejemplo de dos avisos que salen solos: el recordatorio de la clase de mañana y el del pack que se acaba.',
    cierre: 'retrato',
  },
  'gestion-de-instructoras': {
    imagen: foto('instructoras-tableta-sala-reformers', 'Dos instructores se ríen con una tableta en su sala de reformers'),
    pieza: { titulo: 'Marta Ruiz', dato: 'Instructor', filas: [
      { texto: 'Lunes a jueves', detalle: 'De 9:00 a 14:00', estado: { texto: 'Disponible', tono: 'ok' } },
      { texto: 'Del 3 al 17 de agosto', detalle: 'Vacaciones', estado: { texto: 'Bloqueado', tono: 'neutro' } },
      { texto: 'Tarifa', valor: `${muestra(18)}/h` },
    ] },
    descripcion: 'Ejemplo de la ficha de un instructor: cuándo puede trabajar, sus vacaciones y su tarifa por hora.',
    pantalla: { foto: 'productoEquipo', alt: 'Pantalla de equipo del panel de Centra con datos de ejemplo: cuántas clases da cada instructor esta semana, el coste del mes y quién está en clase ahora', pie: 'El equipo de un estudio de ejemplo, en el panel.' },
    cierre: 'postura',
  },
  'control-horario': {
    imagen: foto('entrenador-mira-reloj-control-horario', 'Un entrenador mira su reloj junto a un cliente'),
    pieza: { titulo: 'Marta Ruiz', dato: 'Hoy', filas: [
      { texto: 'Entrada', valor: '9:02' },
      { texto: 'Empieza Reformer', valor: '9:31' },
      { texto: 'Salida', valor: '14:05' },
    ], total: { texto: 'Jornada', valor: '5 h 3 min' } },
    descripcion: 'Ejemplo de una jornada fichada: la entrada, la hora real a la que empezó la clase y la salida.',
    pantalla: { foto: 'productoFichajes', alt: 'Pantalla de tiempo trabajado del panel de Centra con datos de ejemplo: las horas fichadas, las clases dadas y el coste estimado de cada instructor en enero', pie: 'El tiempo trabajado en un mes de ejemplo.' },
    cierre: 'meditacion',
  },
  citas: {
    imagen: foto('sesion-individual-pilates-instructora-clienta', 'Una sesión individual: instructor y cliente, frente a frente'),
    pieza: { titulo: 'Valoración inicial', dato: '45 min', filas: [
      { texto: 'Miércoles, 12:00', detalle: 'Con Marta Ruiz', estado: { texto: 'Confirmada', tono: 'ok' } },
      { texto: 'Sin solape', detalle: 'Su siguiente clase es a las 13:00', hecho: true },
    ] },
    descripcion: 'Ejemplo de una valoración inicial de 45 minutos: Centra comprueba que quien la da no tiene otra cosa a esa hora.',
    cierre: 'alumna3',
  },
  sustituciones: {
    imagen: foto('instructora-estira-sala-reformers', 'Un instructor estira en una sala con reformers'),
    pieza: { titulo: 'Mañana, Reformer 9:30', dato: 'Sin instructor', filas: [
      { texto: 'Hugo Sanz', detalle: 'Libre y da Reformer', estado: { texto: 'Avisado', tono: 'ok' } },
      { texto: 'Irene Soler', detalle: 'La siguiente si no contesta', estado: { texto: 'En cola', tono: 'neutro' } },
    ] },
    descripcion: 'Ejemplo de una sustitución: Centra avisa primero a quien está libre y sabe dar esa clase, y pasa al siguiente si no contesta.',
    cierre: 'retrato',
  },
  'multi-centro': {
    imagen: objeto('plano-centro-marcador-ubicacion', 'El plano de un centro con un marcador de ubicación', '#fce9dd'),
    pieza: { titulo: 'Marta entra una sola vez', dato: '2 centros', filas: [
      { texto: GERENCIA, detalle: 'Lunes a viernes, mañanas', estado: { texto: 'Gerencia', tono: 'ok' } },
      { texto: SEGUNDA_SEDE, detalle: 'Martes y jueves, tardes', estado: { texto: 'Instructor', tono: 'neutro' } },
    ] },
    descripcion: `Ejemplo de una persona que trabaja en dos centros con la misma cuenta: gerencia en ${GERENCIA} e instructor en ${SEGUNDA_SEDE}.`,
    cierre: 'postura',
  },
  'informes-y-rentabilidad': {
    imagen: foto('sala-reformers-madera-clara', 'Una sala de reformers de madera clara'),
    pieza: { titulo: 'Reformer · martes 19:00', dato: '6 asistentes', filas: [
      { texto: 'Lo que aporta quien vino', valor: muestra(83.36, 2) },
      { texto: 'Instructor, 1 hora', valor: `−${muestra(42, 2)}` },
    ], total: { texto: 'Margen sobre coste de instructor', valor: muestra(41.36, 2) } },
    descripcion: 'Ejemplo del margen de una clase: lo que aportan los seis asistentes menos la hora de instructor.',
    pantalla: { foto: 'productoInformes', alt: 'Informes del panel de Centra con datos de ejemplo: lo cobrado en el mes, la ocupación y el desglose por cuotas y packs', pie: 'Los informes del panel, con los datos de un estudio de ejemplo.' },
    cierre: 'alumna3',
  },
};

/** Las fotos que en su página van enteras, sin caja y con el fondo transparente (scripts/funcionalidades-portadas.mjs, `entera`). */
export const ANCHOS_ENTERA = [640, 960, 1400] as const;
export const ENTERAS: Record<string, { ancho: number; alto: number }> = { 'dos-amigas-rien-despues-de-entrenar': { ancho: 1400, alto: 933 } };
export const rutaEntera = (archivo: string, ancho: number, ext: 'avif' | 'webp') => `/producto/portadas/${archivo}-entera-${ancho}.${ext}`;

/** Las páginas de soluciones: su foto y la del cierre. La pieza de encima la escribe cada página (`avisos`). */
export const SOLUCIONES: Record<string, { imagen: ReturnType<typeof foto>; cierre: Portada['cierre'] }> = {
  'programa-de-gestion-para-estudio-de-pilates': { imagen: foto(DISCIPLINAS.pilates.archivo, DISCIPLINAS.pilates.alt), cierre: 'alumna3' },
  'estudio-de-pilates-reformer': { imagen: foto('clienta-ejercicio-brazos-reformer', 'Un cliente trabaja los brazos acostado en un reformer'), cierre: 'retrato' },
  'estudio-de-yoga': { imagen: foto(DISCIPLINAS.yoga.archivo, DISCIPLINAS.yoga.alt), cierre: 'postura' },
  'estudio-de-barre': { imagen: foto(DISCIPLINAS.barre.archivo, DISCIPLINAS.barre.alt), cierre: 'retrato' },
  'abrir-un-estudio': { imagen: foto('dos-amigas-rien-despues-de-entrenar', 'Dos amigas en ropa deportiva caminan del brazo riéndose, sobre un fondo magenta y violeta'), cierre: 'meditacion' },
  'cambiar-de-software': { imagen: foto('brindis-botellas-despues-de-entrenar', 'Dos personas brindan con sus botellas después de entrenar'), cierre: 'meditacion' },
};

/** Las fotos cuadradas (scripts/funcionalidades-portadas.mjs) y dónde están. */
export const ANCHOS_PORTADA = [480, 900] as const;
export const rutaPortadaFuncion = (archivo: string, ancho: number, ext: 'avif' | 'webp') => `/producto/portadas/${archivo}-${ancho}.${ext}`;

export const slugDe = (path: string) => path.split('/').pop() ?? '';
export const portadaDe = (path: string): Portada | undefined => (path.startsWith('/funcionalidades/') ? PORTADAS[slugDe(path)] : undefined);
export const solucionDe = (path: string) => (path.startsWith('/soluciones/') ? SOLUCIONES[slugDe(path)] : undefined);
/** El cierre de las páginas que no son ni función ni solución. */
const CIERRES: Record<string, Portada['cierre']> = { '/precios': 'alumna3', '/sobre-tentare': 'retrato', '/seguridad': 'postura' };
export const cierreDe = (path: string): Portada['cierre'] => (portadaDe(path) ?? solucionDe(path))?.cierre ?? CIERRES[path] ?? 'meditacion';
