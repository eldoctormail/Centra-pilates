import type { Metadata } from 'next';
import Link from 'next/link';
import { FeatureShell } from '@/components/funcionalidades/FeatureShell';
import { CierreCta, Entradilla, FeatureFaq, Limite, Seccion, Tabla } from '@/components/funcionalidades/bloques';
import { FUNCIONES_DE_ESPANA as ES } from '@/lib/locale';
import { paginaDe, urlDe } from '@/lib/seo/paginas';

const PATH = '/funcionalidades/citas';
const pagina = paginaDe(PATH)!;

export const metadata: Metadata = {
  title: pagina.titulo,
  description: pagina.descripcion,
  alternates: { canonical: urlDe(PATH) },
  openGraph: { siteName: 'Centra', type: 'website', locale: 'es_ES', title: pagina.titulo, description: pagina.descripcion, url: urlDe(PATH) },
};

const FAQ = [
  {
    q: '¿Los turnos ocupan lugar en una clase?',
    a: 'No. Un turno ocupa hueco en la agenda de quien lo da, pero no vive en el calendario de clases ni cuenta como aforo.',
  },
  {
    q: '¿Qué pasa si el instructor ya tiene algo a esa hora?',
    a: 'Centra te lo dice antes de guardar, sea otro turno o una clase. Es el error que más cuesta deshacer porque se descubre con las dos personas en la puerta.',
  },
  {
    q: '¿Se factura un turno de fisioterapia?',
    a: (ES ? 'No desde Centra. La fisioterapia está exenta de IVA y la facturación de Centra no sabe emitir esa exención hoy; emitirla al tipo general sería una factura incorrecta. ' : 'No desde Centra. ') + 'En esos turnos solo se marca «pagado» como apunte, y la factura la hacés por tu cuenta.',
  },
  {
    q: '¿Quién ve el precio de un turno?',
    a: 'Solo quien puede ver dinero. Para el resto del equipo el turno existe, pero sin importe.',
  },
  {
    q: '¿Puedo traer mis turnos de otro programa?',
    a: 'Sí, el importador los trae. No hay que cargarlos uno a uno.',
  },
];

export default function CitasPage() {
  return (
    <FeatureShell
      path={PATH}
      busqueda="Turnos y sesiones individuales para estudios de Pilates y yoga"
      h1={<>La sesión privada, en la misma agenda que tus clases.</>}
      intro={<>Valoraciones iniciales, sesiones privadas, fisioterapia o sesiones online: se anotan con su duración y su instructor, avisan si hay solape y quedan en el historial del cliente, aparte del calendario de clases de grupo.</>}
      chips={['Privada, evaluación, fisio y online', 'Aviso de solape', 'Estados que no se borran']}
    >
      <Seccion id="problema" titulo="Las clases de grupo se llenan solas. Los turnos, no">
        <Entradilla>
          Una valoración inicial o una sesión privada no encajan en un calendario pensado para el aforo de una sala. Por eso
          los turnos son otra cosa.
        </Entradilla>
        <p>
          Las clases de grupo se reservan desde el portal. Los turnos son para lo demás: la valoración inicial, un fisio, un
          entrenamiento personal, una sesión online. Ocupan hueco en la agenda de quien lo da, pero no viven en el
          calendario de clases.
        </p>
      </Seccion>

      <Seccion id="crear" titulo="Qué elegís al anotar un turno">
        <Tabla
          cabeceras={['Dato', 'Opciones']}
          filas={[
            ['Tipo', 'Privada, evaluación, fisioterapia u online.'],
            ['Duración', '30, 45, 60 o 90 minutos.'],
            ['Quién lo da, día y hora', 'El instructor, con aviso si ya tiene otro turno o una clase a esa hora.'],
            ['Precio', 'Opcional, con marca de cobrado. Solo lo ve quien puede ver dinero.'],
          ]}
        />
      </Seccion>

      <Seccion id="estados" titulo="Los estados no se borran">
        <p>
          Un turno está Pendiente cuando lo anotaste, Confirmado cuando el cliente lo dijo y Completado al terminar.
          Si no viene, queda como Cancelado o No asistió, y no se borra: saber cuántas se caen es lo que te dice si merece
          la pena seguir ofreciéndolos. En Próximos solo salen los que aún no han pasado.
        </p>
      </Seccion>

      <Seccion id="limites" titulo="Lo que no hace, a propósito">
        <Limite titulo="La fisioterapia no genera factura desde Centra">
          {ES ? 'La fisioterapia está exenta de IVA y hoy la facturación de Centra no sabe emitir esa exención. ' : ''}En esos turnos solo
          se marca «pagado» como apunte y la factura la hacés por tu cuenta.
        </Limite>
        <p>
          Para las clases de grupo, con aforo, lista de espera y packs, mirá{' '}
          <Link href="/funcionalidades/reservas-online">reservas online</Link> y el{' '}
          <Link href="/funcionalidades/calendario-y-salas">calendario y las salas</Link>. La guía con pasos está en{' '}
          <Link href="/ayuda/reservas/citas">la ayuda de turnos</Link>.
        </p>
      </Seccion>

      <Seccion id="faq" titulo="Preguntas frecuentes">
        <FeatureFaq items={FAQ} />
      </Seccion>

      <CierreCta
        path={PATH}
        titulo="Anotá tu primera valoración"
        body="Creá un turno de evaluación de 45 minutos y mirá cómo avisa si el instructor ya tiene otra cosa a esa hora."
      />
    </FeatureShell>
  );
}
