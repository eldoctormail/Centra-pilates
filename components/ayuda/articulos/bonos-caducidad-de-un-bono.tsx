import Link from 'next/link';
import { AyudaResultado } from '@/components/ayuda/AyudaPasos';

export default function Contenido() {
  return (
    <>
      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '4px 0 12px' }}>Caducidad</h2>
      <p>
        Un pack de sesiones caduca a los días que marcaste en su Caducidad al crearlo en Paquetes, contados desde
        que lo compra, se hayan gastado o no todas sus sesiones. Si lo dejaste vacío, no caduca. Una vez caducado, sus sesiones restantes ya no cuentan para reservar.
      </p>

      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '28px 0 12px' }}>Pausar la membresía</h2>
      <p>
        Si un cliente deja de venir una temporada sin darse de baja, en su ficha tocás «Pausar». Elegís desde qué día,
        cuándo vuelve (o lo dejás sin fecha) y si le cobrás una cuota mensual de mantenimiento por conservar su plaza.
        Mientras dura no puede reservar, se cancelan sin penalización las reservas que caen dentro y sus cuotas y packs
        se congelan: al terminar, su fecha de fin se alarga los días que estuvo en pausa (con el máximo que hayas puesto
        en Configuración).
      </p>
      <p>
        Con fecha de vuelta termina sola; sin ella, tocás «Terminar pausa». La cuota de mantenimiento queda como un
        cobro pendiente cada mes, o se cobra sola si tiene tarjeta o cuenta guardada y marcas esa opción. Terminar antes
        no devuelve lo ya cobrado.
      </p>

      <AyudaResultado>
        Pausar no es lo mismo que cancelar: sigue de alta, con su historial y su plan, y no hace falta volver a venderle
        nada. Si un cliente dice que su pack no aparece,{' '}
        <Link href="/ayuda/problemas/un-bono-no-aparece" style={{ color: 'inherit', textDecoration: 'underline' }}>mira acá primero</Link>.
      </AyudaResultado>
    </>
  );
}
