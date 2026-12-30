import { FUNCIONES_DE_ESPANA } from '../locale.ts';
import { LEGAL } from '../legal-info.ts';

// I-079: la regla que decidió el fundador (30-dic-2026) para quien baja de plan. Un solo sitio para el texto.
// Con Mercado Pago el propio estudio cambia de plan, también a uno más chico, desde su panel.
export const TEXTO_BAJAR_DE_PLAN = FUNCIONES_DE_ESPANA
  ? `Para bajar de plan, escribinos a ${LEGAL.emailSoporte}. Si lo pedís antes de renovar y ya se te cobró el plan anterior, revisamos tu caso para devolverte la diferencia; si lo pedís después, se aplica desde la siguiente factura.`
  : 'Subís o bajás de plan cuando quieras, en Configuración → Plan de Centra.';
