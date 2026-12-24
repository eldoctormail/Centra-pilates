import Link from 'next/link';
import { FeatureShell } from '@/components/funcionalidades/FeatureShell';
import { CasoDeUso, CierreCta, Entradilla, FeatureFaq, Seccion } from '@/components/funcionalidades/bloques';
import { PanelCobros } from '@/components/web/home/piezas';

// La página de cobros con el formato de Argentina (es-AR): Mercado Pago (con el
// débito automático de la cuota, lib/mercadopago/debito-cuota*.ts) y el
// mostrador, sin tarjeta guardada en Centra ni remesas SEPA, que aquí no
// existen. Frase del débito aprobada por Javier el 5-dic-2026. La versión de España sigue en page.tsx sin tocar. Cada frase sale de
// lo que hace el producto: lib/mercadopago (Checkout Pro, conciliador cada 30 min
// en deploy/crontab, reembolso-servidor.ts) y lib/cobros/metodo-movil.ts.

const FAQ = [
  {
    q: '¿Centra se lleva una comisión de lo que cobro?',
    a: 'No. El dinero va de tu cliente a tu cuenta de Mercado Pago directamente; Centra no se interpone ni agrega comisión propia. Lo único que pagás aparte es la comisión de Mercado Pago, que es suya y la ves en su panel.',
  },
  {
    q: '¿Necesito una cuenta de Mercado Pago?',
    a: 'Para cobrar online, sí: el propietario la conecta desde Apps e integraciones con el Access Token de su cuenta. Sin ella podés seguir anotando cobros a mano (efectivo, posnet, transferencia), y el registro funciona igual.',
  },
  {
    q: '¿Puedo devolver un pago desde el panel?',
    a: 'Sí. La devolución se le pide a Mercado Pago desde el panel y el recibo cambia de estado cuando Mercado Pago la confirma, no cuando se toca el botón. Si la hacés desde el panel de Mercado Pago, Centra también se entera.',
  },
  {
    q: '¿Y si un pago se aprueba pero no aparece?',
    a: 'Centra se entera de cada pago por el aviso de Mercado Pago y, por si alguno no llega, repasa los pagos de los últimos tres días cada 30 minutos. El pack o la cuota aparecen solos, sin que el cliente vuelva a pagar.',
  },
  {
    q: '¿Y si alguien paga en efectivo o por transferencia?',
    a: 'Se registra como cobro de mostrador (efectivo, posnet, transferencia o QR de Mercado Pago), para que el histórico refleje todo lo que entra y no solo lo que pasa por la app.',
  },
];

export function CobrosArgentina({ path }: { path: string }) {
  return (
    <FeatureShell
      path={path}
      busqueda="Cobros con Mercado Pago para estudios de Pilates"
      h1={<>Cobrá sin perseguir a nadie.</>}
      intro={<>Tus clientes compran el pack o pagan la cuota desde su app, con Mercado Pago. Lo que se paga en el mostrador se apunta en el momento, y lo que falta cobrar queda a la vista.</>}
      chips={['Mercado Pago desde la app', 'Efectivo, posnet y transferencia', 'Devoluciones desde el panel']}
      pieza={{ descripcion: 'Ejemplo del resumen de cobros de Centra: quién ha pagado y las próximas cuotas.', contenido: <PanelCobros completo /> }}
    >
      <Seccion id="problema" titulo="El dinero no se pierde de golpe, se pierde a goteo">
        <Entradilla>
          Casi ningún estudio tiene un problema de morosidad. Tiene un problema de fricción: dos cuotas que nadie reclamó y
          un pack que se pagó en efectivo y no se anotó.
        </Entradilla>
        <p>
          No se arregla con disciplina: se arregla haciendo que pagar sea un toque en el teléfono del cliente y que lo que
          falta esté en una lista, no en tu memoria.
        </p>
      </Seccion>

      <Seccion id="mercadopago" titulo="Mercado Pago, desde la app del cliente">
        <p>
          Conectás tu cuenta de Mercado Pago y el cliente paga desde su app o desde la página de reservas de tu web, con lo
          que tenga en Mercado Pago. El dinero va a tu cuenta. Cuando el pago se aprueba, el pack o la cuota quedan activos
          y, si estaba reservando, el lugar se confirma.
        </p>
        <p>
          Cuando toca renovar una cuota, al cliente le llega el aviso para pagarla desde la app. Lo que sigue sin pagar
          aparece en Cobros, cliente por cliente.
        </p>
        <p>
          La cuota puede cobrarse sola con el débito automático de Mercado Pago: el cliente lo autoriza una vez y Centra no
          guarda ninguna tarjeta.
        </p>
      </Seccion>

      <Seccion id="mostrador" titulo="Lo que se paga en el mostrador">
        <p>
          Efectivo, posnet, transferencia o un QR de Mercado Pago: se apunta en el momento, desde la caja o desde la ficha
          del cliente, y queda en el mismo histórico que lo que se pagó online. Desde cada cobro podés emitir la{' '}
          <Link href="/funcionalidades/facturacion">factura electrónica de ARCA</Link>.
        </p>
      </Seccion>

      <Seccion id="casos" titulo="Tres situaciones de todos los meses">
        <div style={{ margin: '24px 0 0' }}>
          <CasoDeUso hora="Día 1" titulo="Tocá renovar">
            A cada cliente le llega el aviso y paga desde su app. Nadie manda un recordatorio a mano.
          </CasoDeUso>
          <CasoDeUso hora="Día 2" titulo="Una paga en efectivo">
            Recepción lo apunta en la caja y la cuota queda pagada, igual que si hubiera pagado online.
          </CasoDeUso>
          <CasoDeUso hora="Día 5" titulo="Repasas lo que falta">
            En Cobros ves quién no pagó todavía y le escribís. Es una conversación, no una lista en un cuaderno.
          </CasoDeUso>
        </div>
      </Seccion>

      <Seccion id="faq" titulo="Preguntas frecuentes">
        <FeatureFaq items={FAQ} />
        <p style={{ marginTop: 26 }}>
          Qué vendés exactamente —packs, cuotas, lugares fijos— se configura en{' '}
          <Link href="/funcionalidades/bonos-y-membresias">packs y membresías</Link>.
        </p>
      </Seccion>

      <CierreCta
        path={path}
        titulo="Que cobrar deje de ser una tarea"
        body="Conectá tu cuenta de Mercado Pago, definí tus planes y deja que tus clientes paguen desde su app."
      />
    </FeatureShell>
  );
}
