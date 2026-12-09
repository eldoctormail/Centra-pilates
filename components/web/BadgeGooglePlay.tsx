import { GOOGLE_PLAY_URL } from '@/lib/landing/google-play';

/**
 * El botón para bajar la app Centra de Google Play, con la estética de Centra (tinta oliva, placa crema y los
 * colores de la figura en el triángulo). Es un dibujo propio: si algún día se quiere el distintivo oficial de
 * Google, va como imagen sin retocar, igual que se hacía con el de Apple.
 */
export function BadgeGooglePlay({ alto = 48 }: { alto?: number }) {
  const ancho = Math.round(alto * 3.2);
  return (
    <a
      href={GOOGLE_PLAY_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Descargar Centra en Google Play"
      style={{ display: 'inline-block', lineHeight: 0 }}
    >
      <svg width={ancho} height={alto} viewBox="0 0 160 50" role="img" aria-hidden focusable="false">
        <rect x="0.5" y="0.5" width="159" height="49" rx="12" fill="#3B3020" stroke="#58481C" />
        <g transform="translate(14 11)">
          <path d="M2 1.5 L16 14 L2 26.5 Z" fill="#80B29E" />
          <path d="M2 1.5 L21 12 L16 14 Z" fill="#E67C36" />
          <path d="M2 26.5 L16 14 L21 16 Z" fill="#883426" />
          <path d="M16 14 L21 12 L25.5 14 L21 16 Z" fill="#88863E" />
        </g>
        <text x="48" y="21" fill="#FBF6EE" fontFamily="Inter, system-ui, sans-serif" fontSize="9.5" letterSpacing=".04em">DISPONIBLE EN</text>
        <text x="47.5" y="38" fill="#FBF6EE" fontFamily="Inter, system-ui, sans-serif" fontSize="17" fontWeight="600">Google Play</text>
      </svg>
    </a>
  );
}
