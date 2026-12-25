// Motivos de baja. Opcionales: no elegir nada y «Prefiero no responder» valen igual.
// El código es lo único que sale a analítica; no hay texto libre (guardarlo pide un registro propio
// de acceso restringido y con plazo de borrado, que todavía no existe).

import { LEGAL } from '../../legal-info.ts';

export const MOTIVOS_BAJA = [
  { codigo: 'precio', texto: 'El precio' },
  { codigo: 'falta_funcion', texto: 'Me falta algo que necesito' },
  { codigo: 'dificil', texto: 'Me cuesta usarlo' },
  { codigo: 'otra_herramienta', texto: 'Me voy a otra herramienta' },
  { codigo: 'cierro', texto: 'Cierro o paro el estudio' },
  { codigo: 'sin_respuesta', texto: 'Prefiero no responder' },
] as const;

export type CodigoMotivoBaja = (typeof MOTIVOS_BAJA)[number]['codigo'];

export function motivoDeBaja(v: unknown): { codigo: CodigoMotivoBaja; texto: string } {
  return MOTIVOS_BAJA.find((m) => m.codigo === v) ?? MOTIVOS_BAJA[MOTIVOS_BAJA.length - 1];
}

/** Lo único que se promete sobre plan y precio: el portal de Stripe no deja cambiar de plan. */
export const AYUDA_PLAN_Y_COSTE = 'Si necesitás ajustar tu plan o resolver el coste, podés contactar con soporte.';

/** Ayuda bajo el motivo elegido. Solo lo que ya se puede hacer hoy: ni ofertas ni descuentos. */
export function ayudaDeBaja(codigo: string): string | null {
  switch (codigo) {
    case 'precio': return `${AYUDA_PLAN_Y_COSTE} También podés continuar con la baja.`;
    case 'falta_funcion': return `Escribinos a ${LEGAL.emailSoporte} qué te falta: nos sirve para saber qué hacer primero.`;
    case 'dificil': return `Te ayudamos a dejarlo configurado: escribinos a ${LEGAL.emailSoporte}.`;
    case 'otra_herramienta': return 'Descargá tus datos antes de irte para llevártelos.';
    case 'cierro': return 'Descargá tus datos y tus facturas antes de cerrar.';
    default: return null;
  }
}
