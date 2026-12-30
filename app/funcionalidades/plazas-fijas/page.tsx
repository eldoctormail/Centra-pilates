import type { Metadata } from 'next';
import Link from 'next/link';
import { FeatureShell } from '@/components/funcionalidades/FeatureShell';
import { CasoDeUso, CierreCta, Entradilla, FeatureFaq, Limite, Rejilla, Seccion, Tabla } from '@/components/funcionalidades/bloques';
import { PanelClaro } from '@/components/funcionalidades/visuales/comunes';
import { paginaDe, urlDe } from '@/lib/seo/paginas';

const PATH = '/funcionalidades/plazas-fijas';
const pagina = paginaDe(PATH)!;

export const metadata: Metadata = {
  title: pagina.titulo,
  description: pagina.descripcion,
  alternates: { canonical: urlDe(PATH) },
  openGraph: { siteName: 'Centra', type: 'website', locale: 'es_ES', title: pagina.titulo, description: pagina.descripcion, url: urlDe(PATH) },
};

const FAQ = [
  {
    q: '¿Qué es un lugar fijo?',
    a: 'Es el sitio de un cliente en una clase que se repite todas las semanas: mismo día, misma hora y misma sala. Centra le reserva esa clase sola cada semana, sin que ella tenga que entrar a reservar ni vos anotarla a mano.',
  },
  {
    q: '¿Hace falta que tenga cuota?',
    a: 'Sí. El lugar fijo es para quien tiene una cuota activa que incluya esa clase. Con un pack de sesiones se reserva clase a clase, porque cada reserva descuenta una sesión y un hueco semanal automático se comería el pack sin que nadie lo decidiera.',
  },
  {
    q: '¿Qué pasa si se va dos semanas de vacaciones?',
    a: 'Se pausa el lugar con fechas. Esas semanas no se le reserva la clase, las que ya tenía en esas fechas se cancelan sin penalización, y al acabar la pausa vuelve sola. No hay que acordarse de reactivarla.',
  },
  {
    q: 'Durante la pausa, ¿su sitio se queda vacío?',
    a: 'Vos decidís. De serie conserva su sitio, que es lo que espera casi todo el mundo. Si preferís aprovecharlo, podés activar que las pausas largas lo liberen para otro cliente: entonces, una semana antes de que acabe, Centra le devuelve el lugar si su sitio sigue libre, y si no te lo pregunta a vos.',
  },
  {
    q: 'Si se queda sin cuota, ¿pierde las clases que ya tenía reservadas?',
    a: 'Lo elegís vos, en Configuración. Podés conservarlas con tus reglas de siempre, conservarlas sin penalización si falta, o liberarlas para que entre otra persona. En las tres, su lugar se queda guardado y las clases que ya pasaron no se tocan.',
  },
  {
    q: '¿Pueden pedirla ellas desde la app?',
    a: 'Con «Peticiones desde su app» encendido, el cliente la pide desde una clase que se repite. Podés aprobar cada petición desde Resumen o activar la aprobación automática: solo se confirma si cumple las reglas de cuota, límite semanal, cupo y aprobación de reservas. Lo que no cumple sigue pendiente para el estudio.',
  },
  {
    q: '¿Puede tener dos lugares fijos?',
    a: 'Sí, tantas como franjas distintas: lunes a las 10:00 y jueves a las 18:00, por ejemplo. Lo que no puede es tener dos en la misma franja; eso lo impide la propia base de datos, no solo la pantalla.',
  },
];

