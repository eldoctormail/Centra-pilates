// Convierte un texto en español de España (tuteo) a español rioplatense
// (voseo): «Si tienes dudas, escríbenos» → «Si tenés dudas, escribinos».
//
// Lo usa scripts/voseo/aplicar-voseo.mjs sobre los TEXTOS del código (cadenas
// y texto JSX), nunca sobre nombres de código. Está separado para poder
// probarlo solo: node --test scripts/voseo/convertir.test.mjs
//
// Criterio: cambiar solo lo que no tiene dos lecturas. El presente de «tú»
// (tienes, puedes, quieres) y el imperativo con pronombre y tilde (escríbenos,
// pídele) siempre son de segunda persona. El imperativo suelto («Elige»,
// «Revisa») se parece a la tercera persona («la alumna elige»), así que solo se
// cambia al empezar la frase o encadenado a otro imperativo ya cambiado
// («Ve a Ajustes y elige…»). El subjuntivo («cuando quieras», «no te olvides»)
// se deja: en el Río de la Plata se escribe igual.

// ─── Utilidades ────────────────────────────────────────────────────────────

import { citaATurno } from './turnos.mjs';
import { vosotrosAUstedes } from './vosotros.mjs';

const L = '\\p{L}\\p{N}_';
// Antes de una palabra no puede haber letra ni guion/barra (claves como
// `nombre-cogido` o rutas no se tocan); después, tampoco letra ni guion.
const ANTES = `(?<![${L}\\-/@#])`;
const DESPUES = `(?![${L}\\-/])`;

const SIN_TILDE = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U' };
const CON_TILDE = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' };

export const esMayusculas = (s) => s.length > 1 && s === s.toUpperCase() && s !== s.toLowerCase();

export const quitarTildes = (s) => s.replace(/[áéíóúÁÉÍÓÚ]/g, (c) => SIN_TILDE[c]);

/** Copia el uso de mayúsculas de `orig` en `nuevo` (todo mayúsculas, inicial o nada). */
export function conCaso(orig, nuevo) {
  if (orig.length > 1 && orig === orig.toUpperCase() && orig !== orig.toLowerCase()) return nuevo.toUpperCase();
  if (orig[0] !== orig[0].toLowerCase()) return nuevo[0].toUpperCase() + nuevo.slice(1);
  return nuevo;
}

function tildarUltimaVocal(s) {
  for (let i = s.length - 1; i >= 0; i--) {
    if (CON_TILDE[s[i]]) return s.slice(0, i) + CON_TILDE[s[i]] + s.slice(i + 1);
  }
  return s;
}

// Diccionario sin prototipo: «constructor» o «toString» no son palabras del español.
const dic = (o) => Object.assign(Object.create(null), o);

// ─── 1. Presente de «tú» → «vos» (siempre de segunda persona) ──────────────

