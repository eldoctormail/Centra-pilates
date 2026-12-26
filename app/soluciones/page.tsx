import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Check, CircleHelp, CircleDollarSign, Layers, Percent, Store } from 'lucide-react';
import { MiniaturaFuncion } from '@/components/funcionalidades/PortadaFuncion';
import { PageBreadcrumb, PaginaStructuredData } from '@/components/recursos/ArticleStructuredData';
import { OrganizationStructuredData } from '@/components/OrganizationStructuredData';
import { CierreHub, Etiqueta, FaqHub, HeroHub, HubShell } from '@/components/web/hub/Hub';
import { FUNCIONES_DE_ESPANA as ES } from '@/lib/locale';
import { DISCIPLINAS, disciplinaDe, type Disciplina } from '@/components/soluciones/disciplinas/fotos';
import { FotoDisciplina } from '@/components/soluciones/disciplinas/piezas';
import { GRATIS_CON_LIMITES, LIMITES_GRATIS } from '@/lib/landing/founding-gratis';
import { paginaDe, relacionadasDe, urlDe } from '@/lib/seo/paginas';
import { FAQ_SOLUCIONES } from '@/lib/seo/faq-hubs';
import '@/components/funcionalidades/funcion.css';

// Índice de /soluciones (fase 5 del rediseño, 23-sep). Hasta entonces la URL daba 404 aunque colgaran de ella tres páginas: un hueco
// en las migas de pan y en el árbol que Google recorre. Las tarjetas salen del registro (`relacionadas` de esta página en
// lib/seo/paginas.ts), no de una lista aquí.
//
// 25-dic-2026: arriba, las tres disciplinas (Pilates, yoga y barre) con la foto de su página; debajo, lo demás. Antes abría una tarjeta
// del centro de Pilates que llevaba a la home.
// 16-nov-2026: al idioma de la home nueva (components/web/hub/Hub.tsx). Cada tarjeta dice PARA QUIÉN es («Si tienes…») con tres cosas
// concretas de esa solución, y la que no tiene foto (cambiarse de programa) enseña lo que se revisa antes de tocar nada.
//
// ⚠️ Las frases de «Si…» y las pastillas salen de lo que ya dicen las páginas de cada solución y el registro; no añaden funciones. Y la
// sección «Lo que no cambia» repite solo lo que ya consta en /precios (sin comisión de Centra, el mismo precio público) y en las
// páginas de solución (es la misma plataforma para yoga y Pilates).

const PATH = '/soluciones';
const pagina = paginaDe(PATH)!;

export const metadata: Metadata = {
  title: pagina.titulo,
  description: pagina.descripcion,
  alternates: { canonical: urlDe(PATH) },
  openGraph: { siteName: 'Centra', type: 'website', locale: 'es_ES', title: pagina.titulo, description: pagina.descripcion, url: urlDe(PATH) },
};

/** Para quién es cada una y qué trae de concreto. */
const PARA: Record<string, { si: string; trae: string[] }> = {
  '/soluciones/programa-de-gestion-para-estudio-de-pilates': { si: 'Querés llevar tu centro de Pilates entero, de la reserva a la factura, en un solo programa.', trae: ['Lugares fijos y recuperaciones', 'Mensualidades y packs', 'Cobros y facturas'] },
  '/soluciones/estudio-de-pilates-reformer': { si: 'Tus reformers son los lugares y cada una se reserva por separado.', trae: ['Aforo por sala', 'Lugares fijos', 'Lista de espera'] },
  '/soluciones/estudio-de-yoga': { si: 'Das yoga, solo o junto al Pilates, y vendés clase suelta, pack y mensualidad.', trae: ['Cada estilo, un tipo de clase', 'Talleres con precio propio', 'Mensualidades'] },
  '/soluciones/estudio-de-barre': { si: 'Das barre, con su propio aforo, solo o junto al Pilates y al yoga.', trae: ['Aforo por clase', 'Lista de espera', 'Membresías'] },
  '/soluciones/abrir-un-estudio': { si: 'Estás montando tu estudio y querés empezar con todo listo.', trae: ['Tu horario', 'Tu página de reservas', 'Tu app'] },
  '/funcionalidades/multi-centro': { si: 'Tenés dos o más centros y no querés mezclar sus datos.', trae: ['Un solo acceso', 'Datos separados', 'Instructores en varios centros'] },
  '/soluciones/cambiar-de-software': { si: 'Venís de otro programa y no querés perder tus datos.', trae: ['Clientes y packs', 'Reservas y pagos', 'Reversible con un clic'] },
};

