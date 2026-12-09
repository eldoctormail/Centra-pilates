import Link from 'next/link';
import { AyudaResultado } from '@/components/ayuda/AyudaPasos';
import { GOOGLE_PLAY_URL } from '@/lib/landing/google-play';

// Verificado contra: app/app (entrada con email y código, «te reconocemos» por el correo de la ficha) y android/
// (la carcasa de Android con avisos por FCM). La app de Google Play se llama Centra: no hay una con el nombre de
// cada estudio, y no hay app en App Store.

const titulo = { fontSize: 18, fontWeight: 700, margin: '28px 0 12px' } as const;
const lista = { margin: '0 0 20px', paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15, lineHeight: 1.6 } as const;
const enlace = { color: 'inherit', textDecoration: 'underline' } as const;

export default function Contenido() {
  return (
    <>
      <p>
        Tus clientes con Android pueden usar la app <strong>Centra</strong>, gratis en{' '}
        <a href={GOOGLE_PLAY_URL} target="_blank" rel="noopener noreferrer" style={enlace}>Google Play</a>. Dentro ven tu
        estudio, con tu logo y tus colores.
      </p>

      <h2 style={titulo}>Cómo entra un cliente</h2>
      <ol style={lista}>
        <li>Buscá «Centra» en Google Play y la instala.</li>
        <li>Después entra con su correo, el mismo que tiene en su ficha de tu estudio: así se le reconoce y llega a lo suyo.</li>
        <li>Por último, completa el código que le llega a ese correo.</li>
      </ol>
      <p>
        Si usa otro correo distinto del de su ficha, no se le reconoce. En ese caso, que entre con el correo que te dio a
        vos.
      </p>

      <h2 style={titulo}>Qué gana frente al navegador</h2>
      <ul style={lista}>
        <li>La encuentra en la tienda como cualquier otra app, sin tener que guardar ningún enlace.</li>
        <li>Se abre directo en tu estudio.</li>
        <li>Los avisos le llegan al celular como notificación.</li>
      </ul>

      <h2 style={titulo}>¿Y en iPhone?</h2>
      <p>
        No hay app en App Store. Usan{' '}
        <Link href="/ayuda/portal/que-es-el-portal" style={enlace}>el enlace de tu app</Link> desde el navegador y pueden
        agregarla a la pantalla de inicio, con el nombre y el icono de tu estudio.
      </p>

      <AyudaResultado>
        Con decir «bajate Centra de Google Play y entrá con tu correo» alcanza para quien tiene Android; para el resto,
        compartí tu enlace.
      </AyudaResultado>
    </>
  );
}
