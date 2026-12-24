import type { Metadata } from 'next';
import Link from 'next/link';
import { FeatureShell } from '@/components/funcionalidades/FeatureShell';
import { CapturaMovil, CierreCta, Entradilla, FeatureFaq, Limite, Rejilla, Seccion } from '@/components/funcionalidades/bloques';
import { InstalableVsNativa, MockMovil, PantallasDelPortal } from '@/components/funcionalidades/visuales/app-alumnas';
import { paginaDe, urlDe } from '@/lib/seo/paginas';
import { BadgeGooglePlay } from '@/components/web/BadgeGooglePlay';
import { AppAlumna } from '@/components/web/home/piezas';

const PATH = '/funcionalidades/app-para-alumnas';
const pagina = paginaDe(PATH)!;

export const metadata: Metadata = {
  title: pagina.titulo,
  description: pagina.descripcion,
  alternates: { canonical: urlDe(PATH) },
  openGraph: { siteName: 'Centra', type: 'website', locale: 'es_ES', title: pagina.titulo, description: pagina.descripcion, url: urlDe(PATH) },
};

const FAQ = [
  {
    q: '¿Está en Google Play y en App Store?',
    a: 'En Google Play, sí: la app se llama Centra y, al entrar con su correo, tu cliente ve tu estudio con tu logo y tus colores. En App Store no. Y no hay una app con el nombre de tu estudio en las tiendas: si querés su icono con tu nombre, se instala desde el navegador con «Agregar a pantalla de inicio».',
  },
  {
    q: '¿Tienen que crearse una cuenta y recordar otra contraseña?',
    a: 'Entran con su email y, si prefieren, con una clave. El acceso está pensado para que nadie se quede fuera: en el segundo paso siempre se ven las dos salidas, entrar y recuperar el acceso.',
  },
  {
    q: '¿Puedo cambiar los colores y las fuentes?',
    a: 'Sí, con un editor propio (en todos los planes): paleta, tipografías, forma de los botones y qué bloques aparecen en su pantalla de inicio. Se previsualiza antes de publicarlo, así que nada cambia para tus clientes hasta que vos lo publicás.',
  },
  {
    q: '¿Los avisos llegan al celular de verdad?',
    a: 'Sí, como notificación del sistema. En Android llegan con la app de Centra de Google Play, o desde el navegador sin instalar nada. En iPhone, la tuya tiene que estar agregada a la pantalla de inicio (iOS 16.4 o superior).',
  },
  {
    q: '¿Aparece Centra por algún lado?',
    a: 'Apenas. El nombre de la app instalada, el icono, el color y los correos que recibe son de tu estudio; Centra solo aparece en una línea discreta al pie de su perfil y de la página de reservas. La app de marca está incluida en todos los planes, también en Founding Studio, que es gratis.',
  },
  {
    q: '¿Puede gestionar su lugar fijo ella sola?',
    a: 'En parte. Si un día no puede venir, cancela esa sesión concreta desde su portal y, si le corresponde recuperación, se genera sola. La pausa, si lo tenés activado, la pide desde su app y la aprobás vos.',
  },
];

