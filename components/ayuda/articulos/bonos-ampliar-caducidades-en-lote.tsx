import Link from 'next/link';
import { AyudaPaso, AyudaResultado, AyudaAntesDeEmpezar } from '@/components/ayuda/AyudaPasos';

const enlace = { color: 'inherit', textDecoration: 'underline' } as const;
const h2 = { fontSize: 18, fontWeight: 700, margin: '28px 0 12px' } as const;

export default function Contenido() {
  return (
    <>
      <AyudaAntesDeEmpezar>
        Cerrás una semana por vacaciones, cae un puente o tenés que parar por obras. Nadie debería perder días
        de bono por eso, y no vas a entrar en cincuenta fichas de una en una.
      </AyudaAntesDeEmpezar>

      <AyudaPaso numero={1} titulo="Seleccioná a quién afecta">
        En <strong>Clientes</strong>, marca las casillas de los clientes a las que querés ampliar. Si es a todas,
        la casilla de la cabecera las selecciona de golpe — y respeta el filtro que tengas puesto, así que podés
        ampliar solo a las activas, o solo a las de una etiqueta.
      </AyudaPaso>

      <AyudaPaso numero={2} titulo="Tocá «Ampliar caducidad» y di cuántos días">
        Aparece arriba, en la barra oscura que sale al seleccionar. Poné los días que estuviste cerrado (o los que
        quieras regalar) y confirma.
      </AyudaPaso>

      <AyudaPaso numero={3} titulo="Comprobá lo que se movió">
        Al terminar te dice exactamente cuántos bonos y cuántas recuperaciones ha ampliado. Si sale «No había
        ningún bono ni recuperación en vigor que ampliar», es que esos clientes no tenían nada vivo — no es un error.
      </AyudaPaso>

      <h2 style={h2}>Qué se amplía y qué no</h2>
      <ul style={{ paddingLeft: 20, lineHeight: 1.7 }}>
        <li><strong>Sí:</strong> los bonos de sesiones y clases sueltas en vigor, y las recuperaciones sin usar.</li>
        <li><strong>No: las cuotas.</strong> En una mensualidad, esa fecha es la del próximo cobro — moverla no le regala días, le cambia cuándo se le cobra. Si querés compensar a quien tiene mensual, es otra conversación (un mes gratis, un descuento), no esto.</li>
      </ul>

      <h2 style={h2}>Si vas a cerrar el centro, no hace falta que lo hagas a mano</h2>
      <p>
        Cuando el motivo son vacaciones, un puente o unas obras, lo que querés es un{' '}
        <Link href="/ayuda/configuracion/cierres-del-centro" style={enlace}>cierre del centro</Link>: además de
        cancelar las clases de esas fechas y avisar a quien tenía reserva, <strong>alarga solo</strong> los bonos y
        las recuperaciones de todas tus clientes esos mismos días, sin que selecciones a nadie. Esta pantalla es para
        lo otro: regalar días a quien vos elijas, sin cerrar.
      </p>

      <h2 style={h2}>Amplía antes de cerrar, no después</h2>
      <p>
        Lo que ya ha caducado <strong>no vuelve</strong>. Si cerrás del 1 al 7 y a alguien le caducaba el bono el
        día 3, ampliar el día 8 no lo resucita. Hacelo antes de irte y no tendrás que ir persona por persona
        después.
      </p>

      <AyudaResultado>
        Es la operación pensada para vacaciones y feriados. Para el caso de una sola cliente que se va de viaje,
        tenés algo mejor: <Link href="/ayuda/bonos/caducidad-de-un-bono" style={enlace}>pausar su plan</Link>,
        que empuja su fecha exactamente los días que estuvo parada.
      </AyudaResultado>
    </>
  );
}
