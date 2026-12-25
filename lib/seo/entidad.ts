import { FUNCIONES_DE_ESPANA as ES } from '../locale.ts';

// Cómo se define Centra en las descripciones generales (resumen, schemas, portada, /sobre-tentare). El original es «plataforma española»;
// en Argentina se nombra el país donde se ofrece. Una sola fuente para que todas digan lo mismo (lo comprueba resumen-producto.test.ts).
export const PLATAFORMA = ES ? 'plataforma española de gestión integral' : 'plataforma de gestión integral';
export const EN_PAIS = ES ? '' : ' en Argentina';