export default function PlazasFijasPage() {
  return (
    <FeatureShell
      path={PATH}
      busqueda="Lugares fijos para los clientes de tu estudio de Pilates"
      h1={<>Su sitio de los martes, reservado sin que nadie lo pida.</>}
      intro={<>El cliente que viene siempre a la misma clase no debería tener que reservarla cada semana. Le das su lugar sobre una cuota y Centra se lo reserva. Podés pausarla con fechas y elegir qué pasa con sus reservas cuando se queda sin cuota.</>}
      chips={['Reserva automática cada semana', 'Pausa con fechas', 'Reglas que elegís vos']}
      visual={
        <PanelClaro titulo="La semana de un lugar fijo" nota="Reservas sobre las clases que ya tenés programadas">
          <ol style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 8 }}>
            <li>Le das el lugar eligiendo la clase a la que viene.</li>
            <li>Sus próximas clases quedan reservadas al momento.</li>
            <li>Cada noche, Centra reserva la semana que entra en el horizonte.</li>
            <li>Si cancela una suelta, sigue teniendo la de la semana siguiente.</li>
          </ol>
        </PanelClaro>
      }
    >
      <Seccion id="problema" titulo="El cliente de siempre compitiendo por su propio lugar">
        <Entradilla>
          En casi todos los estudios hay un grupo que no cambia: las mismas seis personas, el mismo día, la misma hora,
          desde hace dos años. Y cada semana tienen que entrar a reservar como si fueran nuevas.
        </Entradilla>
        <p>
          Eso tiene dos costes. El primero es suyo: si un martes se le olvida, pierde su sitio de siempre con alguien que
          reservó antes. El segundo es tuyo, y es peor: acabás apuntándolas vos a mano, semana tras semana, o guardando
          lugares de palabra en una lista que solo existe en tu cabeza.
        </p>
        <p>
          El lugar fijo convierte esa costumbre en una regla del sistema: <strong>su hueco semanal es suyo</strong> y se
          reserva solo.
        </p>
      </Seccion>

      <Seccion id="como" titulo="Cómo se da un lugar fijo">
        <p>
          Desde la ficha del cliente o desde el calendario, <strong>eligiendo la clase</strong> en la que querés que
          entre. El día, la hora y la sala se sacan de esa clase: no se escriben a mano, así que no hay forma de crear un
          lugar en un hueco donde no hay clase.
        </p>
        <Rejilla
          items={[
            {
              titulo: 'Se reserva al momento',
              body: 'No hay que esperar a la noche. Al guardarla, sus próximas clases quedan reservadas y ella lo ve en su app.',
            },
            {
              titulo: 'Y sigue sola cada noche',
              body: 'Centra mantiene reservadas todas las clases que ya tenés programadas, hasta unos seis meses por delante. Cuando creás una clase nueva, su sitio se aparta en el momento.',
            },
            {
              titulo: 'Con su cuota por delante',
              body: 'Solo se da a quien tiene una cuota activa que cubra esa clase. Si va a pasarse de su límite semanal, te avisa antes y decidís vos.',
            },
            {
              titulo: 'Y su sitio, si lo usás',
              body: 'Si tu sala tiene sitios numerados (reformers, camas), el lugar puede llevar el suyo, y nadie más lo ocupa.',
            },
          ]}
        />
        <p>
          Al asignar una cuota a un cliente, Centra te pregunta si querés darle también lugar fijo. Es el momento en que
          se decide de verdad, y hasta ahora había que acordarse aparte.
        </p>
      </Seccion>

      <Seccion id="pausa" titulo="Vacaciones, una lesión, un mes fuera">
        <p>
          Se pausa el lugar entre dos fechas. Las clases que ya tenía reservadas en esas fechas se cancelan sin
          penalización (y si hay alguien en lista de espera, entra en su lugar), y al llegar el final vuelve sola.
        </p>
        <Tabla
          cabeceras={['', 'Conserva su sitio (de serie)', 'Su sitio queda libre']}
          filas={[
            ['Durante la pausa', 'Nadie ocupa su sitio', 'Otro cliente puede tener ese lugar'],
            ['Cuándo se suelta', '—', 'Al empezar la pausa, si dura más de una semana'],
            ['Al terminar', 'Vuelve sola', 'Vuelve si su sitio sigue libre; si no, te lo pregunta'],
            ['Quién decide', 'Vos, en Configuración', 'Vos, en Configuración'],
          ]}
        />
        <p>
          La segunda opción existe para estudios con lista de espera y salas pequeñas, donde un sitio vacío cuatro semanas
          es dinero parado. La primera es la de siempre, y es la que viene activada.
        </p>
      </Seccion>

      <Seccion id="sin-cuota" titulo="Qué pasa cuando deja de tener cuota">
        <p>
          Una cuota se cancela, se pausa, vence o se cambia por un pack. Su lugar fijo sigue guardado y Centra deja de
          reservarle clases nuevas. Con las que ya tenía reservadas, elegís entre tres comportamientos:
        </p>
        <Tabla
          cabeceras={['Opción', 'Qué pasa con sus clases futuras']}
          filas={[
            ['Como hasta ahora', 'Las conserva, con tus reglas de cancelación de siempre.'],
            ['Mantenerlas sin penalización', 'Las conserva, pero si falta o cancela tarde no se le cobra nada.'],
            ['Liberar sus clases', 'Se cancelan todas sus reservas futuras de ese lugar, sin penalización. Si hay lista de espera, entra la siguiente, salvo que apruebes vos cada reserva.'],
          ]}
        />
        <p>
          Las clases que ya pasaron no se tocan nunca: forman parte de su histórico. Y mientras la renovación solo esté{' '}
          <em>pendiente de cobro</em>, su cuota sigue contando como activa: no se le quita nada por un recibo que aún
          puede cobrarse.
        </p>
      </Seccion>

      <Seccion id="autoservicio" titulo="Que la pidan ellas, si vos querés">
        <p>
          Con «Peticiones desde su app» encendido, tus clientes pueden <strong>pedir una clase fija</strong> desde una
          clase que se repite. El estudio elige entre aprobar cada petición y aprobar automáticamente las que cumplen sus reglas.
        </p>
        <PanelClaro titulo="Una petición, paso a paso">
          <ol style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 8 }}>
            <li>El cliente pide la clase fija desde su app, con una cuota que la incluya.</li>
            <li>En modo manual, la petición espera tu decisión en Resumen.</li>
            <li>En automático, se revisan las reglas de reserva, el límite semanal, el cupo y los impagos bloqueantes.</li>
            <li>Si no cumple alguna regla, la revisás vos en Resumen.</li>
            <li>Al confirmarse, el cliente ve su clase fija en la app.</li>
          </ol>
        </PanelClaro>
        <p>Los pasos y ajustes están en <Link href="/ayuda/bonos/plazas-fijas">la guía de clases fijas</Link>. Las <Link href="/ayuda/bonos/recuperaciones">recuperaciones</Link> tienen condiciones propias y no equivalen a devolver una sesión de pack.</p>
      </Seccion>

      <Seccion id="casos" titulo="Tres situaciones de una semana normal">
        <div style={{ margin: '24px 0 0' }}>
          <CasoDeUso hora="Martes" titulo="Cancelá una suelta">
            Avisá de que este martes no puede. Se cancela solo esa clase; su lugar del martes siguiente sigue intacto. Si
            cancela a tiempo y su cuota tiene límite semanal, se le guarda una recuperación.
          </CasoDeUso>
          <CasoDeUso hora="1 de agosto" titulo="Se va tres semanas">
            Pausas su lugar del 1 al 21. Sus clases de esas fechas se cancelan sin penalización y el 22 vuelve sola, sin que
            nadie tenga que acordarse.
          </CasoDeUso>
          <CasoDeUso hora="Fin de mes" titulo="No renueva la cuota">
            Deja de tener cuota. Centra deja de reservarle clases nuevas y, con lo ya reservado, hace lo que hayas elegido
            en Configuración.
          </CasoDeUso>
        </div>
      </Seccion>

      <Seccion id="limites" titulo="Lo que hay que tener en cuenta">
        <Limite titulo="No reserva una clase que empieza dentro de tu plazo de cancelación">
          Si das un lugar fijo un lunes por la tarde para la clase del martes a las 9:00 y tu plazo de cancelación es de
          24 horas, esa primera clase no se le reserva sola. Sería meterla en una clase que ya no puede cancelar sin coste.
          A partir de la semana siguiente, todo normal.
        </Limite>
        <Limite titulo="El lugar está anclado al día y la hora, no a la serie">
          Si movés una clase suelta a otra hora, el lugar fijo no se mueve con ella: sigue anclada a su franja de siempre.
          Para cambiarle el horario a un cliente, se edita su lugar fijo.
        </Limite>
        <p>
          Y una regla que no se puede saltar: un cliente no puede tener dos lugares fijos en la misma franja. Lo impide la
          base de datos, así que no depende de que la pantalla lo compruebe bien.
        </p>
      </Seccion>

      <Seccion id="faq" titulo="Preguntas frecuentes">
        <FeatureFaq items={FAQ} />
      </Seccion>

      <Seccion id="relacionado" titulo="Con qué se relaciona">
        <p>
          El lugar fijo vive encima de tu catálogo de <Link href="/funcionalidades/bonos-y-membresias">packs y cuotas</Link>{' '}
          (solo funciona con cuota), reserva con las mismas reglas que las{' '}
          <Link href="/funcionalidades/reservas-online">reservas online</Link>, libera hueco a la{' '}
          <Link href="/funcionalidades/lista-de-espera">lista de espera</Link> cuando cancela, y se ve en el{' '}
          <Link href="/funcionalidades/calendario-y-salas">calendario</Link> junto a las{' '}
          <Link href="/funcionalidades/clases-recurrentes">clases que se repiten</Link>.
        </p>
        <p>
          Paso a paso, en el centro de ayuda: <Link href="/ayuda/bonos/plazas-fijas">cómo funcionan los lugares fijos</Link>.
        </p>
      </Seccion>

      <CierreCta
        path={PATH}
        titulo="Deja de anotar a mano a las de siempre"
        body="Dales su lugar una vez y olvidate: Centra se lo reserva cada semana, con tus reglas."
      />
    </FeatureShell>
  );
}
