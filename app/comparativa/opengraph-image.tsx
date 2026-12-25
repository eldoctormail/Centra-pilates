import { OG_IMAGE_CONTENT_TYPE, OG_IMAGE_SIZE, generarOgImage } from '@/lib/og-image';

export const alt = 'Comparativa de Centra con 13 programas para estudios de Pilates, yoga y barre';
export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

export default async function Image() {
  return generarOgImage('Centra frente a 13 programas.', 'Precio publicado, permanencia, app con tu marca y funciones, con la fuente y la fecha de cada dato.');
}