// Lista explícita: muchas formas de -ar cambian de raíz (recuerdas → recordás)
// y las de -er/-ir no se distinguen por la forma (debes/debés, vives/vivís).
const PRESENTE = dic({
  // ser, tener, poder… (las más frecuentes)
  eres: 'sos', tienes: 'tenés', puedes: 'podés', quieres: 'querés', sabes: 'sabés',
  vienes: 'venís', haces: 'hacés', dices: 'decís', pones: 'ponés', debes: 'debés',
  sueles: 'solés', traes: 'traés', oyes: 'oís',
  // -ar
  necesitas: 'necesitás', pasas: 'pasás', cobras: 'cobrás', pagas: 'pagás', cambias: 'cambiás',
  apruebas: 'aprobás', usas: 'usás', dejas: 'dejás', cancelas: 'cancelás', presentas: 'presentás',
  llevas: 'llevás', mandas: 'mandás', buscas: 'buscás', trabajas: 'trabajás', aceptas: 'aceptás',
  exportas: 'exportás', confirmas: 'confirmás', cierras: 'cerrás', quitas: 'quitás', publicas: 'publicás',
  atascas: 'atascás', empiezas: 'empezás', comienzas: 'comenzás', guardas: 'guardás', gestionas: 'gestionás',
  encuentras: 'encontrás', configuras: 'configurás', renuevas: 'renovás', entras: 'entrás', conectas: 'conectás',
  ingresas: 'ingresás', recuerdas: 'recordás', tocas: 'tocás', contratas: 'contratás', miras: 'mirás',
  acabas: 'acabás', hablas: 'hablás', preparas: 'preparás', llegas: 'llegás', importas: 'importás',
  asignas: 'asignás', rechazas: 'rechazás', quedas: 'quedás', apagas: 'apagás', organizas: 'organizás',
  ahorras: 'ahorrás', rellenas: 'rellenás', avisas: 'avisás', declaras: 'declarás', autorizas: 'autorizás',
  generas: 'generás', dedicas: 'dedicás', contestas: 'contestás', montas: 'montás', anotas: 'anotás',
  tecleas: 'tecleás', regalas: 'regalás', envías: 'enviás', superas: 'superás', perdonas: 'perdonás',
  editas: 'editás', afinas: 'afinás', equivocas: 'equivocás', retiras: 'retirás', intentas: 'intentás',
  acercas: 'acercás', borras: 'borrás', revisas: 'revisás', saltas: 'saltás', combinas: 'combinás',
  conservas: 'conservás', anuncias: 'anunciás', descuentas: 'descontás', piensas: 'pensás', redactas: 'redactás',
  gastas: 'gastás', tributas: 'tributás', aportas: 'aportás', consideras: 'considerás', olvidas: 'olvidás',
  esperas: 'esperás', creas: 'creás', llamas: 'llamás', activas: 'activás', ganas: 'ganás',
  añades: 'agregás', apuntas: 'anotás', pulsas: 'tocás', seleccionas: 'seleccionás', marcas: 'marcás',
  reservas: 'reservás', compras: 'comprás', consultas: 'consultás', preguntas: 'preguntás', cuentas: 'contás',
  programas: 'programás', pausas: 'pausás', completas: 'completás', copias: 'copiás', entregas: 'entregás',
  pruebas: 'probás', muestras: 'mostrás', bajas: 'bajás', visitas: 'visitás', notas: 'notás',
  sumas: 'sumás', cargas: 'cargás', dudas: 'dudás', pegas: 'pegás', faltas: 'faltás', juegas: 'jugás',
  vendas: null, // (subjuntivo de vender: no se toca)
  sientas: null,
  invitas: 'invitás', eliminas: 'eliminás', cuidas: 'cuidás', facturas: 'facturás', registras: 'registrás',
  calculas: 'calculás', practicas: 'practicás', enseñas: 'enseñás', imparte: null,
  arrastras: 'arrastrás', subrayas: 'subrayás', escaneas: 'escaneás', actualizas: 'actualizás',
  activaste: null,
  fijas: null,
  // -er
  vendes: 'vendés', pierdes: 'perdés', vuelves: 'volvés', devuelves: 'devolvés', ofreces: 'ofrecés',
  conoces: 'conocés', mueves: 'movés', deshaces: 'deshacés', mantienes: 'mantenés', concedes: 'concedés',
  cedes: 'cedés', apareces: 'aparecés', reconoces: 'reconocés', enciendes: 'encendés', entiendes: 'entendés',
  lees: 'leés', respondes: 'respondés', aprendes: 'aprendés', dependes: 'dependés', obtienes: 'obtenés',
  propones: 'proponés', atiendes: 'atendés', proteges: 'protegés', escoges: 'escogés', recoges: 'recogés',
  coges: 'tomás', rompes: 'rompés', metes: 'metés', comes: 'comés', corres: 'corrés', temes: 'temés',
  extiendes: 'extendés', dispones: 'disponés', supones: 'suponés', detienes: 'detenés', retienes: 'retenés',
  contienes: 'contenés', creces: 'crecés', agradeces: 'agradecés', estableces: 'establecés', mereces: 'merecés',
  // -ir
  prefieres: 'preferís', eliges: 'elegís', abres: 'abrís', sigues: 'seguís', escribes: 'escribís',
  subes: 'subís', decides: 'decidís', defines: 'definís', pides: 'pedís', emites: 'emitís',
  recibes: 'recibís', compartes: 'compartís', cubres: 'cubrís', corriges: 'corregís', repites: 'repetís',
  insistes: 'insistís', exiges: 'exigís', inviertes: 'invertís', construyes: 'construís', deduces: 'deducís',
  diriges: 'dirigís', permites: 'permitís', repartes: 'repartís', cumples: 'cumplís', sientes: 'sentís',
  consigues: 'conseguís', sugieres: 'sugerís', requieres: 'requerís', incluyes: 'incluís', vives: 'vivís',
  asistes: 'asistís', omites: 'omitís', divides: 'dividís', describes: 'describís', imprimes: 'imprimís',
  unes: 'unís', sirves: 'servís', mides: 'medís', conviertes: 'convertís', refieres: 'referís',
  duermes: 'dormís', descubres: 'descubrís', resumes: 'resumís', admites: 'admitís', distribuyes: 'distribuís',
  sustituyes: 'sustituís', produces: 'producís', introduces: 'introducís', reduces: 'reducís', traduces: 'traducís',
  consumes: 'consumís', asumes: 'asumís', transfieres: 'transferís', adviertes: 'advertís', vistes: null,
});

// Formas que también son sustantivo o adjetivo («tus reservas», «clases activas»):
// solo se cambian detrás de algo que obliga a leerlas como verbo.
const PRESENTE_CON_CONTEXTO = new Set([
  'reservas', 'marcas', 'bajas', 'notas', 'consultas', 'preguntas', 'cuentas', 'compras', 'programas',
  'activas', 'completas', 'copias', 'pausas', 'cargas', 'faltas', 'entregas', 'pruebas', 'muestras',
  'visitas', 'sumas', 'dudas', 'pegas', 'ganas', 'facturas', 'llamas', 'esperas', 'creas',
]);
// Sin «las»/«los» (artículo: «las reservas») ni «solo»/«también» («solo reservas confirmadas»).
const CONTEXTO_VERBO = 'tú|si|no|ya|cuando|lo|la|le|les|me|te|nos|nunca|aún|todavía|que';

// ─── 2. «has» + participio → pretérito («¿Has olvidado…?» → «¿Olvidaste…?») ─

const PARTICIPIO_IRREGULAR = dic({
  hecho: 'hiciste', dicho: 'dijiste', puesto: 'pusiste', visto: 'viste', vuelto: 'volviste',
  devuelto: 'devolviste', escrito: 'escribiste', abierto: 'abriste', roto: 'rompiste', cubierto: 'cubriste',
  descubierto: 'descubriste', resuelto: 'resolviste', propuesto: 'propusiste', deshecho: 'deshiciste',
  impreso: 'imprimiste', inscrito: 'inscribiste', dispuesto: 'dispusiste', compuesto: 'compusiste',
  dado: 'diste', estado: 'estuviste', sido: 'fuiste', ido: 'fuiste', tenido: 'tuviste', podido: 'pudiste',
  querido: 'quisiste', venido: 'viniste', traído: 'trajiste', sabido: 'supiste', andado: 'anduviste',
  conducido: 'condujiste', producido: 'produjiste', traducido: 'tradujiste', introducido: 'introdujiste',
  reducido: 'redujiste', deducido: 'dedujiste', obtenido: 'obtuviste', mantenido: 'mantuviste',
  contenido: 'contuviste', detenido: 'detuviste', retenido: 'retuviste', cogido: 'tomaste',
  añadido: 'agregaste', apuntado: 'anotaste', pulsado: 'tocaste', convenido: 'conviniste',
});