const IGUAL = [
  { titulo: 'El mismo producto', texto: 'Reservas, packs, cobros, app y equipo son los mismos en todos los tipos de estudio. Cambiá cómo los configurás: tus clases, tus packs y tus reglas.' },
  { titulo: 'El mismo precio público', texto: `Empezás gratis, con ${LIMITES_GRATIS}, y los planes de pago están en `, enlace: { href: '/precios', texto: 'Precios' }, cola: '. Sin permanencia.' },
  { titulo: 'Sin comisión sobre tus cobros', texto: 'Centra no agrega ninguna comisión a lo que cobrás a tus clientes. Solo pagás la de ' + (ES ? 'Stripe' : 'Mercado Pago') + ' por procesar cada pago.' },
] as const;

/** Las tres principales, arriba y con su foto (25-dic-2026). El resto sale del registro. */
const TRES: Disciplina[] = ['pilates', 'yoga', 'barre'];

export default function SolucionesPage() {
  const soluciones = relacionadasDe(PATH).filter(s => !disciplinaDe(s.path));
  return (
    <HubShell fija="soluciones">
      <OrganizationStructuredData />
      <PageBreadcrumb path={PATH} name="Soluciones" />
      <PaginaStructuredData path={PATH} tipo="CollectionPage" />

      <HeroHub
        etiqueta={<Etiqueta icono={<Store size={16} strokeWidth={1.6} />}>Soluciones</Etiqueta>}
        categoria="Software para cada tipo de estudio"
        titulo={<>Centra, según tu estudio.</>}
        texto="Es el mismo producto y el mismo precio para todos. Lo que cambia es por dónde empezar: un centro de Pilates (Reformer, Mat o suelo), uno de yoga, uno de barre, varias sedes o venir de otro programa."
      />

      <div className="hx-sol">
        <div className="hx-tres">
          {TRES.map(d => {
            const s = paginaDe(DISCIPLINAS[d].path)!;
            const para = PARA[s.path];
            return (
              <Link key={s.path} href={s.path} className={`hx-sol-card hx-tres-card hx-tres-card--${d}`}>
                <div className="hx-tres-foto"><FotoDisciplina disciplina={d} sizes="(max-width: 1000px) 80vw, 400px" perezosa={d !== 'pilates'} /></div>
                <div className="hx-sol-cuerpo">
                  <h2>{s.etiqueta}</h2>
                  <p>{para.si}</p>
                  <ul className="lf-chips">{para.trae.map(t => <li key={t}>{t}</li>)}</ul>
                  <span className="hx-sol-ir">Ver el programa <ArrowRight size={16} strokeWidth={1.8} aria-hidden /></span>
                </div>
              </Link>
            );
          })}
        </div>

        <h2 className="hx-tres-mas">Y según el momento de tu estudio</h2>
        <div className="hx-sol-malla">
          {soluciones.map(s => {
            const para = PARA[s.path];
            return (
              <Link key={s.path} href={s.path} className="hx-sol-card">
                <div className="hx-sol-visual">
                  {/* La de cambiarse de programa enseña lo que se revisa antes de tocar nada; las demás, la foto de su página. */}
                  <MiniaturaFuncion path={s.path} sizes="(max-width: 1000px) 94vw, 640px" />
                </div>
                <div className="hx-sol-cuerpo">
                  <h3>{s.etiqueta}</h3>
                  <p>{para?.si ?? s.resumen ?? s.descripcion}</p>
                  {para && <ul className="lf-chips">{para.trae.map(t => <li key={t}>{t}</li>)}</ul>}
                  <span className="hx-sol-ir">Ver la solución <ArrowRight size={16} strokeWidth={1.8} aria-hidden /></span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      <section id="barre" className="hx-igual" aria-labelledby="barre-titulo">
        <div className="hx-igual-izq">
          <Etiqueta icono={<Layers size={15} strokeWidth={1.6} />}>Estudio de barre</Etiqueta>
          <h2 id="barre-titulo">Software para gestionar clases de barre, packs y reservas.</h2>
          <p>En Centra, barre es un tipo de clase: le das un nombre, una sala y un aforo. Puede compartir calendario con Pilates y yoga, con packs y reglas de reserva por tipo de clase. Es el mismo motor de reservas; no hay una versión específica de barre.</p>
          <p>Mirá el <Link href="/soluciones/estudio-de-barre">programa para estudios de barre</Link>, consultá los <Link href="/precios">planes y límites vigentes</Link> y probá tu operativa antes de elegir.</p>
        </div>
        <ul>
          <li><div><h3>Definí cuántas personas caben</h3><p>Configurá la sala y el horario de barre. La capacidad es la que definís para esa sala. Revisá <Link href="/funcionalidades/calendario-y-salas">el calendario y los aforos</Link>.</p></div></li>
          <li><div><h3>Elegí pack o cuota</h3><p>Un pack descuenta sesiones. Para reservar un hueco fijo cada semana hace falta una cuota que incluya esa clase. Lee <Link href="/ayuda/bonos/plazas-fijas">los requisitos de las clases fijas</Link>.</p></div></li>
          <li><div><h3>Comprobá una cancelación y el cobro</h3><p>Probá una clase llena y su <Link href="/funcionalidades/lista-de-espera">lista de espera</Link>. Para vender packs online necesitás conectar {ES ? 'Stripe' : 'Mercado Pago'}; también podés registrar pagos manuales. Consulta <Link href="/funcionalidades/bonos-y-membresias">packs y cuotas</Link>.</p></div></li>
        </ul>
      </section>

      <section className="hx-igual" aria-labelledby="hx-igual-t">
        <div className="hx-igual-izq">
          <Etiqueta icono={<CircleDollarSign size={15} strokeWidth={1.6} />}>Lo que no cambia</Etiqueta>
          <h2 id="hx-igual-t">Elijas la que elijas, esto es igual.</h2>
          <p>No hay una versión «para yoga» ni otra «para reformer»: hay una plataforma, y estas son las tres cosas que no dependen de tu tipo de estudio.</p>
        </div>
        <ul>
          {IGUAL.map(i => (
            <li key={i.titulo}>
              <span className="hx-igual-check" aria-hidden="true">{i.titulo.includes('comisión') ? <Percent size={16} strokeWidth={1.8} /> : <Check size={16} strokeWidth={2} />}</span>
              <div>
                <h3>{i.titulo}</h3>
                <p>
                  {i.texto}
                  {'enlace' in i && <><Link href={i.enlace.href}>{i.enlace.texto}</Link>{i.cola}</>}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Las preguntas del índice (Ronda 1, 19-oct-2026): las soluciones tienen las suyas; esta es la de quien aún no sabe cuál es la suya. Marcado y texto, del mismo array. */}
      <FaqHub
        id="preguntas"
        icono={<CircleHelp size={15} strokeWidth={1.6} />}
        etiqueta="Preguntas"
        titulo="Antes de elegir tu caso."
        texto="Si no sabés cuál es el tuyo, casi seguro es una de estas."
        items={FAQ_SOLUCIONES}
      />

      <CierreHub titulo="Probalo con tu estudio de verdad." texto={`${GRATIS_CON_LIMITES}, sin tarjeta y sin permanencia.`} />
    </HubShell>
  );
}
