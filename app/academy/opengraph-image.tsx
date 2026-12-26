import { OG_IMAGE_CONTENT_TYPE, OG_IMAGE_SIZE, generarOgImage } from '@/lib/og-image';

export const alt = 'Centra Academy';
export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

export default async function Image() {
  return generarOgImage('Aprendé Centra paso a paso.', 'Rutas, guías y vídeos para poner en marcha tu estudio de Pilates, yoga o barre.');
}