function preterito(participio) {
  const p = participio.toLowerCase();
  if (PARTICIPIO_IRREGULAR[p]) return PARTICIPIO_IRREGULAR[p];
  if (/ído$/.test(p)) return p.replace(/ído$/, 'íste'); // leído → leíste
  if (/ado$/.test(p) && p.length > 4) return p.replace(/ado$/, 'aste');
  if (/ido$/.test(p) && p.length > 4) return p.replace(/ido$/, 'iste');
  return null;
}

// ─── 3. Imperativo con pronombre y tilde («Escríbenos» → «Escribinos») ──────

// Raíz del imperativo de «tú» (sin tilde) → raíz del de «vos» (sin la tilde final).
// Lo que no está aquí: -a se queda igual (regular de -ar) y -e se queda igual
// (regular de -er), salvo los verbos de -ir de IR_REGULARES.
const RAIZ_VOS = dic({
  // cambian de raíz, -ar
  cuenta: 'conta', prueba: 'proba', comprueba: 'comproba', recuerda: 'recorda', renueva: 'renova', muestra: 'mostra',
  encuentra: 'encontra', piensa: 'pensa', cierra: 'cerra', empieza: 'empeza', suelta: 'solta',
  comienza: 'comenza', juega: 'juga', siembra: 'sembra', aprueba: 'aproba', acuesta: 'acosta',
  despierta: 'desperta', calienta: 'calenta', sienta: 'senta', descuenta: 'desconta', demuestra: 'demostra',
  apuesta: 'aposta', recomienda: 'recomenda', atraviesa: 'atravesa', riega: 'rega', niega: 'nega',
  confiesa: 'confesa', cuelga: 'colga', suena: 'sona', acuerda: 'acorda', reanuda: 'reanuda',
  // cambian de raíz, -er
  mueve: 'move', vuelve: 'volve', devuelve: 'devolve', resuelve: 'resolve', enciende: 'encende',
  entiende: 'entende', envuelve: 'envolve', pierde: 'perde', defiende: 'defende', extiende: 'extende',
  atiende: 'atende', promueve: 'promove',
  // cambian de raíz, -ir
  pide: 'pedi', sigue: 'segui', elige: 'elegi', corrige: 'corregi', repite: 'repeti', sirve: 'servi',
  mide: 'medi', consigue: 'consegui', despide: 'despedi', impide: 'impedi', compite: 'competi',
  prefiere: 'preferi', siente: 'senti', sugiere: 'sugeri', advierte: 'adverti', invierte: 'inverti',
  convierte: 'converti', divierte: 'diverti', requiere: 'requeri', refiere: 'referi', transfiere: 'transferi',
  duerme: 'dormi', rie: 'rei', sonrie: 'sonrei', viste: 'vesti',
  // irregulares (sin tilde en «tú»: ponle, dile, hazlo)
  pon: 'pone', haz: 'hace', ten: 'tene', di: 'deci', propon: 'propone', manten: 'mantene',
  obten: 'obtene', deshaz: 'deshace', oye: 'oi',
  // palabras de España → de acá
  añade: 'agrega', apunta: 'anota', pulsa: 'toca', coge: 'toma', recoge: 'recoge',
});
const IRREGULARES_SIN_TILDE = new Set(['pon', 'haz', 'ten', 'di', 'propon', 'manten', 'obten', 'deshaz']);

const IR_REGULARES = new Set([
  'escribe', 'describe', 'inscribe', 'sobrescribe', 'abre', 'sube', 'decide', 'imprime', 'omite', 'permite',
  'comparte', 'divide', 'recibe', 'define', 'reparte', 'emite', 'admite', 'transmite', 'remite', 'cumple',
  'insiste', 'asiste', 'vive', 'une', 'reune', 'cubre', 'descubre', 'discute', 'consume', 'asume', 'exige',
  'dirige', 'distingue', 'acude', 'suprime', 'construye', 'incluye', 'excluye', 'sustituye', 'distribuye',
  'concluye', 'introduce', 'reduce', 'traduce', 'produce', 'conduce', 'deduce', 'reproduce', 'resume',
  'sacude', 'aplaude', 'persuade', 'interrumpe', 'reescribe', 'prescribe', 'suscribe', 'adhiere',
]);

// Palabras que parecen imperativo + pronombre y no lo son.
const NO_IMPERATIVO = new Set([
  'cuales', 'cuantos', 'cuantas', 'angeles', 'cuantas', 'caracteres',
  'huerfanos', 'petalos', 'pixeles', 'anomala', 'anomalas', 'anomalo', 'anomalos', 'complete', 'completelos',
  'esdrujula', 'esdrujulas', 'maxima', 'minima', 'ultima', 'ultimas', 'proxima', 'proximas', 'pagina',
  'paginas', 'lagrima', 'lagrimas', 'camara', 'camaras', 'mascara', 'mascaras', 'formula', 'formulas',
]);

// Pronombres pospuestos: primero los dobles (se+lo, me+la…), luego los simples.
const CLITICOS_DOBLES = ['selo', 'sela', 'selos', 'selas', 'melo', 'mela', 'melos', 'melas', 'telo', 'tela',
  'telos', 'telas', 'noslo', 'nosla', 'noslos', 'noslas'];
const CLITICOS_SIMPLES = ['nos', 'les', 'los', 'las', 'me', 'te', 'se', 'le', 'lo', 'la'];

