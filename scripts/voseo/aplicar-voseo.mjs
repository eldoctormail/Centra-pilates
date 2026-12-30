#!/usr/bin/env node
// Pasa los textos del producto del tuteo de España al voseo rioplatense
// («Si tienes dudas, escríbenos» → «Si tenés dudas, escribinos»).
//
// Por qué un script y no un cambio a mano (igual que scripts/marca/aplicar-marca.mjs):
// este fork sigue trayendo cambios de EcomRodrii/pilates-saas, y cada cambio
// de allá trae textos nuevos en tuteo. Después de traerlos se vuelve a correr
// esto y listo:
//
//     node scripts/voseo/aplicar-voseo.mjs          (cambia los archivos)
//     node scripts/voseo/aplicar-voseo.mjs --check  (solo dice si falta algo)
//     node scripts/voseo/aplicar-voseo.mjs --ver    (lista cada cambio, antes → después)
//
// En un conflicto de sync con un texto: quedarse con la versión del original y
// volver a correr este script (y el de la marca). Después, si cambió algo de
// lib/demo/panel/, recompilar el panel de la demo: node scripts/build-demo-panel.mjs
//
// Qué SÍ cambia: el contenido de las cadenas ('…', "…", `…`) y el texto JSX de
// app, components, lib, emails y e2e (los tests, para que sigan buscando el
// mismo texto que la pantalla), y el texto de las plantillas HTML de correo.
// Qué NO cambia, a propósito:
//   · comentarios y nombres de código (no se ven y darían conflictos);
//   · cadenas que son claves (`'tiene-plan'`, todo minúscula sin espacios);
//   · cadenas idénticas a una cadena de supabase/migrations: son mensajes que
//     devuelve la base o valores guardados, y el código los compara tal cual;
//   · los textos legales que se guardan como prueba de lo que aceptó la
//     clienta (ARCHIVOS_EXCLUIDOS): si cambian, deja de valer lo ya aceptado.
//   · en los tests, lo que es código aunque tenga espacios o signos: una ruta con
//     consulta ('clientas?completo=1'), una regex de rutas de la API y un trozo de
//     código o de SQL ('async function bonos(').
// Las reglas de conversión están en ./convertir.mjs, con sus pruebas en
// ./convertir.test.mjs (node --test scripts/voseo/convertir.test.mjs).

import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { aVoseo } from './convertir.mjs';
import { RESTO_VOSOTROS } from './vosotros.mjs';
import { bonoAPack, terminosArgentinos } from './terminos-web.mjs';
import { aVocabularioGeneral } from './vocabulario.mjs';
import { aDocumentoArgentino } from './documento.mjs';

const RAIZ = fileURLToPath(new URL('../..', import.meta.url));
const CARPETAS = ['app', 'components', 'lib', 'emails', 'e2e', 'demo', 'movil/www'];
const HTML = ['supabase/templates', 'movil/www'];
const EXTENSIONES = new Set(['.ts', '.tsx', '.js', '.mjs', '.jsx']);
const IGNORAR = new Set(['node_modules', '.next', '.git', 'dist', 'build']);

const ARCHIVOS_EXCLUIDOS = new Set([
  // Textos legales: el texto completo es la prueba de lo que se aceptó (se
  // compara contra el vigente). Cambiarlo invalida los consentimientos.
  'lib/legal-textos.ts',
  // Prueba de normalización Unicode con la misma palabra en NFC y NFD.
  'lib/publico/acceso-pagina.test.ts',
  // Nombres técnicos de fuentes del widget.
  'lib/widget/fuentes-nativa.ts',
  // Compilado desde lib/demo/panel/ con scripts/build-demo-panel.mjs.
  'public/demo-panel.js',
]);

