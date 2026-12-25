import { OG_IMAGE_CONTENT_TYPE, OG_IMAGE_SIZE, generarOgImage } from '@/lib/og-image';
import { EN_PAIS, PLATAFORMA } from '@/lib/seo/entidad';

export const alt = 'Sobre Centra — plataforma de gestión para centros de Pilates (Reformer, Mat o suelo), yoga y barre';
export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

export default async function Image() {
  return generarOgImage('Sobre Centra.', `${PLATAFORMA[0].toUpperCase()}${PLATAFORMA.slice(1)} para centros de Pilates, yoga y barre${EN_PAIS}.`);
}
