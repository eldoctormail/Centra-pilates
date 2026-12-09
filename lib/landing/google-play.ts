// La app «Centra» en Google Play (la app de Android de android/, una sola para todas las alumnas: dentro ven su estudio).
// No es la app con el nombre de cada estudio, y no hay versión de App Store: no anunciar ninguna de las dos cosas.
// El id es el `applicationId` de android/app/build.gradle. Si la ficha queda en otra dirección, se pisa con
// NEXT_PUBLIC_GOOGLE_PLAY_URL (se lee al construir, como todo NEXT_PUBLIC_*).
export const GOOGLE_PLAY_ID = 'ar.centra.app';
export const GOOGLE_PLAY_URL =
  process.env.NEXT_PUBLIC_GOOGLE_PLAY_URL || `https://play.google.com/store/apps/details?id=${GOOGLE_PLAY_ID}&hl=es_AR`;
