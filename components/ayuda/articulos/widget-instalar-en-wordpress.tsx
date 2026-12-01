import Link from 'next/link';
import { AyudaPaso, AyudaResultado } from '@/components/ayuda/AyudaPasos';

export default function Contenido() {
  return (
    <>
      <AyudaPaso numero={1} titulo="Generá tu código en Configuración > Mi app y mi web > Widgets para tu web">
        <p style={{ margin: 0 }}>
          Cuando te pregunte con qué está hecha tu web, elegí «WordPress»: los pasos que te da al final ya son los de
          WordPress. Elegí qué querés poner, ajustalo y tocá «Copiar código» — ver{' '}
          <Link href="/ayuda/widget/instalar-con-html" style={{ color: 'inherit', textDecoration: 'underline' }}>instalar el widget con HTML</Link> para el detalle de esta pantalla.
        </p>
      </AyudaPaso>

      <AyudaPaso numero={2} titulo="Agregá un bloque HTML personalizado">
        <p>En el editor de bloques de WordPress, agrega un bloque «HTML personalizado» en la página donde quieras el widget — no hace falta instalar ningún plugin nuevo.</p>
      </AyudaPaso>

      <AyudaPaso numero={3} titulo="Pegá el código y publicá">
        <p style={{ margin: 0 }}>
          Pegá el código copiado, publicá, y si usás un plugin de caché (WP Rocket, W3 Total Cache…) vaciala después
          — si no, puede seguir sirviendo la versión antigua de la página sin el widget.
        </p>
      </AyudaPaso>

      <AyudaResultado>
        No hace falta ningún plugin de terceros para reservas: el widget de Centra funciona con el bloque de HTML
        que ya trae WordPress de serie.
      </AyudaResultado>
    </>
  );
}