/** «Escríbenos» → «Escribinos». Devuelve null si la palabra no es un imperativo de «tú» con pronombre. */
export function imperativoConPronombre(palabra) {
  if (esMayusculas(palabra)) return null; // CÓDIGOS_EN_MAYÚSCULAS y avisos gritados: no
  const w = palabra.toLowerCase();
  for (const [lista, dobles] of [[CLITICOS_DOBLES, true], [CLITICOS_SIMPLES, false]]) {
    for (const c of lista) {
      if (!w.endsWith(c)) continue;
      const base = w.slice(0, -c.length);
      const d = quitarTildes(base);
      if (d.length < 2 && d !== 'di') continue;
      if (/r$/.test(d) || /ndo$/.test(d)) return null; // infinitivo o gerundio: igual en voseo
      if (dobles && /[áéí]$/.test(base)) return null; // ya en voseo (pedíselo) o igual (dásela)
      if (NO_IMPERATIVO.has(quitarTildes(w)) || NO_IMPERATIVO.has(d)) return null;
      const conTilde = base !== d;
      if (!conTilde && !IRREGULARES_SIN_TILDE.has(d)) continue; // «Dale», «Ponle»… solo los irregulares
      if (conTilde && (base.match(/[áéíóú]/g) || []).length !== 1) continue;
      let raiz;
      if (RAIZ_VOS[d]) raiz = RAIZ_VOS[d];
      else if (/a$/.test(d)) raiz = d;
      else if (/uye$/.test(d)) raiz = d.slice(0, -2) + 'i'; // incluye → inclui
      else if (/e$/.test(d)) raiz = IR_REGULARES.has(d) ? d.slice(0, -1) + 'i' : d;
      else continue;
      // Con un pronombre, la palabra queda llana y sin tilde (escribinos);
      // con dos, esdrújula (pedíselo).
      const nuevo = (dobles ? tildarUltimaVocal(raiz) : raiz) + c;
      return conCaso(palabra, nuevo);
    }
  }
  return null;
}

// ─── 4. Imperativo suelto al empezar la frase («Elige» → «Elegí») ───────────

// tú → vos. `si`: la palabra siguiente tiene que encajar; `no`: no puede ser esta.
// Los que se confunden con un sustantivo («Reserva confirmada») o con la tercera
// persona («Vuelve a estar disponible») llevan su condición.
const IMPERATIVOS = dic({
  elige: 'elegí', escribe: 'escribí', revisa: 'revisá', mira: 'mirá', comprueba: 'comprobá',
  recarga: 'recargá', crea: 'creá', entra: 'entrá', abre: 'abrí', pide: 'pedí', usa: 'usá',
  añade: 'agregá', pulsa: 'tocá', busca: 'buscá', trae: 'traé', cobra: 'cobrá', indica: 'indicá',
  confirma: 'confirmá', inicia: 'iniciá', publica: 'publicá', habla: 'hablá', avisa: 'avisá',
  conecta: 'conectá', sube: 'subí', toca: 'tocá', calcula: 'calculá', decide: 'decidí', pega: 'pegá',
  paga: 'pagá', comparte: 'compartí', encuentra: 'encontrá', configura: 'configurá', selecciona: 'seleccioná',
  arrastra: 'arrastrá', guarda: 'guardá', invita: 'invitá', repite: 'repetí', cierra: 'cerrá',
  corrige: 'corregí', genera: 'generá', filtra: 'filtrá', exporta: 'exportá', vende: 'vendé',
  prepara: 'prepará', verifica: 'verificá', acepta: 'aceptá', instala: 'instalá', contacta: 'contactá',
  saca: 'sacá', explora: 'explorá', actualiza: 'actualizá', evita: 'evitá', conoce: 'conocé',
  asigna: 'asigná', gestiona: 'gestioná', desliza: 'deslizá', menciona: 'mencioná', enciende: 'encendé',
  lee: 'leé', registra: 'registrá', personaliza: 'personalizá', renueva: 'renová', divide: 'dividí',
  separa: 'separá', recuerda: 'recordá', escanea: 'escaneá', ajusta: 'ajustá', aprende: 'aprendé',
  manda: 'mandá', descubre: 'descubrí', retoma: 'retomá', define: 'definí', compara: 'compará',
  ordena: 'ordená', agrupa: 'agrupá', quita: 'quitá', explica: 'explicá', controla: 'controlá',
  reintenta: 'reintentá', describe: 'describí', envía: 'enviá', solicita: 'solicitá', canjea: 'canjeá',
  reactiva: 'reactivá', ignora: 'ignorá', anota: 'anotá', mueve: 'mové', apunta: 'apuntá', monta: 'montá',
  responde: 'respondé', llama: 'llamá', valora: 'valorá', imprime: 'imprimí', escoge: 'escogé',
  rellena: 'rellená', edita: 'editá', elimina: 'eliminá', borra: 'borrá', aplica: 'aplicá', apaga: 'apagá',
  activa: 'activá', marca: 'marcá', prueba: 'probá', copia: 'copiá', cuenta: 'contá', pregunta: 'preguntá',
  reserva: 'reservá', espera: 'esperá', cancela: 'cancelá', cambia: 'cambiá', completa: 'completá',
  descarga: 'descargá', recibe: 'recibí', importa: 'importá', vuelve: 'volvé', sigue: 'seguí',
  empieza: 'empezá', comienza: 'comenzá', deja: 'dejá', visita: 'visitá', suma: 'sumá', recupera: 'recuperá',
  intenta: 'intentá', piensa: 'pensá', libera: 'liberá', desactiva: 'desactivá', vuelca: null, fíjate: 'fijate', asegúrate: 'asegurate', abona: 'aboná',
  ofrece: 'ofrecé', organiza: 'organizá', planifica: 'planificá', programa: 'programá', limita: 'limitá',
  da: null, // «Da» = «Dale»: se deja
  pon: 'poné', haz: 'hacé', ten: 'tené', sal: 'salí', ven: 'vení', ve: 'andá',
});

