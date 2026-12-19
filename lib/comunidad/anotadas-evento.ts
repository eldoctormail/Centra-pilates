// Quién se anotó a un evento del tablón, para el panel (Mensajería → Comunidad).
//
// Antes el panel no lo mostraba en ningún lado: la alumna se anotaba desde su
// app (`/api/public/comunidad/posts/[id]/asistentes`) y el estudio no veía ni el
// número ni los nombres. Se lee con la sesión del panel: la política
// `admin_post_evento_asistentes_select` (20260826095321) ya deja leer al equipo
// del estudio del post, y `socios` ya es legible para el panel.

export interface AnotadaEvento {
  socioId: string;
  nombre: string;
  creadoEn: string;
}

/** Fila cruda de PostgREST: `socio_id, creado_en, socios(nombre, apellidos)`. */
export interface FilaAnotada {
  socio_id: string;
  creado_en: string;
  socios: { nombre: string | null; apellidos: string | null } | { nombre: string | null; apellidos: string | null }[] | null;
}

export function mapearAnotadas(filas: readonly FilaAnotada[] | null | undefined): AnotadaEvento[] {
  return (filas ?? [])
    .map(f => {
      const s = Array.isArray(f.socios) ? f.socios[0] : f.socios;
      const nombre = `${s?.nombre ?? ''} ${s?.apellidos ?? ''}`.trim() || 'Cliente';
      return { socioId: f.socio_id, nombre, creadoEn: f.creado_en };
    })
    // La primera que se anotó, arriba: es el orden en que entraron al cupo.
    .sort((a, b) => a.creadoEn.localeCompare(b.creadoEn));
}

/** «3 anotadas», «3 de 10 lugares», «Nadie anotada todavía». */
export function resumenAnotadas(total: number, aforo: number | null | undefined): string {
  if (total < 1) return 'Nadie anotada todavía';
  if (aforo) return `${total} de ${aforo} ${aforo === 1 ? 'lugar' : 'lugares'}`;
  return `${total} ${total === 1 ? 'anotada' : 'anotadas'}`;
}
