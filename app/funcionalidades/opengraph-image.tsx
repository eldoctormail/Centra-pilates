import { OG_IMAGE_CONTENT_TYPE, OG_IMAGE_SIZE, generarOgImage } from '@/lib/og-image';

export const alt = 'Funcionalidades de Centra — gestión para centros de Pilates, yoga y barre';
export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

export default async function Image() {
  return generarOgImage('Todo lo que hace Centra, sin adjetivos.', 'Reservas, lugares fijos, membresías, cobros, facturación, equipo e informes para centros de Pilates, yoga y barre.');
}