// La web comercial (y sus tests): ahí además «bono» → «pack» y «plaza» →
// «lugar» (./terminos-web.mjs). El panel y la app de la alumna no: ahí la
// palabra tiene que ser la de sus pantallas.
const WEB_PUBLICA = [
  'app/page.tsx', 'app/funcionalidades/', 'app/recursos/', 'app/precios/', 'app/comparativa/',
  'app/soluciones/', 'app/glosario/', 'app/sobre-tentare/', 'app/empieza/', 'app/blog/',
  'components/landing/', 'components/web/', 'components/recursos/', 'components/funcionalidades/',
  'components/soluciones/', 'lib/recursos/', 'lib/seo/', 'lib/landing/', 'lib/blog/',
  // Los e2e que buscan textos de la web (si uno nuevo falla por «bono»/«plaza», va acá).
  'e2e/recursos-articulos.spec.ts', 'e2e/web-armazon.spec.ts', 'e2e/seo-descubrimiento.spec.ts',
  // La portada nueva (components/home-nueva) también es web pública.
  'components/home-nueva/',
];
const esWebPublica = (rel) => WEB_PUBLICA.some((w) => (w.endsWith('/') ? rel.startsWith(w) : rel === w));

// Donde el «vosotros» se queda a propósito: correos de ejemplo de /interno,
// escritos para estudios de España (y la regex que los lee).
const VOSOTROS_A_PROPOSITO = ['lib/interno/prospeccion', 'e2e/interno-prospeccion'];
const restosVosotros = [];
const conVosotros = (ruta) => !VOSOTROS_A_PROPOSITO.some((v) => ruta.startsWith(v));

// Donde «alumna», «socia», «instructora»… se quedan (./vocabulario.mjs): los textos
// legales (lo aceptado es prueba) y las listas de palabras de la IA.
const SIN_VOCABULARIO = ['(legal)/', 'lib/legal', 'lib/ai/seudonimizar'];
let rutaActual = '';
const conVocabulario = (t) => (SIN_VOCABULARIO.some((p) => (p.startsWith('(') ? rutaActual.includes(p) : rutaActual.startsWith(p))) ? t : aVocabularioGeneral(t));

const soloRevisar = process.argv.includes('--check');
const ver = process.argv.includes('--ver');

function* archivos(dir) {
  let entradas;
  try { entradas = readdirSync(dir); } catch { return; }
  for (const n of entradas) {
    if (IGNORAR.has(n)) continue;
    const p = join(dir, n);
    const st = statSync(p);
    if (st.isDirectory()) yield* archivos(p);
    else yield p;
  }
}

// Cadenas de las migraciones: si una cadena del código aparece ahí, es un
// mensaje de la base o un valor guardado y se deja como está.
// Solo cuentan las cadenas de SQL ('…'), sin comentarios ni COMMENT ON.
const SQL = [...archivos(join(RAIZ, 'supabase/migrations'))]
  .filter((p) => p.endsWith('.sql'))
  .map((p) => readFileSync(p, 'utf8')
    .replace(/--.*$/gm, '')
    .replace(/comment\s+on\s[^;]*;/gis, ''))
  .flatMap((sql) => [...sql.matchAll(/'((?:[^']|'')*)'/g)].map((m) => m[1].replace(/''/g, "'")))
  .filter((c) => /\p{L}{2}/u.test(c));
const EN_LA_BASE = new Set(SQL);

// «\n», «\b», «\s»… dentro de una cadena o una regex: la letra de detrás de
// la barra no es parte de la palabra siguiente («\nTienes»). Se cambia cada
// par por un carácter de uso privado (U+E000 + letra) y se devuelve al final.
// «\n» va a \u0001, que convertir.mjs entiende como salto de línea.
const ocultarEscapes = (s) => s.replace(/\\([a-zA-Z])/g, (m, l) => (l === 'n' ? '\u0001' : String.fromCharCode(0xe000 + l.charCodeAt(0))));
const mostrarEscapes = (s) => s.replace(/\u0001/g, '\\n').replace(/[\ue000-\ue0ff]/g, (c) => '\\' + String.fromCharCode(c.charCodeAt(0) - 0xe000));

