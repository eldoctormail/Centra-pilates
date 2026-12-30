// ─────────────────────────────────────────────────────────────────────────────
// Lo que dice la bienvenida del alta (27-dic-2026, encargo de Marcos): la tarjeta de su plan y «¿Cómo podemos
// ayudarte?». Los textos son los suyos, palabra por palabra; los precios y los topes salen de donde se cobran.
//
// Puro, sin `@/` ni React: lo leen el alta (/crear-estudio), el panel (quien la dejó a medias) y sus pruebas.
// ─────────────────────────────────────────────────────────────────────────────

import { FUNCIONES_DE_ESPANA } from '../locale.ts';
import { LEGAL } from '../legal-info.ts';
import { PLAN_ENTITLEMENTS, PLAN_INFO, type Plan } from '../billing/entitlements.ts';
import { GRATIS_MARGEN_DIAS, GRATIS_RESERVAS_MES } from '../landing/founding-gratis.ts';
import { TRIAL_DIAS } from '../billing/trial.ts';
import { importeDe, precio, type IntervaloUi } from '../billing/intervalo-ui.ts';

export interface TarjetaDePlan {
  nombre: string;
  precio: string;
  titulo: readonly [string, string];
  texto: string;
  incluye: readonly string[];
  pie: string;
}

const alMes = (plan: Plan, cada: IntervaloUi = 'mensual') => `${precio(importeDe(PLAN_INFO[plan].precioMes, cada))}/${cada === 'anual' ? 'año' : 'mes'}`;
const preguntas = (plan: Plan) => `${PLAN_ENTITLEMENTS[plan].consultasAsistenteMes} preguntas al mes a Centra`;
const SIN_PERMANENCIA = 'Sin permanencia. Podés dejarlo cuando quieras.';

/**
 * La tarjeta de su plan. `gratis`: Founding Studio empieza gratis (lib/alta/founding-gratis-alta.ts); si no, son los días
 * de prueba. `porPagar`: lo ha elegido en la web y todavía no lo tiene: se dice, para que nadie crea que ya está hecho.
 */
export function tarjetaDePlan(plan: Plan, o: { gratis: boolean; porPagar?: boolean; intervalo?: IntervaloUi }): TarjetaDePlan {
  if (plan === 'CADENA') {
    return {
      nombre: 'Plan Cadena', precio: alMes('CADENA'),
      titulo: ['Se te fue un poco', 'de las manos.'],
      texto: 'Empezaste con un estudio y mirá lo que armaste. Varios centros, un equipazo y toda una comunidad alrededor de tu marca. ¡Bendito lío!',
      incluye: ['Todo lo del Plan Estudio', 'Todas tus sedes en un mismo panel', preguntas('CADENA')],
      pie: SIN_PERMANENCIA,
    };
  }
  if (plan === 'ESTUDIO') {
    return {
      nombre: 'Plan Estudio', precio: alMes('ESTUDIO', o.intervalo),
      titulo: ['Vos también merecés', 'un respiro.'],
      texto: 'Se lo decís veinte veces al día a tus clientes. Respirá, relajá los hombros, soltá la tensión… Bueno, ahora te toca a vos.',
      incluye: ['Todo lo de Founding Studio, sin tope', 'Sustituciones automáticas', preguntas('ESTUDIO')],
      pie: o.porPagar ? 'Todavía no se te cobra nada: el pago lo confirmás al terminar.' : SIN_PERMANENCIA,
    };
  }
  return {
    nombre: 'Founding Studio', precio: o.gratis ? 'Gratis' : `${TRIAL_DIAS} días gratis`,
    titulo: ['Un aplauso para quien', 'está detrás de todo esto.'],
    texto: 'Sí, para vos. Que seguramente hace un buen rato que pensás en cómo mejorar la experiencia de los demás y muy poquito en reconocer todo lo que conseguiste.',
    incluye: [
      o.gratis ? `${GRATIS_RESERVAS_MES} reservas cada 30 días` : 'Sin tarjeta para empezar',
      'Clientes sin límite',
      'Reservas, cobros y app para tu gente',
    ],
    pie: o.gratis
      ? `Si pasás de ${GRATIS_RESERVAS_MES} reservas te avisamos, y tenés ${GRATIS_MARGEN_DIAS} días para elegir el plan de ${alMes('BASE')}. ${FUNCIONES_DE_ESPANA ? `Podés subir de plan cuando quieras, en Configuración; para bajar, escribinos a ${LEGAL.emailSoporte}.` : 'Cambiás de plan cuando quieras, en Configuración.'}`
      : `Después, ${alMes('BASE')}. ${SIN_PERMANENCIA}`,
  };
}

/** «¿Cómo podemos ayudarte?», en su orden. Lo elegido se guarda tal cual en `studios.onb_prioridad`. */
export const NECESIDADES = [
  'Organizar mis clases',
  'Gestionar reservas',
  'Cobrar sin perseguir a nadie',
  'Organizar clases fijas y recuperos',
  'Llenar más clases',
  'Cuidar a mi gente',
  'Coordinar al equipo',
  'Tener mi propia app',
  'Jubilar el Excel',
  'Cambiar de programa',
] as const;
export type Necesidad = (typeof NECESIDADES)[number];

/** Las que ya eligió y siguen existiendo, en el orden en que se enseñan. */
export function necesidadesElegidas(guardadas: readonly string[] | null | undefined): Necesidad[] {
  return NECESIDADES.filter((n) => guardadas?.includes(n));
}
