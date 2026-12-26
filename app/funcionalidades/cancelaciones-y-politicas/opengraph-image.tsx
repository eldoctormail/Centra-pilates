import { OG_IMAGE_CONTENT_TYPE, OG_IMAGE_SIZE, generarOgImage } from '@/lib/og-image';

export const alt = 'Política de cancelación y no-shows para tu estudio | Centra';
export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

export default async function Image() {
  return generarOgImage('El lugar vacío de las 19:00.', 'Ventana de cancelación, devolución de pack y penalización opcional.', '/funcionalidades/cancelaciones-y-politicas');
}