const NO_TERCERA = /^(?:(?:su|sus|sola|solas|mucho|bien|mal)(?![\p{L}])|el día|a las|en \d|[·(:])/u;
const SIGUIENTE = dic({
  reserva: { si: /^(tu|tus|la|las|una|un|en|con|online|desde|ya|ahora|aquí|aqui|acá|plaza|lugar|clase|hoy|sin)(?![\p{L}])/u },
  prueba: { si: /^(con|otro|otra|otros|otras|de nuevo|desde|el|la|los|las|a|sin|gratis|ahora|hoy|también|tu|tus|una|un|esto|eso)(?![\p{L}])/u },
  copia: { si: /^(el|la|los|las|este|esta|cada|tus|tu|y|aquí|aqui|acá|ese|esa)(?![\p{L}])/u },
  cuenta: { si: /^(qué|lo que|tu|tus|cómo|cuántas|cuántos|con quién)(?![\p{L}])/u },
  pregunta: { si: /^(si|a|al|cuál|cuáles|por|en qué|otro|otra|con quién|cómo|eso|de qué|el|la|antes|siempre|qué|cuándo|dónde|primero|también)(?![\p{L}])/u },
  espera: { si: /^(a|al|unos|unas|un|una|tu|y|aquí|aqui|acá|mientras|hasta|que)(?![\p{L}])/u },
  activa: { si: /^(tu|tus|los|las|la|el|«|esta|este|una|un|Centra|ahora|aquí|aqui|acá|primero|antes|solo)(?![\p{L}])/u },
  marca: { si: /^(«|al|los|la|las|el|saltar|cuándo|solo|alguna|primero|una|un|quién|todo|que|cada|como|tu|tus|esta|este)(?![\p{L}])/u },
  visita: { si: /^(nuestra|nuestro|tu|la|el|nuestras|nuestros)(?![\p{L}])/u },
  descarga: { si: /^(gratis|la|los|el|las|tu|tus|nuestra|nuestro|aquí|aqui|acá|ahora|y)(?![\p{L}])/u },
  recibe: { si: /^(tu|tus|avisos|cada|en|un|una|las|los)(?![\p{L}])/u },
  importa: { si: /^(antes|sus|las|los|el|la|tus|tu|bonos|alumnos|alumnas|clientas|clientes|ahora|desde|primero)(?![\p{L}])/u },
  vuelve: { si: /^(a|al|mañana|el lunes|la semana|dentro|más|en un|en unos|luego|después|atrás|aquí|aqui|acá)(?![\p{L}])/u, no: /^a estar(?![\p{L}])|^a ser(?![\p{L}])|^a haber(?![\p{L}])|^a tener(?![\p{L}])|^a aparecer(?![\p{L}])|^a quedar(?![\p{L}])|^a deber(?![\p{L}])|^a estar disponible/u },
  sigue: { si: /^(por|leyendo|los pasos|las instrucciones|justo|donde|con tu|con la|con el|así|aquí|aqui|acá|explorando|adelante)(?![\p{L}])/u },
  empieza: { si: /^(gratis|hoy|ya|ahora|una|un|de nuevo|por|a trabajar|a usar|a cobrar|a vender|capturando|sin|con tu|con las|con los|con una|con un|aquí|aqui|acá|tu|tus|creando|probando|importando)(?![\p{L}])/u },
  comienza: { si: /^(gratis|hoy|ya|ahora|una|un|de nuevo|por|a |sin|con tu|aquí|aqui|acá|tu|tus)(?![\p{L}])/u },
  deja: { no: /^de(?![\p{L}])|^que(?![\p{L}])/u },
  cancela: { no: /^hasta el último momento/u, si: /^(gratis|cuando|una|la|el|con|dentro|fuera|hasta|y|tu|tus|esta|este|aquí|aqui|acá|desde tu|online)(?![\p{L}])/u },
  cambia: { si: /^(lo|la|el|los|las|una|un|de|cada|sin|cómo|quién|solo|tu|tus|a|al|esta|este|aquí|aqui|acá|cuando|entre|primero)(?![\p{L}])/u },
  completa: { si: /^(tus|tu|el|la|los|las|este|esta|primero|aquí|aqui|acá|ahora|y)(?![\p{L}])/u },
  suma: { si: /^(tus|tu|a|al|también|una|un|otra|otro|más)(?![\p{L}])/u },
  recupera: { si: /^(tu|tus|la|el|las|los|clientes|clientas|alumnas|ahora)(?![\p{L}])/u },
  programa: { si: /^(tus|tu|las|los|el|la|una|un|cada)(?![\p{L}])/u },
  crea: { no: /^(una cuenta automáticamente|automáticamente)/ },
  intenta: { si: /^(de nuevo|otra|otro|con|más|primero|entrar|volver|recargar|abrir|usar|cerrar)(?![\p{L}])/u },
  ve: { si: /^a(?![\p{L}])|^al(?![\p{L}])/u },
  ten: { si: /^en cuenta(?![\p{L}])|^a mano(?![\p{L}])|^cuidado(?![\p{L}])|^presente(?![\p{L}])/u },
  sal: { si: /^de(?![\p{L}])|^y(?![\p{L}])/u },
  ven: { si: /^a(?![\p{L}])|^al(?![\p{L}])/u },
  pon: { si: /^(tu|tus|el|la|los|las|un|una|aquí|aqui|acá|en|a|al|el|nombre|precio|primero)(?![\p{L}])/u },
  haz: { si: /^(clic|click|tu|tus|el|la|los|las|un|una|lo|una|que|cuenta|scroll)(?![\p{L}])/u },
  lee: { si: /^(el|la|los|las|tu|tus|esto|este|esta|primero|con|antes|bien)(?![\p{L}])/u },
  llama: { si: /^(a|al|ahora|hoy|tú|antes)(?![\p{L}])/u },
  toca: { no: /^(a|al|la|el|repetir|esperar)(?![\p{L}])/u },
  responde: { no: /^(SIEMPRE|SOLO|siempre|solo|con|en)(?![\p{L}])/u },
});

// Los que se cambian también en minúscula, detrás de una coma o «y» cuando la
// frase ya tiene un imperativo, o tras «Si…,»: son los que casi nunca son de
// tercera persona en estos textos.
const IMPERATIVOS_SEGUROS = new Set([
  'revisa', 'comprueba', 'recarga', 'pulsa', 'elige', 'escribe', 'mira', 'pide', 'contacta', 'añade',
  'configura', 'selecciona', 'vuelve', 'prueba', 'espera', 'copia', 'pega', 'descarga', 'confirma',
  'busca', 'inicia', 'reintenta', 'intenta', 'fíjate', 'asegúrate', 've', 'ten', 'haz', 'pon', 'toca',
  'cambia', 'activa', 'marca', 'guarda', 'sube', 'conecta', 'cierra', 'avisa', 'indica', 'quita',
  'libera', 'decide', 'elimina', 'borra', 'edita', 'apaga', 'desactiva', 'comprueba',
]);

/** El imperativo de «vos» que corresponde a `palabra` delante de `siguiente`, o null. */
function imperativoSuelto(palabra, siguiente, { enCadena = false } = {}) {
  if (esMayusculas(palabra)) return null;
  const w = palabra.toLowerCase();
  if (!IMPERATIVOS[w]) return null;
  const vos = IMPERATIVOS[w];
  if (!vos) return null;
  const sig = (siguiente || '').trimStart();
  if (w === 'pulsa' && /^(Enter|Intro|Espacio|Esc|Escape|la tecla|las teclas|⌘|Ctrl|Mayús|Tab)(?![\p{L}])/u.test(sig)) return conCaso(palabra, 'presioná');
  const regla = SIGUIENTE[w];
  if (regla?.si && !regla.si.test(sig)) return null;
  if (regla?.no && regla.no.test(sig)) return null;
  // «Elegí sus clases» dentro de una frase ya en imperativo sí; al principio, «Recupera su clase» es tercera persona.
  if (!regla?.si && !enCadena && NO_TERCERA.test(sig)) return null;
  if (!sig || /^[.!?…]/.test(sig)) {
    // Suelto al final («Reserva.», «Espera…»): solo los que no son sustantivo.
    if (['reserva', 'prueba', 'copia', 'cuenta', 'pregunta', 'espera', 'activa', 'marca', 'visita', 'descarga',
      'programa', 'suma', 'completa', 'cancela', 've', 'ten', 'sal', 'ven', 'pon', 'haz', 'toca', 'lee'].includes(w)) return null;
  }
  return conCaso(palabra, vos);
}

// ─── 5. Vocabulario de España → de acá ──────────────────────────────────────

const VOCABULARIO = [
  // móvil (el aparato) → celular. «menú móvil», «app móvil» (adjetivo) se quedan.
  [/(?<=\b(?:el|El|su|Su|tu|Tu|del|Del|al|Al|un|Un|este|Este|ese|Ese|cualquier|Cualquier|mi|Mi|nuevo|otro|propio|segundo) )móvil(?![\p{L}])/gu, 'celular'],
  [/(?<=\b(?:los|Los|sus|Sus|tus|Tus|dos|varios|unos|otros|en|En|de|De|y) )móviles(?![\p{L}])/gu, 'celulares'],
  [/(?<![\p{L}])(en|En) móvil(?![\p{L}])/gu, '$1 el celular'],
  [/(?<![\p{L}])(para|Para|de|De|y|Y|a|o|u) móvil(?![\p{L}])/gu, (m, p) => `${p === 'u' ? 'o' : p === 'a' ? 'al' : p} celular`],
  [/(?<![\p{L}])teléfono móvil(?![\p{L}])/gu, 'celular'],
  [/(?<![\p{L}])Teléfono móvil(?![\p{L}])/gu, 'Celular'],
  [/(?<![\p{L}])(Ordenadores)(?![\p{L}])/gu, 'Computadoras'],
  [/(?<![\p{L}])(los|Los|sus|tus|unos) ordenadores(?![\p{L}])/gu, (m, a) => `${({ los: 'las', Los: 'Las', unos: 'unas' })[a] || a} computadoras`],
  [/(?<![\p{L}])ordenadores(?![\p{L}])/gu, 'computadoras'],
  [/(?<![\p{L}])(el|El|un|Un|del|al|u) ordenador(?![\p{L}])/gu, (m, a) => `${({ el: 'la', El: 'La', un: 'una', Un: 'Una', del: 'de la', al: 'a la', u: 'o' })[a]} computadora`],
  [/(?<![\p{L}])ordenador(?![\p{L}])/gu, 'computadora'],
  [/(?<![\p{L}])Ordenador(?![\p{L}])/gu, 'Computadora'],
  [/(?<![\p{L}])fichero(s?)(?![\p{L}])/gu, 'archivo$1'],
  [/(?<![\p{L}])Fichero(s?)(?![\p{L}])/gu, 'Archivo$1'],
  [/(?<![\p{L}])(el|El|un|del|al|con el) ratón(?![\p{L}])/gu, '$1 mouse'],
  // coger → tomar (en el Río de la Plata «coger» es una grosería)
  [/(?<![\p{L}\-])([Cc])og(er|erlo|erla|erlos|erlas|erle|e|en|ió|ieron|ido|ida|idos|idas|iendo|ía|ían|es)(?![\p{L}\-])/gu,
    (m, c, t) => `${c === 'C' ? 'T' : 't'}om${({ er: 'ar', erlo: 'arlo', erla: 'arla', erlos: 'arlos', erlas: 'arlas', erle: 'arle', e: 'a', en: 'an', ió: 'ó', ieron: 'aron', ido: 'ado', ida: 'ada', idos: 'ados', idas: 'adas', iendo: 'ando', ía: 'aba', ían: 'aban', es: 'ás' })[t]}`],
  // añadir → agregar (el imperativo ya se trató arriba)
  [/(?<![\p{L}\-])([Aa])ñad(ir|irlo|irla|irlos|irlas|irle|irles|irte|irse|e|en|ió|ieron|ido|ida|idos|idas|iendo|imos|irá|irán|iría|irían|a|as|an|amos|í)(?![\p{L}\-])/gu,
    (m, a, t) => `${a === 'A' ? 'A' : 'a'}greg${({ ir: 'ar', irlo: 'arlo', irla: 'arla', irlos: 'arlos', irlas: 'arlas', irle: 'arle', irles: 'arles', irte: 'arte', irse: 'arse', e: 'a', en: 'an', ió: 'ó', ieron: 'aron', ido: 'ado', ida: 'ada', idos: 'ados', idas: 'adas', iendo: 'ando', imos: 'amos', irá: 'ará', irán: 'arán', iría: 'aría', irían: 'arían', a: 'ue', as: 'ues', an: 'uen', amos: 'uemos', í: 'ué' })[t]}`],
  [/(?<![\p{L}\-])Añádelo(?![\p{L}])/gu, 'Agregalo'],
  // pulsar → tocar (con una tecla, «presionar»)
  [/(?<![\p{L}\-])([Pp])uls(a|ar|ando) (Enter|Intro|Espacio|Esc|Escape|la tecla|las teclas|⌘|Ctrl|Mayús|Tab)/gu,
    (m, p, t, k) => `${p === 'P' ? 'P' : 'p'}resion${t} ${k}`],
  [/(?<![\p{L}\-])([Pp])uls(ar|arlo|arla|arlos|arlas|ó|ado|ada|ados|adas|ando|aste|aron|able|ables|ará|aría|en|amos)(?![\p{L}\-])/gu,
    (m, p, t) => `${p === 'P' ? 'T' : 't'}oc${({ ar: 'ar', arlo: 'arlo', arla: 'arla', arlos: 'arlos', arlas: 'arlas', ó: 'ó', ado: 'ado', ada: 'ada', ados: 'ados', adas: 'adas', ando: 'ando', aste: 'aste', aron: 'aron', able: 'able', ables: 'ables', ará: 'ará', aría: 'aría', en: 'an', amos: 'amos' })[t]}`],
  [/(?<![\p{L}\-])pulsa(?![\p{L}\-])/gu, 'toca'],
  // apuntar(se) a una clase → anotar(se). «apunta a» (= señala a) se queda.
  [/(?<![\p{L}\-])([Aa])punt(arse|arte|arme|arla|arlas|arlo|arlos|arle|arles|ada|adas|ado|ados|ando|ándose|ándote|ar|é|ó|amos|aron)(?![\p{L}\-])/gu,
    (m, a, t) => `${a === 'A' ? 'A' : 'a'}not${t}`],
  // aquí → acá
  [/(?<![\p{L}])aquí(?![\p{L}])/gu, 'acá'],
  [/(?<![\p{L}])Aquí(?![\p{L}])/gu, 'Acá'],
  [/(?<![\p{L}])AQUÍ(?![\p{L}])/gu, 'ACÁ'],
  // «Vale» como «de acuerdo»
  [/^Vale$/u, 'Dale'],
  [/(?<![\p{L}])Vale, gracias/gu, 'Dale, gracias'],
  [/(?<=^|\s)Vale\.(?=\s|$)/gu, 'Dale.'],
];

// ─── 6. Pronombres ─────────────────────────────────────────────────────────

const PRONOMBRES = [
  [new RegExp(`${ANTES}contigo${DESPUES}`, 'gu'), 'con vos'],
  [new RegExp(`${ANTES}Contigo${DESPUES}`, 'gu'), 'Con vos'],
  [new RegExp(`${ANTES}(para|a|de|sin|en|por|entre|sobre|hacia|según|como|ante) ti${DESPUES}`, 'giu'), '$1 vos'],
  [new RegExp(`${ANTES}tú${DESPUES}`, 'gu'), 'vos'],
  [new RegExp(`${ANTES}Tú${DESPUES}`, 'gu'), 'Vos'],
  [new RegExp(`${ANTES}TÚ${DESPUES}`, 'gu'), 'VOS'],
];

// ─── Conversión de un texto ────────────────────────────────────────────────

const RE_PALABRA = new RegExp(`${ANTES}(\\p{L}+)${DESPUES}`, 'gu');

/**
 * @param {string} texto  contenido de una cadena (sin comillas)
 * @param {{ inicioDeFrase?: boolean, regex?: boolean, vosotros?: boolean }} [op]  si el texto empieza una frase
 *   (una cadena entera sí; el trozo de una plantilla que viene después de
 *   `${…}`, no)
 */
export function aVoseo(texto, op = {}) {
  const inicioDeFrase = op.inicioDeFrase !== false;
  const trozoDeRegex = op.regex === true;
  // 0. «vosotros» → «ustedes» (./vosotros.mjs): «Vos y recepción veis» → «ven».
  let s = op.vosotros === false ? texto : vosotrosAUstedes(texto);

  // 1. «has» + participio → pretérito. «¿Te has…?» queda «¿Te olvidaste…?».
  s = s.replace(new RegExp(`${ANTES}(has|Has|HAS) (\\p{L}+)${DESPUES}`, 'gu'), (m, has, part) => {
    const p = preterito(part);
    if (!p) return m;
    return has === 'Has' ? p[0].toUpperCase() + p.slice(1) : has === 'HAS' ? p.toUpperCase() : p;
  });

  // 2. Imperativo suelto, frase a frase (antes que el de pronombre: este sirve
  //    para saber que la frase ya va en imperativo)
  s = convertirImperativosSueltos(s, inicioDeFrase, trozoDeRegex);

  // 3. Imperativo con pronombre
  s = s.replace(RE_PALABRA, (m, w) => imperativoConPronombre(w) ?? m);

  // 4. Presente
  s = s.replace(RE_PALABRA, (m, w, off, todo) => {
    const k = w.toLowerCase();
    if (!PRESENTE[k]) return m;
    if (PRESENTE_CON_CONTEXTO.has(k)) {
      const antes = todo.slice(Math.max(0, off - 12), off);
      if (!new RegExp(`(?:^|[^\\p{L}])(?:${CONTEXTO_VERBO}) $`, 'iu').test(antes)) return m;
    }
    return conCaso(w, PRESENTE[k]);
  });

  // 5. Pronombres y vocabulario
  for (const [re, a] of PRONOMBRES) s = s.replace(re, a);
  for (const [re, a] of VOCABULARIO) s = s.replace(re, a);
  s = s.replace(/(?<![\p{L}])([Tt])en en cuenta(?![\p{L}])/gu, '$1ené en cuenta');

  // 6. «cita» → «turno», con su género (./turnos.mjs)
  s = citaATurno(s);
  return s;
}

// Dónde empieza una frase: tras . ! ? … : ; y espacio, tras ¡ ¿ « ( —, salto
// de línea (con viñeta o número), o «·». \u0001 es un «\n» escrito en la cadena.
const RE_CORTE = /([.!?…:;]\s+(?:[-*•]\s+|\d+\.\s+)?|[¡¿«“(]\s*|\s—\s*|(?:\n|\u0001)\s*(?:[-*•]\s+|\d+\.\s+)?|\s·\s+)/u;

function convertirImperativosSueltos(s, inicioDeFrase, trozoDeRegex = false) {
  const partes = s.split(RE_CORTE);
  // «Tocá «Salas» y agregá…»: un corte suave (« ( — ·) no termina la frase, así
  // que lo que ya iba en imperativo sigue valiendo para encadenar.
  let enImperativo = false;
  for (let i = 0; i < partes.length; i += 2) {
    const sep = i === 0 ? '' : partes[i - 1];
    if (/[.!?…:;\n\u0001]/.test(sep)) enImperativo = false;
    const primera = !(i === 0 && !inicioDeFrase);
    const r = convertirFrase(partes[i], { primera, minuscula: /[¡¿:;]/.test(sep), enImperativo, trozoDeRegex: trozoDeRegex && i === 0 });
    partes[i] = r.texto;
    enImperativo = r.enImperativo;
  }
  return partes.join('');
}

const CONDICIONAL = /^(?:Si|Cuando|Para|Antes de|Después de|Mientras|En cuanto|Una vez|Por favor|Ahora|Luego|Después|Desde|Al|Si no|Y si|De momento|Para eso|Para ello|Primero|Mientras tanto|Si ya|Si quieres|Si tienes|Si prefieres|Si necesitas|Si no lo ves|Si no llega)(?![\p{L}])/iu;
const RE_ENCADENADO = /(^(?:y|o|e|u)\s+|,\s+(?:y\s+|o\s+|luego\s+|después\s+|entonces\s+|si no,?\s+)?|\s+(?:y|o|e|u)\s+(?:luego\s+|después\s+)?|;\s+)(\p{Ll}+)(?![\p{L}\p{N}_\-/])/gu;

function convertirFrase(frase, { primera, minuscula = false, enImperativo = false, trozoDeRegex = false }) {
  if (!frase) return { texto: frase, enImperativo };
  let hayImperativo = enImperativo;
  if (!hayImperativo) {
    for (const m of frase.matchAll(RE_PALABRA)) {
      if (imperativoConPronombre(m[1])) { hayImperativo = true; break; }
    }
  }
  let f = frase;
  if (primera) {
    const m = /^(\s*)(\p{L}+)(?![\p{L}\p{N}_\-/])([^]*)$/u.exec(f);
    if (m) {
      const [, blanco, w, resto] = m;
      const mayus = w[0] !== w[0].toLowerCase();
      // Un trozo de regex de un test (/escribe al estudio/) suele empezar a mitad de frase.
      if (mayus || (minuscula && IMPERATIVOS_SEGUROS.has(w.toLowerCase())) || trozoDeRegex) {
        const v = imperativoSuelto(w, resto);
        if (v) { f = blanco + v + resto; hayImperativo = true; }
      }
    }
  }
  const condicional = primera && CONDICIONAL.test(f.trimStart());
  f = f.replace(RE_ENCADENADO, (todo, conector, w, off, str) => {
    // Con la frase ya en imperativo vale cualquiera de la lista; tras «Si…,»
    // solo los seguros («Si no hay lugar, entra en la lista» es tercera persona).
    if (hayImperativo) { if (!IMPERATIVOS[w]) return todo; }
    else if (!(condicional && conector.startsWith(',') && IMPERATIVOS_SEGUROS.has(w))) return todo;
    const v = imperativoSuelto(w, str.slice(off + todo.length), { enCadena: hayImperativo });
    if (!v) return todo;
    hayImperativo = true;
    return conector + v;
  });
  return { texto: f, enImperativo: hayImperativo };
}

export const _interno = { PRESENTE, IMPERATIVOS, RAIZ_VOS };
