import { OG_IMAGE_CONTENT_TYPE, OG_IMAGE_SIZE, generarOgImage } from '@/lib/og-image';
import { FUNCIONES_DE_ESPANA as ES } from '@/lib/locale';

export const alt = 'Sobre Centra — software para estudios de Pilates (Reformer, Mat o suelo), yoga, barre y wellness';
export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

export default async function Image() {
  return generarOgImage('Sobre Centra.', `Software de gestión para estudios de Pilates, yoga, barre y wellness, ${ES ? 'hecho en España' : 'para Argentina'}.`);
}
