import Link from 'next/link';
import { AyudaPaso, AyudaAntesDeEmpezar, AyudaResultado } from '@/components/ayuda/AyudaPasos';

// Solo con el formato de Argentina (lib/ayuda/registro.ts, `soloArgentina`).
// Verificado contra components/configuracion/cuenta-mercadopago.tsx y
// app/api/mercadopago/configuracion: solo la propietaria conecta la cuenta, y
// el token se comprueba con Mercado Pago antes de guardarlo.
export default function Contenido() {
  return (
    <>
      <AyudaAntesDeEmpezar>
        Sin Mercado Pago conectado podés seguir marcando cobros como pagados a mano (efectivo, posnet,
        transferencia), pero tus clientes no pueden pagar desde su app ni desde tu web. La conecta la propietaria.
      </AyudaAntesDeEmpezar>

      <AyudaPaso numero={1} titulo="Sacá los datos de tu cuenta de Mercado Pago">
        <p>
          Entrá en mercadopago.com.ar/developers con la cuenta donde querés recibir el dinero y abrí «Tus
          integraciones». Si no tenés una aplicación, crea una de tipo «Pagos online · Checkout Pro». En
          «Credenciales de producción», copia el Access Token (empieza con APP_USR-).
        </p>
      </AyudaPaso>

      <AyudaPaso numero={2} titulo="Carga el webhook">
        <p>
          En Apps e integraciones › Mercado Pago está la dirección del webhook, con un botón para copiarla. En tu
          aplicación de Mercado Pago, en «Webhooks», pegala con el evento «Pagos» (y «Planes y suscripciones», si vas a ofrecer el débito automático de la
          cuota), guardá y copiá la clave secreta.
        </p>
      </AyudaPaso>

      <AyudaPaso numero={3} titulo="Guardá y comprobá">
        <p style={{ margin: 0 }}>
          Pegá el Access Token y la clave secreta y tocá «Guardar y comprobar». Centra pregunta a Mercado Pago si
          el token vale antes de guardarlo, y lo guarda cifrado.
        </p>
      </AyudaPaso>

      <AyudaResultado>
        En cuanto está conectada, tus clientes pagan bonos, cuotas, recibos, clases y tarjetas regalo con Mercado
        Pago, y el dinero entra en tu cuenta. Las devoluciones se piden desde la ficha del cliente: ver{' '}
        <Link href="/ayuda/pagos/reembolsos" style={{ color: 'inherit', textDecoration: 'underline' }}>reembolsos</Link>.
        {' '}Si encendés «Débito automático de la cuota» en la misma pantalla, cada cliente con cuota puede activarlo desde
        Mi plan, en su app: lo autoriza una vez en Mercado Pago y la renovación se le cobra sola.
      </AyudaResultado>
    </>
  );
}