// En un test: una ruta, un trozo de código o de SQL. Cambiarle una palabra rompe el test
// (pasó en varias tandas del original: '/turnos?completo=1' no existe).
const ES_RUTA = /^\/?[a-z0-9_\-./]+\?[a-z0-9_]+=[^\s]*$/i;
const ES_CODIGO = /^(?:export |async |function |const |insert into |update public\.|delete from |select |from public\.|perform )/;
const esCodigoDeTest = (crudo, esRegex) => (esRegex ? /\\\/(?:api|rest)\\\//.test(crudo) : ES_RUTA.test(crudo) || ES_CODIGO.test(crudo));

function esModulo(nodo) {
  const p = nodo.parent;
  if (!p) return false;
  if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isExternalModuleReference(p)) return true;
  if (ts.isCallExpression(p) && (p.expression.kind === ts.SyntaxKind.ImportKeyword
    || (ts.isIdentifier(p.expression) && p.expression.text === 'require'))) return true;
  if (ts.isLiteralTypeNode(p) && ts.isImportTypeNode(p.parent)) return true;
  return false;
}

// Una regex se convierte por trozos: cada alternativa o grupo puede empezar frase
// (/^(Tocá|Abre|Agrega)/, /escribe al estudio/).
function convertirRegex(cuerpo, web, esTest, vosotros) {
  return cuerpo
    .split(/(\(\?:|\(\?<?[=!]|[|()^$])/)
    .map((t, i) => (i % 2 ? t : mostrarEscapes(esTest ? enRegex(conDocumento(pasarTermino(aVoseo(ocultarEscapes(t), { regex: true, vosotros }), web))) : aVoseo(ocultarEscapes(t), { regex: true, vosotros }))))
    .join('');
}

const pasarTermino = (texto, web) => (web ? terminosArgentinos(texto) : bonoAPack(texto));
// El vocabulario (./vocabulario.mjs) no va en regex ni en tests unitarios: ahí se
// compara código y SQL ('socia', <socia>, recipient_role), no lo que se ve.
const pasar = (texto, web) => conDocumento(/\.test\.[cm]?[jt]sx?$/.test(rutaActual) ? pasarTermino(texto, web) : conVocabulario(pasarTermino(texto, web)));

// «NIF» → «CUIT» (estudio) o «DNI/CUIT» (cliente), con ./documento.mjs. Se queda en lo
// que solo existe para España (Veri*Factu, AEAT, Network con DNI/NIE), en los textos
// legales y donde se elige la palabra por país (lib/nif.ts, lib/legal-info.ts).
const SIN_DOCUMENTO = ['(legal)/', 'lib/legal', 'lib/nif', 'lib/verifactu/', 'app/(dashboard)/configuracion/verifactu/',
  'app/interno/', 'e2e/verifactu', 'e2e/interno', 'app/network/', 'app/api/network/', 'lib/network/', 'lib/sentry-scrub'];
let enComparacion = false;
// En una regex, la barra de «DNI/CUIT» cerraría el literal.
const enRegex = (t) => t.replace(/(?<!\\)\//g, '\\/');
const conDocumento = (t) => (enComparacion || SIN_DOCUMENTO.some((p) => (p.startsWith('(') ? rutaActual.includes(p) : rutaActual.startsWith(p)))
  ? t : aDocumentoArgentino(t, rutaActual));

/** Cambios [inicio, fin, nuevo] en un archivo de código. */
function cambiosEnCodigo(ruta, src, omitidas) {
  const kind = ruta.endsWith('x') ? ts.ScriptKind.TSX : ruta.endsWith('.ts') ? ts.ScriptKind.TS : ts.ScriptKind.JS;
  const sf = ts.createSourceFile(ruta, src, ts.ScriptTarget.Latest, true, kind);
  const cambios = [];
  const web = esWebPublica(ruta);
  // «bono» → «pack» en una regex solo si es de un test (busca el texto de la
  // pantalla): en el código, una regex compara rutas y eventos (/^bono\./).
  const esTest = /\.(test|spec)\.[cm]?[jt]sx?$/.test(ruta) || ruta.startsWith('e2e/');
  const K = ts.SyntaxKind;
  const visitar = (n) => {
    let ini, fin, inicioDeFrase = true;
    switch (n.kind) {
      case K.StringLiteral:
      case K.NoSubstitutionTemplateLiteral:
        if (esModulo(n)) break;
        ini = n.getStart(sf) + 1; fin = n.end - 1; break;
      case K.TemplateHead: ini = n.getStart(sf) + 1; fin = n.end - 2; break;
      case K.TemplateMiddle: ini = n.getStart(sf) + 1; fin = n.end - 2; inicioDeFrase = false; break;
      case K.TemplateTail: ini = n.getStart(sf) + 1; fin = n.end - 1; inicioDeFrase = false; break;
      // Las regex de los tests buscan el texto de la pantalla (/Vuelve a entrar/).
      case K.RegularExpressionLiteral: ini = n.getStart(sf) + 1; fin = n.getText(sf).lastIndexOf('/') + n.getStart(sf); break;
      case K.JsxText: {
        ini = n.pos; fin = n.end;
        const hermanos = n.parent?.children ?? [];
        const i = hermanos.indexOf(n);
        inicioDeFrase = !hermanos.slice(0, i).some((h) => (h.kind === K.JsxText ? h.text.trim() : h.kind !== K.JsxSelfClosingElement));
        break;
      }
    }
    if (ini !== undefined && fin > ini) {
      const crudo = src.slice(ini, fin);
      // «plural(n, 'cita', 'citas')» parece una clave, pero es la palabra que se ve.
      const palabraDePlural = ts.isCallExpression(n.parent) && n.parent.expression.getText(sf) === 'plural'
        && n.parent.arguments.indexOf(n) > 0;
      const esRegex = n.kind === K.RegularExpressionLiteral;
      const esClave = !palabraDePlural && !/\s/.test(crudo) && /^[a-z0-9_\-./:@#,]*$/.test(crudo);
      // Una regex de un test que parece una clave (/bono/) busca igual el texto
      // de la pantalla: ahí solo «bono» → «pack», sin el resto del voseo.
      if (esClave && esRegex && esTest) {
        const nuevo = crudo.split(/(\(\?:|\(\?<?[=!]|[|()^$])/).map((t, i) => (i % 2 ? t : bonoAPack(t))).join('');
        if (nuevo !== crudo) cambios.push([ini, fin, nuevo, crudo]);
      }
      // Con tildes «descompuestas» (NFD) es un test de normalización: no se toca.
      const descompuesta = /[\u0300-\u036f]/.test(crudo) || /\\u030[0-9a-f]/i.test(crudo);
      // Una cadena que empieza por «//» o «/*» busca un comentario del código
      // (los comentarios no se tocan): se deja igual que él.
      const buscaComentario = /^\s*(?:\/\/|\/\*)/.test(crudo);
      if (!esClave && !descompuesta && !buscaComentario && !(esTest && esCodigoDeTest(crudo, esRegex)) && /\p{L}{2}/u.test(crudo)) {
        // `x === 'NIF'` compara un valor, no es un texto que se ve.
        enComparacion = ts.isBinaryExpression(n.parent) && [K.EqualsEqualsEqualsToken, K.ExclamationEqualsEqualsToken, K.EqualsEqualsToken].includes(n.parent.operatorToken.kind);
        const nuevo = n.kind === K.RegularExpressionLiteral
          ? convertirRegex(crudo, web, esTest, conVosotros(ruta))
          : mostrarEscapes(pasar(aVoseo(ocultarEscapes(crudo), { inicioDeFrase, vosotros: conVosotros(ruta) }), web));
        if (RESTO_VOSOTROS.test(nuevo) && conVosotros(ruta)) {
          restosVosotros.push(`${ruta}: ${nuevo.trim().replace(/\s+/g, ' ').slice(0, 120)}`);
        }
        if (nuevo !== crudo) {
          const enLaBase = (n.kind === K.StringLiteral || n.kind === K.NoSubstitutionTemplateLiteral)
            && !palabraDePlural && EN_LA_BASE.has(crudo);
          if (enLaBase) omitidas.push(`${ruta}: ${crudo.slice(0, 80)}`);
          else cambios.push([ini, fin, nuevo, crudo]);
        }
      }
    }
    n.forEachChild(visitar);
  };
  visitar(sf);
  return cambios;
}

/** Cambios en el texto de una plantilla HTML (lo que va entre etiquetas). */
function cambiosEnHtml(src) {
  const cambios = [];
  for (const m of src.matchAll(/>([^<>]+)</g)) {
    const crudo = m[1];
    if (!/\p{L}{2}/u.test(crudo) || /^\s*\{\{[^}]*\}\}\s*$/.test(crudo)) continue;
    const nuevo = conDocumento(conVocabulario(bonoAPack(aVoseo(crudo))));
    if (nuevo !== crudo) cambios.push([m.index + 1, m.index + 1 + crudo.length, nuevo, crudo]);
  }
  return cambios;
}

let archivosCambiados = 0;
let textosCambiados = 0;
const omitidas = [];
const vistos = new Set();
const rutas = [
  ...CARPETAS.flatMap((c) => [...archivos(join(RAIZ, c))].filter((p) => EXTENSIONES.has(extname(p)))),
  ...HTML.flatMap((c) => [...archivos(join(RAIZ, c))].filter((p) => extname(p) === '.html')),
];
for (const abs of rutas) {
  const rel = relative(RAIZ, abs).split('\\').join('/');
  if (vistos.has(rel) || ARCHIVOS_EXCLUIDOS.has(rel) || rel.startsWith('scripts/voseo/')) continue;
  vistos.add(rel);
  rutaActual = rel;
  const src = readFileSync(abs, 'utf8');
  if (!/[áéíóúñ]|\b(tienes|puedes|quieres|eres|has|ti)\b/i.test(src) && !/\b[Bb]onos?\b/.test(src) && !(esWebPublica(rel) && /\b(bono|plaza)s?\b/i.test(src)) && !/alumna|socia|clienta|instructora|profesora|propietaria/i.test(src) && !/\bNIF\b/.test(src)) continue;
  const cambios = extname(abs) === '.html' ? cambiosEnHtml(src) : cambiosEnCodigo(rel, src, omitidas);
  if (!cambios.length) continue;
  archivosCambiados++;
  textosCambiados += cambios.length;
  if (ver) for (const [, , nuevo, crudo] of cambios) console.log(`${rel}\n  - ${crudo.trim().slice(0, 300)}\n  + ${nuevo.trim().slice(0, 300)}`);
  if (soloRevisar) {
    if (!ver) console.log(`${rel}: ${cambios.length} texto(s) en tuteo`);
    continue;
  }
  let out = src;
  for (const [ini, fin, nuevo] of cambios.sort((a, b) => b[0] - a[0])) out = out.slice(0, ini) + nuevo + out.slice(fin);
  writeFileSync(abs, out);
}

if (omitidas.length && (ver || process.argv.includes('--omitidas'))) {
  console.log(`\nSin tocar por estar también en supabase/migrations (${omitidas.length}):`);
  for (const o of omitidas) console.log(`  ${o}`);
}
if (restosVosotros.length) {
  console.log(`\nQuedan formas de «vosotros» sin regla (sumalas a scripts/voseo/vosotros.mjs):`);
  for (const r of restosVosotros) console.log(`  ${r}`);
}
const resumen = `${textosCambiados} texto(s) en ${archivosCambiados} archivo(s)`;
if (soloRevisar) {
  console.log(textosCambiados ? `Falta pasar al voseo: ${resumen}. Corré: node scripts/voseo/aplicar-voseo.mjs` : 'Todo en voseo.');
  process.exit(textosCambiados ? 1 : 0);
}
console.log(textosCambiados ? `Pasados al voseo: ${resumen}.` : 'Nada que cambiar: todo en voseo.');
