import Link from 'next/link';
import { AyudaResultado } from '@/components/ayuda/AyudaPasos';

// Verificado contra: components/clientas/ficha/pausa-membresia.tsx (opciones y textos del diálogo) y la sección
// «Pausa de membresía» de las reglas del proyecto (el bloqueo sale de las fechas; lo cobrado no se devuelve solo).

const titulo = { fontSize: 18, fontWeight: 700, margin: '28px 0 12px' } as const;
const lista = { margin: '0 0 20px', paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15, lineHeight: 1.6 } as const;

export default function Contenido() {
  return (
    <>
      <p>
        Para quien deja de venir una temporada sin darse de baja: una lesión, un embarazo, un verano fuera. En su ficha
        tocás <strong>«Pausar»</strong>.
      </p>

      <h2 style={titulo}>Qué elegís</h2>
      <ul style={lista}>
        <li>Desde qué día empieza.</li>
        <li>Cuándo vuelve, o sin fecha de vuelta.</li>
        <li><strong>«Sin cobrar»</strong> o <strong>«Cuota mensual»</strong>, para cobrar un mantenimiento mientras dura.</li>
      </ul>

      <h2 style={titulo}>Qué pasa mientras dura</h2>
      <ul style={lista}>
        <li>No puede reservar clases en esas fechas.</li>
        <li>Las reservas que caen dentro se cancelan sin penalización y se devuelve la sesión del pack.</li>
        <li>Sus cuotas y packs se congelan: al terminar, la fecha de fin se alarga (con el máximo que hayas puesto en Configuración).</li>
      </ul>

      <h2 style={titulo}>La cuota de mantenimiento</h2>
      <p>
        El primer cobro se crea el día que empieza la pausa y después cada mes. Queda pendiente para que lo cobres vos, o
        se cobra solo con su tarjeta o cuenta guardada si marcás esa opción: marcala solo si aceptó ese cobro.
      </p>

      <h2 style={titulo}>Cómo termina</h2>
      <p>
        Con fecha de vuelta, termina sola. Sin ella, tocás <strong>«Terminar pausa»</strong>. Terminar antes no devuelve
        lo ya cobrado.
      </p>

      <AyudaResultado>
        Pausar no es cancelar: sigue de alta, con su historial y su plan. Si lo que querés es alargar packs a mucha gente
        a la vez, mirá{' '}
        <Link href="/ayuda/bonos/ampliar-caducidades-en-lote" style={{ color: 'inherit', textDecoration: 'underline' }}>ampliar caducidades en lote</Link>.
      </AyudaResultado>
    </>
  );
}
