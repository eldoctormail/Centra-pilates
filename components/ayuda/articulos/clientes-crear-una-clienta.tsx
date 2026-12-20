import Link from 'next/link';
import { AyudaAntesDeEmpezar, AyudaResultado } from '@/components/ayuda/AyudaPasos';

export default function Contenido() {
  return (
    <>
      <AyudaAntesDeEmpezar>
        La mayoría de tus clientes no las das de alta vos: se apuntan solas al reservar por primera vez desde{' '}
        <Link href="/ayuda/portal/que-es-el-portal" style={{ color: 'inherit', textDecoration: 'underline' }}>la app de tus clientes</Link>.
      </AyudaAntesDeEmpezar>

      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '24px 0 12px' }}>Alta automática desde la app</h2>
      <p>
        Cuando alguien entra en la app de tus clientes con un email que no reconocemos, escribí el código que le llega y
        acepta las condiciones de tu estudio, Centra crea su ficha de cliente solo — no hace falta que vos hagas nada
        antes. Si reserva desde tu web con el widget o con la página de reservas, su ficha se crea en esa primera
        reserva.
      </p>

      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '28px 0 12px' }}>Alta manual desde el panel</h2>
      <p>
        Si preferís crearla vos (por ejemplo, alguien que te escribe por WhatsApp antes de reservar), podés darla de
        alta directamente en Clientes, con el botón «Nuevo cliente» y «Crear cliente» al terminar. Pedí el nombre
        (y los apellidos, salvo que tu estudio pida solo lo mínimo en el alta) y que acepte la política y las condiciones de tu estudio (el email es opcional, aunque
        sin él no podrá entrar a su app). Si podés cobrar, le asignás un plan o pack en el mismo momento o más tarde.
      </p>

      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '28px 0 12px' }}>Si venís de otro software</h2>
      <p>
        Para dar de alta a todas tus clientes de golpe al migrar, usa la{' '}
        <Link href="/ayuda/clientes/importar-clientes" style={{ color: 'inherit', textDecoration: 'underline' }}>importación por archivo</Link> en vez de crearlas una a una.
      </p>

      <AyudaResultado>
        En cuanto existe, su ficha ya está lista para reservas, packs, notas y su acceso al portal — ver{' '}
        <Link href="/ayuda/clientes/ficha-de-clienta" style={{ color: 'inherit', textDecoration: 'underline' }}>la ficha de cliente</Link>.
      </AyudaResultado>
    </>
  );
}
