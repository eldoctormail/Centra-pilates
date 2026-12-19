import { AyudaPaso, AyudaAntesDeEmpezar, AyudaResultado } from '@/components/ayuda/AyudaPasos';

export default function Contenido() {
  return (
    <>
      <AyudaAntesDeEmpezar>
        Es lo que tu gestoría te pide cada trimestre y cada enero: cuánto facturaste y cuánto IVA has
        repercutido. Sale de tus facturas ya emitidas y selladas, así que no hay nada que rehacer ni ningún Excel
        que montar.
      </AyudaAntesDeEmpezar>

      <AyudaPaso numero={1} titulo="Mirá el año, o el trimestre">
        <p style={{ margin: 0 }}>
          Arriba tenés las tres cifras: base imponible, IVA repercutido y total facturado. Debajo, el desglose{' '}
          <strong>por trimestre</strong> —porque el modelo 303 es trimestral, no anual— y el IVA separado por
          tipo.
        </p>
      </AyudaPaso>

      <AyudaPaso numero={2} titulo="Agregá lo que cobraste fuera de Centra">
        <p style={{ margin: 0 }}>
          ¿Un taller que cobraste por transferencia antes de usar Centra, un alquiler de sala? Se apunta a mano
          con su fecha, concepto, CUIT y tipo de IVA, y entra en los totales. Así el resumen es el de tu negocio,
          no el de una parte.
        </p>
      </AyudaPaso>

      <AyudaPaso numero={3} titulo="Mandáselo a tu gestoría">
        <p>
          Podés descargarlo en CSV, imprimirlo o guardarlo en PDF, y enviarlo por correo desde acá mismo —el año
          entero o solo un trimestre.
        </p>
        <p style={{ margin: 0 }}>
          Con el email de tu gestoría guardado, el propietario puede marcar «Enviar cada trimestre automáticamente»:
          se le manda solo el día 1 tras cerrar cada trimestre, sin que tengas que volver a esta pantalla.
        </p>
      </AyudaPaso>

      <AyudaResultado>
        Un límite que conviene tener claro: esto es una recopilación de <strong>ingresos e IVA repercutido</strong>.
        No incluye tus gastos ni el IVA soportado, y no presenta ningún impuesto — eso lo sigue haciendo tu
        gestoría, con esto delante en vez de con una carpeta de papeles.
      </AyudaResultado>
    </>
  );
}
