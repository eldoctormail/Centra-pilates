import Link from 'next/link';
import { FeatureShell } from '@/components/funcionalidades/FeatureShell';
import { CierreCta, Entradilla, FeatureFaq, Limite, Seccion, Tabla } from '@/components/funcionalidades/bloques';

// La página de la Caja con el formato de Argentina (es-AR): sin Bizum, datáfono de Stripe ni TPV bancario. La versión
// de España sigue en page.tsx. Las formas de cobro son las de METODOS_AR (components/pos/hoja-cobro.tsx) y la factura,
// la de ARCA que se emite a mano desde el recibo cobrado (app/api/arca/emitir).

const FAQ = [
  {
    q: '¿Con qué puedo cobrar en la Caja?',
    a: 'Con efectivo, QR de Mercado Pago, tarjeta (tu posnet o el Point) y transferencia.',
  },
  {
    q: '¿Por qué algunos cobros dicen «Registrado» y no «Cobrado»?',
    a: 'La tarjeta de tu posnet y la transferencia no las puede comprobar Centra: lo dijiste vos. Por eso quedan como «Registrado» y no se muestran como un cobro verificado.',
  },
  {
    q: '¿Quién puede usar la Caja?',
    a: 'El propietario y recepción. Quien no mueve dinero en el estudio no la tiene en el menú.',
  },
  {
    q: '¿Se emite factura de cada venta?',
    a: 'Cada venta queda registrada con su número y su método. La factura electrónica de ARCA la emitís vos desde el recibo cobrado.',
  },
  {
    q: '¿Puedo cobrar una clase de prueba sin que la persona tenga ficha?',
    a: 'Sí. Cobrás de pie y, desde Ventas, asignás la venta a su ficha cuando exista, ese mismo día o semanas después: se crea el pack y el recibo pasa a su ficha.',
  },
];

export function CajaArgentina({ path }: { path: string }) {
  return (
    <FeatureShell
      path={path}
      busqueda="Caja y punto de venta para estudios de Pilates y yoga"
      h1={<>Cobrá en el mostrador y cuadrá la caja al cerrar.</>}
      intro={<>Una pantalla de mostrador para vender packs, clases sueltas, cuotas y productos con efectivo, QR de Mercado Pago, tarjeta o transferencia. La venta queda en el historial del cliente y la caja se cierra con un arqueo.</>}
      chips={['Packs, cuotas, clases y productos', 'QR de Mercado Pago', 'Arqueo de caja al cerrar']}
    >
      <Seccion id="problema" titulo="La caja del estudio también tiene que cuadrar">
        <Entradilla>
          Un estudio vende el pack de diez clases, la botella de agua y la clase suelta en la misma tarde. Si cada cosa se
          anota en un lugar distinto, el efectivo de la caja no se puede explicar.
        </Entradilla>
        <p>
          La Caja está en Negocio, y es una pantalla pensada para usarse de pie, con el cliente delante. Tocá lo que vendés:
          en el catálogo están tus productos y tus membresías —cuotas, packs y clases sueltas—, los mismos que ya tenés en
          Membresías, sin cargarlos dos veces. Para lo que no está en el catálogo, «Importe libre» te deja escribir el
          concepto y el precio.
        </p>
      </Seccion>

      <Seccion id="formas" titulo="Cuatro formas de cobrar">
        <Tabla
          cabeceras={['Forma de cobro', 'Cómo funciona']}
          filas={[
            ['Efectivo', 'Lo contás vos y el recuento del cierre lo verifica.'],
            ['QR de Mercado Pago', 'El cliente lo escanea con su celular. Necesita tu cuenta de Mercado Pago conectada.'],
            ['Tarjeta', 'Tu posnet o el Point. Centra no ve ese cobro: queda como «Registrado».'],
            ['Transferencia', 'Ya te la hicieron. Queda como «Registrado».'],
          ]}
        />
      </Seccion>

      <Seccion id="cliente" titulo="Cada venta, a la ficha de su cliente">
        <p>
          Al cobrar podés asignar la venta a un cliente, y el pack se le entrega ahí mismo con sus sesiones contadas. Desde
          la Caja también podés buscar a un cliente y cobrarle el recibo que tenga pendiente: hacerlo acá y no en Cobros
          evita que el efectivo entre sin pasar por la Caja y descuadre el cierre.
        </p>
        <p>
          Más sobre la parte de cuotas y recibos en <Link href="/funcionalidades/cobros-recurrentes">cobros automáticos</Link>{' '}
          y sobre las facturas de ARCA en <Link href="/funcionalidades/facturacion">facturación</Link>.
        </p>
      </Seccion>

      <Seccion id="cierre" titulo="Abrir y cerrar la caja">
        <p>
          Solo puede haber una caja abierta a la vez por sede. Al abrirla cargás el fondo, el cambio que ya hay. Durante el
          día anotás lo que no es una venta —pagar un envío, sacar plata para el banco—, y un movimiento no se borra: si te
          equivocás, anotás el contrario.
        </p>
        <p>
          Al cerrar, Centra te dice lo que debería haber y vos cargás lo que contaste. El arqueo queda guardado con tres
          cifras: esperado, contado y diferencia. Lo esperado suma solo el efectivo: fondo inicial, ventas en efectivo y tus
          entradas y salidas.
        </p>
      </Seccion>

      <Seccion id="limites" titulo="Lo que conviene saber">
        <Limite titulo="La tarjeta de tu posnet no se verifica">
          Centra no ve los cobros de tu posnet. Los registrás, y quedan como «Registrado», no como «Cobrado».
        </Limite>
      </Seccion>

      <Seccion id="faq" titulo="Preguntas frecuentes">
        <FeatureFaq items={FAQ} />
        <p style={{ marginTop: 26 }}>
          Pasos detallados en la ayuda: <Link href="/ayuda/pagos/cobrar-en-la-caja">cobrar en la Caja</Link> y{' '}
          <Link href="/ayuda/pagos/abrir-y-cerrar-la-caja">abrir y cerrar la caja</Link>.
        </p>
      </Seccion>

      <CierreCta
        path={path}
        titulo="Empezá con efectivo y QR"
        body="Abrí la caja con un fondo de prueba, vendé un pack y cerrá el día."
      />
    </FeatureShell>
  );
}
