// ─────────────────────────────────────────────────────────────────────────────
// Ejercicios para casa: lo único de una nota de sesión que ve la ALUMNA.
//
// La nota (`notas_progreso`) es dato de salud y la escriben la instructora (app
// del estudio) o la dirección (panel). De todo lo que lleva, a la alumna solo le
// llega `ejercicios_casa`: el progreso, las alertas y el plan de la próxima
// sesión son el criterio de quien la entrena, no un mensaje para ella. Por eso
// esto es una lista blanca de UN campo y no «la nota sin las alertas».
//
// Se enseña con el mismo criterio que el resto de su salud: solo con
// consentimiento de datos de salud vigente (lo comprueba el servidor).
//
// Puro y sin dependencias: se prueba con `node --test`.
// ─────────────────────────────────────────────────────────────────────────────

/** Cuántas notas con ejercicios se enseñan, como mucho (la más reciente primero). */
export const MAX_EJERCICIOS_CASA = 20;

export interface FilaNotaConEjercicios {
  id: string;
  creada_en: string | null;
  ejercicios_casa: string | null;
  instructor_id: string | null;
}

export interface EjercicioParaCasa {
  id: string;
  /** Instante en que se escribió (ISO). */
  creadaEn: string;
  texto: string;
  /** Nombre de quien los dejó; `null` si no se sabe (la dirección desde el panel, o una instructora dada de baja). */
  deQuien: string | null;
}

/** Las notas con ejercicios para casa, de la más reciente a la más antigua, sin nada más de la nota. */
export function ejerciciosParaLaAlumna(
  filas: readonly FilaNotaConEjercicios[],
  nombresInstructoras: ReadonlyMap<string, string>,
): EjercicioParaCasa[] {
  return filas
    .filter((f) => typeof f.ejercicios_casa === 'string' && f.ejercicios_casa.trim() !== '' && !!f.creada_en)
    .sort((a, b) => Date.parse(b.creada_en as string) - Date.parse(a.creada_en as string))
    .slice(0, MAX_EJERCICIOS_CASA)
    .map((f) => ({
      id: f.id,
      creadaEn: f.creada_en as string,
      texto: (f.ejercicios_casa as string).trim(),
      deQuien: (f.instructor_id && nombresInstructoras.get(f.instructor_id)) || null,
    }));
}
