import { GRATIS_RESERVAS_MES } from '../landing/founding-gratis.ts';

export type DisciplinaPrueba = 'reformer' | 'yoga' | 'barre';
export type ModeloPrueba = 'cuota' | 'bono';
export const RESULTADOS_PRUEBA = ['Sin probar', 'Cumple', 'No cumple', 'Pendiente de confirmar'] as const;
export type ResultadoPrueba = typeof RESULTADOS_PRUEBA[number];
export interface PerfilPrueba { disciplina: DisciplinaPrueba; modelo: ModeloPrueba; claseFija: boolean }
export interface CasoPrueba { id: string; titulo: string; preparar: string; comprobar: string; fuente: string }

/** Protocolo editorial con datos ficticios. No ejecuta el motor ni evalúa proveedores. */
export function casosPruebaSoftware(p: PerfilPrueba): CasoPrueba[] {
  const fija = p.modelo === 'cuota' && p.claseFija;
  return [
    { id: `aforo-${p.disciplina}`, titulo: p.disciplina === 'reformer' ? 'Una máquina, un lugar' : 'Aforo del grupo', preparar: p.disciplina === 'reformer' ? 'Creá una sala ficticia con 6 reformers y una clase completa.' : `Creá una sala ficticia de ${p.disciplina} con 6 lugares y una clase completa.`, comprobar: 'Intentá una reserva adicional. Comprobá el aforo y qué puede hacer el cliente cuando la clase está llena. En Reformer, pedí que te enseñen la selección de puesto si la necesitás.', fuente: '/funcionalidades/calendario-y-salas' },
    fija
      ? { id: 'cuota-fija', titulo: 'Cinco martes y una clase fija', preparar: 'Usá una cuota que incluya la clase y un mes con cinco martes. Asigná una clase fija los martes.', comprobar: 'Revisá las cinco fechas, el precio y los límites por separado. En Centra la clase fija exige cuota y, de serie, queda fuera del máximo mensual; si la cuota elige «Se para en su máximo», se reserva solo hasta llegar a él. Comprobá qué sucede al cancelar a tiempo y al pausar el lugar.', fuente: '/ayuda/bonos/plazas-fijas' }
      : p.modelo === 'bono'
        ? { id: 'bono', titulo: 'Reserva, cancelación y saldo del pack', preparar: 'Usá un pack ficticio de 10 sesiones. Reservá una clase y cancelala dentro del plazo permitido.', comprobar: 'Compará el saldo antes y después y la caducidad. En Centra cancelar a tiempo una reserva normal devuelve la sesión al pack; no crea una recuperación de clase fija.', fuente: '/ayuda/bonos/recuperaciones' }
        : { id: 'cuota-limites', titulo: 'Una cuota con límite semanal y mensual', preparar: 'Configurá una cuota ficticia con límites semanal y mensual. No asignes clase fija.', comprobar: 'Intentá reservar por encima de cada límite. En Centra deben cumplirse ambos; una recuperación no permite superar el máximo mensual. Revisá qué mes cuenta cada clase.', fuente: '/ayuda/bonos/limite-mensual-de-clases' },
    { id: 'espera', titulo: 'Una oferta de lista de espera', preparar: 'Agregá dos clientes ficticios a la espera y liberá un lugar. Configurá un plazo para aceptarla.', comprobar: 'Observá quién recibe la oferta, cuándo vence y cuándo se descuenta el pack. En Centra se descuenta al confirmar, no al recibir la oferta. Pedí ver qué pasa si nadie acepta.', fuente: '/funcionalidades/lista-de-espera' },
    { id: 'cobro', titulo: 'Pago aprobado, fallido y manual', preparar: 'Pedí una demostración con pagos simulados, separada de cobros reales.', comprobar: 'Localizá el recibo, el estado del pago y el siguiente paso ante un fallo. Revisá requisitos de la pasarela de pago y comisiones. Comprobá cómo se distingue un pago manual de uno procesado online.', fuente: '/funcionalidades/cobros-recurrentes' },
    { id: 'app', titulo: 'La experiencia de tu cliente', preparar: 'Abrí la reserva y el plan de un cliente ficticio desde un celular.', comprobar: 'Probá la reserva, cancelación y consulta del pack. Verificá qué personalización incluye el plan y si la app se instala desde el navegador o desde una tienda.', fuente: '/funcionalidades/app-para-alumnas' },
  ];
}

/** Solo orientación con el dato declarado; no consulta ni decide el estado real de una cuenta. */
export function compararUmbralGratis(valor: string): { reservas: number; supera: boolean; diferencia: number } | null {
  if (!/^\d+$/.test(valor.trim())) return null;
  const reservas = Number(valor);
  if (!Number.isSafeInteger(reservas)) return null;
  return { reservas, supera: reservas > GRATIS_RESERVAS_MES, diferencia: Math.abs(reservas - GRATIS_RESERVAS_MES) };
}

export function guionPruebaMarkdown(p: PerfilPrueba, resultados: Record<string, ResultadoPrueba>, origen = ''): string {
  const casos = casosPruebaSoftware(p);
  return ['# Guión para probar software de gestión', '', `Disciplina: ${p.disciplina}. Modelo: ${p.modelo === 'bono' ? 'pack' : p.modelo}. Clase fija: ${p.modelo === 'cuota' && p.claseFija ? 'sí' : 'no'}.`, '', 'Preparado por Centra. Usá los mismos casos en cada programa. Los resultados los anota quien hace la prueba; no son una evaluación independiente ni resultados de clientes.', '', ...casos.flatMap(c => [`## ${c.titulo}`, `Preparar: ${c.preparar}`, `Comprobar: ${c.comprobar}`, `Resultado: ${resultados[c.id] ?? 'Sin probar'}`, `Reglas de Centra: ${origen.replace(/\/$/, '')}${c.fuente}`, ''])].join('\n');
}
