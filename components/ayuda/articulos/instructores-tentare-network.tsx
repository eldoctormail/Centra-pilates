import Link from 'next/link';

import { AyudaAntesDeEmpezar, AyudaResultado } from '@/components/ayuda/AyudaPasos';

export default function Contenido() {
  return (
    <>
      <AyudaAntesDeEmpezar>
        Las <Link href="/ayuda/instructores/sustituciones" style={{ color: 'inherit', textDecoration: 'underline' }}>sustituciones</Link> buscan <strong>dentro</strong>: entre
        las instructoras que ya trabajan con vos, y cuando no queda nadie te proponen profesionales de Network.
        Centra Network busca <strong>fuera</strong>, entre profesionales de Pilates y Yoga que están disponibles
        para dar clase en un estudio.
      </AyudaAntesDeEmpezar>

      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '24px 0 12px' }}>Buscar instructoras</h2>
      <p>
        El listado, con su experiencia, sus formaciones, su zona y cuándo puede dar clase cada una. Podés
        comparar varias a la vez en vez de ir abriendo pestañas.
      </p>

      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '28px 0 12px' }}>Vacantes</h2>
      <p>
        Al revés: publicás lo que necesitás —especialidad, horario, tipo de colaboración y remuneración— y que te
        encuentren a vos. Sirve
        cuando no es una sustitución de un día sino un lugar que querés cubrir.
      </p>

      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '28px 0 12px' }}>Favoritas y mensajes</h2>
      <p style={{ margin: 0 }}>
        Guardás a quien te encaja aunque hoy no la necesites —la lista de a quién llamar el día que te haga
        falta— y hablás con ella desde acá, sin dar tu teléfono personal.
      </p>

      <AyudaResultado>
        Contactar no es contratar. Cuando se pongan de acuerdo, lo formalizan en el chat y queda dada de alta
        en tu{' '}
        <Link href="/ayuda/instructores/dar-de-alta-una-instructora" style={{ color: 'inherit', textDecoration: 'underline' }}>Equipo</Link>, donde ajustas su
        disponibilidad, su tarifa y sus permisos.
      </AyudaResultado>
    </>
  );
}
