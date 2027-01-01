import type { Metadata } from 'next';
import Link from 'next/link';
import { HubShell } from '@/components/web/hub/Hub';
import { PageBreadcrumb } from '@/components/recursos/ArticleStructuredData';
import { OrganizationStructuredData } from '@/components/OrganizationStructuredData';
import { LEGAL } from '@/lib/legal-info';
import { FUNCIONES_DE_ESPANA as ES } from '@/lib/locale';
import { EN_PAIS } from '@/lib/seo/entidad';
import { paginaDe, urlDe } from '@/lib/seo/paginas';
import '@/components/funcionalidades/funcion.css';
import '@/components/web/pagina.css';

// Sala de prensa: lo que necesita quien va a escribir sobre Centra. Solo lo
// verificable en el propio sitio. No lista apariciones: las que hay a fecha de
// hoy son notas de prensa propias, no cobertura independiente.

const PATH = '/prensa';
const pagina = paginaDe(PATH)!;

export const metadata: Metadata = {
  title: pagina.titulo,
  description: pagina.descripcion,
  alternates: { canonical: urlDe(PATH) },
  twitter: { card: 'summary_large_image', title: pagina.titulo, description: pagina.descripcion },
  openGraph: { siteName: 'Centra', type: 'website', locale: 'es_ES', title: pagina.titulo, description: pagina.descripcion, url: urlDe(PATH) },
};

const DESCARGAS = [
  { href: '/logo-horizontal.png', texto: 'Logo horizontal', detalle: 'PNG, 1200 × 319' },
  { href: '/icon-512.png', texto: 'Símbolo', detalle: 'PNG, 512 × 512' },
  { href: '/landing-nueva/panel-software-gestion-estudio-pilates-1800.webp', texto: 'Captura del inicio del panel', detalle: 'WebP, datos de ejemplo' },
  { href: '/landing-nueva/calendario-clases-software-estudio-pilates-1800.webp', texto: 'Captura del calendario', detalle: 'WebP, datos de ejemplo' },
  { href: '/landing-nueva/cobros-cuotas-software-estudio-pilates-1800.webp', texto: 'Captura de cobros y cuotas', detalle: 'WebP, datos de ejemplo' },
];

export default function PrensaPage() {
  return (
    <HubShell fija="otra">
      <OrganizationStructuredData />
      <PageBreadcrumb path={PATH} name="Prensa" />

      <header className="st-cab">
        <div className="st-cab-in">
          <h1>Prensa.</h1>
          <p className="st-entrada">
            Datos, logos y contacto para escribir sobre Centra o sobre los estudios de Pilates, yoga y barre.
          </p>
        </div>
      </header>

      <div className="pg-zona">
        <section id="tentare" className="ft-sec">
          <h2>Qué es Centra</h2>
          <div className="ft-sec-c">
            <p className="ft-entradilla">
              Centra es un software {ES ? 'español ' : ''}de gestión para estudios boutique de Pilates, yoga y barre{EN_PAIS}: reservas,
              cuotas y packs, cobros, facturación y equipo en un panel, con una app con la marca de cada estudio para sus clientes.
            </p>
            <p>
              {ES ? <>Lo fundó y lo mantiene <Link href="/blog/marcos-roca">{LEGAL.titular}</Link></> : <>Lo mantiene <strong>{LEGAL.titular}</strong></>}, desde {LEGAL.domicilio}. Más en{' '}
              <Link href="/sobre-tentare">Sobre Centra</Link>.
            </p>
          </div>
        </section>

        <section id="datos" className="ft-sec">
          <h2>Datos que podés citar</h2>
          <div className="ft-sec-c">
            {ES ? (
              <>
                <p>
                  Tarifas publicadas en su web por 80 estudios de 8 ciudades españolas, consultadas el 31 de diciembre de 2026.
                  Son medianas de esa muestra, no una estadística oficial.
                </p>
                <ul>
                  <li>Clase suelta de reformer en grupo: 25 € (33 estudios con dato).</li>
                  <li>Cuota de una clase de reformer a la semana: 75 € al mes (58 estudios).</li>
                  <li>Clase suelta privada: 55 € (43 estudios).</li>
                </ul>
              </>
            ) : (
              <>
                {/* Las cifras de la guía argentina (lib/recursos/articulos/argentina/precio-clase-de-pilates.ts). */}
                <p>
                  Tarifas en pesos que publican en su web dos estudios de Argentina, consultadas el 24 de noviembre de 2026.
                  Son ejemplos con fecha, no una estadística oficial.
                </p>
                <ul>
                  <li>Clase suelta en un estudio de Bariloche: $20.000.</li>
                  <li>Clase de prueba en un estudio de Recoleta (CABA): $25.000.</li>
                  <li>Pack de 8 clases en ese estudio de Recoleta: $144.000, $18.000 por clase.</li>
                </ul>
              </>
            )}
            <p>
              Citalo como «Centra, estudio de precios de clases de Pilates» y enlazá a la{' '}
              <Link href="/recursos/precio-clase-de-pilates">{ES ? 'metodología, las tablas por ciudad y las fuentes' : 'guía con las tablas y las fuentes'}</Link>.
            </p>
          </div>
        </section>

        <section id="descargas" className="ft-sec">
          <h2>Logos y capturas</h2>
          <div className="ft-sec-c">
            <p>Podés usarlos para ilustrar una información sobre Centra.</p>
            <ul>
              {DESCARGAS.map((d) => (
                <li key={d.href}>
                  <a href={d.href} download>{d.texto}</a> ({d.detalle})
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="contacto" className="ft-sec">
          <h2>Contacto de prensa</h2>
          <div className="ft-sec-c">
            <p className="ft-entradilla">
              Escribí a <a href={`mailto:${LEGAL.email}?subject=Prensa`}>{LEGAL.email}</a> con «Prensa» en el asunto.
            </p>
          </div>
        </section>
      </div>
    </HubShell>
  );
}
