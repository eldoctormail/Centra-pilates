import { PLAN_INFO } from '@/lib/billing/entitlements';
import { importeDe, precio } from '@/lib/billing/intervalo-ui';
import type { IntencionPlan } from '@/lib/alta/intencion-plan';

/** Lo que se le dice mientras crea la cuenta: qué eligió y que todavía no se cobra. */
export function textoPlanElegido(i: IntencionPlan): string {
  const importe = `${precio(importeDe(PLAN_INFO[i.plan].precioMes, i.intervalo))}/${i.intervalo === 'anual' ? 'año' : 'mes'}`;
  return `Elegiste ${PLAN_INFO[i.plan].nombre} (${importe}). Primero creás tu estudio y después confirmás el pago: todavía no se te cobra nada.`;
}