export default function AppAlumnasPage() {
  return (
    <FeatureShell
      path={PATH}
      busqueda="App para estudios de Pilates y yoga, con tu marca"
      h1={<>Tu estudio, en su pantalla de inicio.</>}
      intro={<>Reservar, comprar su pack, ver cuántas sesiones le quedan y su progreso — con tu nombre y tu logo, en la app de Centra de Google Play o instalada desde el navegador.</>}
      chips={['En Google Play', 'Tu logo y tus colores', 'Avisos al celular']}
      visual={
        <div className="ft-moviles" role="img" aria-label="Tres pantallas de la app de un estudio: el horario para reservar, el reformer que elige su cliente y su pack.">
          <AppAlumna captura="reservar" escala={0.62} />
          <AppAlumna captura="elegirReformer" escala={0.7} />
          <AppAlumna captura="miPlan" escala={0.62} />
        </div>
      }
    >
      <Seccion id="problema" titulo="El WhatsApp del estudio no escala">
        <Entradilla>
          «¿Me quedan sesiones?» «¿Hay sitio el jueves?» «¿Me anotás al de las 19:00?». Ninguna de esas preguntas es
          difícil. Todas interrumpen, y todas se responden solas si el cliente puede mirarlo él.
        </Entradilla>
        <p>
          El salto no es de WhatsApp a un formulario web: es a un sitio donde ella tiene <strong>lo suyo</strong> — sus
          reservas, su pack, su historial— y donde el estudio se llama como se llama tu estudio. Cuando la app que abre
          lleva el logo de un proveedor de software, la relación es con el proveedor.
        </p>
      </Seccion>

      <Seccion id="pantallas" titulo="Qué tiene dentro">
        <PantallasDelPortal />
        <CapturaMovil pie="La app de un estudio en el celular de su cliente: su próxima clase, el botón para escribir al estudio y accesos a las clases, sus packs y la comunidad. El nombre, el logo y el color son del estudio, no de Centra.">
          <AppAlumna />
        </CapturaMovil>
        <p>
          Además de consultar, puede actuar: cancelar dentro de plazo, anotarse a la lista de espera de una clase llena,
          comprar un pack cuando se le acaba y aceptar un lugar que se libera. Si tiene lugar fijo cada semana, cancela un
          día suelto ella sola y recupera la sesión que le corresponde; la pausa, si lo tenés activado, la pide desde su
          app y la aprobás vos. Las reglas que se aplican en cada caso son las que vos configurás en{' '}
          <Link href="/funcionalidades/reservas-online">reservas</Link> y en{' '}
          <Link href="/funcionalidades/cancelaciones-y-politicas">cancelaciones</Link>.
        </p>
        <p>
          Y hay una pieza que trabaja sola: cuando tiene sentido, la pantalla de inicio le <strong>propone una clase
          concreta</strong> —no «hay clases con hueco esta semana»— con el motivo detrás, sacado de su propio historial: su
          día, su hora, el tipo de clase que suele hacer. Si no hay ningún hecho que sostenga una propuesta, no propone
          nada. Recomendar al azar es peor que callarse.
        </p>
      </Seccion>

      <Seccion id="marca" titulo="Tu marca, hasta el icono">
        <p>
          El editor de apariencia no es un selector de color primario. Se parte del aspecto de siempre y se ajusta lo
          que haga falta:
        </p>
        <Rejilla
          columnas={2}
          items={[
            { titulo: 'Paleta y tipografía', body: 'Colores y familias tipográficas del estudio, con comprobación de contraste para que el texto se lea de verdad.' },
            { titulo: 'Forma de los elementos', body: 'Cuánto redondeo, cuánto aire — que es lo que distingue una marca sobria de una alegre sin cambiar el color.' },
            { titulo: 'Bloques de la home', body: 'Qué aparece en su pantalla de inicio y en qué orden.' },
            { titulo: 'Icono y ficha para compartir', body: 'El favicon y el texto que sale al pegar el enlace en un chat.' },
          ]}
        />
        <p>
          Se previsualiza antes de publicar, así que podés probar sin que tus clientes vean nada a medias. El manifiesto de
          instalación se genera por estudio: el nombre de la app, el color y el logo son los tuyos, y su ámbito está
          anclado a tu dirección.
        </p>
      </Seccion>

      <Seccion id="google-play" titulo="En Android, desde Google Play">
        <p>
          Tus clientes descargan <strong>Centra</strong>, entran con su correo y se encuentran tu estudio. La encuentran
          en la tienda como cualquier otra app, se abre directo en tu estudio sin buscar ningún enlace y los avisos les
          llegan al celular como notificación.
        </p>
        <p><BadgeGooglePlay /></p>
      </Seccion>

      <Seccion id="instalable" titulo="Y con tu nombre, desde el navegador">
        <p>
          La app de Google Play se llama Centra. Si querés el icono con el nombre de tu estudio, o tu cliente usa iPhone,
          se instala desde el navegador. Estas son las diferencias:
        </p>
        <InstalableVsNativa />
        <MockMovil />
        <Limite titulo="Lo que todavía no hay">
          No hay una app publicada con el nombre de tu estudio en las tiendas, ni app de Centra en App Store. Si eso es
          un requisito para vos, es mejor que lo sepas antes de empezar.
        </Limite>
      </Seccion>

      <Seccion id="avisos" titulo="Los avisos que recibe">
        <p>
          La app instalada puede mandar notificaciones al celular, y ese es el canal que hace que la lista de espera
          funcione: un lugar que se libera a las diez de la noche no sirve de nada por email.
        </p>
        <p>
          Cada cliente ajusta qué quiere recibir desde su propio perfil, por categorías. El detalle de qué se envía y por
          qué vía está en <Link href="/funcionalidades/automatizaciones-y-avisos">automatizaciones y avisos</Link>.
        </p>
        <Limite titulo="En iPhone, hace falta tenerla instalada">
          En Android llegan sin más, con la app de Centra de Google Play o desde el navegador. En iPhone, Apple solo
          entrega los avisos cuando la app del navegador está agregada a la pantalla de inicio, a partir de iOS 16.4.
        </Limite>
      </Seccion>

      <Seccion id="faq" titulo="Preguntas frecuentes">
        <FeatureFaq items={FAQ} />
      </Seccion>

      <CierreCta
        path={PATH}
        titulo="Deja de ser vos la app de tu estudio"
        body="Publicá tu portal con tu marca y recuperá las tardes de contestar «¿me quedan sesiones?»."
      />
    </FeatureShell>
  );
}
