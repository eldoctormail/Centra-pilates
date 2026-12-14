// «Vosotros» de España → «ustedes» (o «vos», según a quién se le habla).
//
// convertir.mjs pasa el «tú» al «vos», pero el original también escribe en
// segunda persona del PLURAL («Vos y recepción veis…», «lo habláis»), que acá
// no existe. Se cambia en dos pasos:
//   1. FRASES: las que piden algo más que cambiar el verbo (el sujeto es «ninguna
//      de las dos», hay un pronombre «os», o en la web se le habla a una sola
//      persona y queda mejor en «vos»). Van primero.
//   2. FORMAS: el verbo suelto, a su forma de «ustedes» (veis → ven).
// Solo se cambian las formas que están en la lista (nada de «-áis» a ciegas: los
// correos de ejemplo de /interno, escritos para estudios de España, se quedan).
// Una frase nueva que quede mal tras un sync se suma a FRASES; un verbo nuevo, a
// FORMAS. Pruebas en ./vosotros.test.mjs.

const S = '\\s+'; // en JSX una frase puede venir partida en dos líneas

const FRASES = [
  // Ajustes › Cobros
  [`Vos y recepción veis «Devolver» en sus pagos\\.`, 'Vos y recepción ven «Devolver» en los pagos de cada cliente.'],
  // Sujeto en singular («ninguna») o pronombre «os»
  [`ninguna de las dos podréis`, 'ninguna de las dos va a poder'],
  [`podréis escribiros`, 'van a poder escribirse'],
  [`¿Os lleváis una comisión`, '¿Se quedan con una comisión'],
  [`Las dos partes habéis confirmado`, 'Las dos partes confirmaron'],
  [`una vez aceptéis`, 'una vez que acepten'],
  // En la web se le habla a la dueña del estudio, de «vos»
  [`lo escaneáis${S}en${S}la${S}puerta`, 'lo escaneás en la puerta'],
  [`O no escaneáis nada`, 'O no escaneás nada'],
  [`Lo leéis con la cámara`, 'Lo leés con la cámara'],
  [`Lo marcáis a mano`, 'Lo marcás a mano'],
  [`No hacéis nada`, 'No hacés nada'],
  [`Si pasáis lista`, 'Si pasás lista'],
  [`ya${S}hayáis${S}marcado`, 'ya hayas marcado'],
  [`hoy no tenéis a nadie`, 'hoy no tenés a nadie'],
  // «vos y X» con el verbo en singular (del «tú y X ves» del original)
  [`La ves vos y la dirección`, 'La ven vos y la dirección'],
  [`solo la ves vos y tus instructoras`, 'solo la ven vos y tus instructoras'],
  // «rellenar» un cuestionario → «completar»
  [`que rellenáis vos o tus instructoras`, 'que completan vos o tus instructoras'],
].map(([de, a]) => [new RegExp(de.replace(/ /g, S), 'gu'), a]);

const FORMAS = {
  // presente
  veis: 'ven', habláis: 'hablan', tenéis: 'tienen', podéis: 'pueden', queréis: 'quieren', sabéis: 'saben',
  sois: 'son', estáis: 'están', hacéis: 'hacen', leéis: 'leen', escaneáis: 'escanean', llamáis: 'llaman',
  formáis: 'forman', ganáis: 'ganan', marcáis: 'marcan', pasáis: 'pasan', editáis: 'editan', vais: 'van',
  resolvéis: 'resuelven', rellenáis: 'completan', lleváis: 'llevan', necesitáis: 'necesitan', habéis: 'han',
  // subjuntivo
  acordéis: 'acuerden', aceptéis: 'acepten', hayáis: 'hayan', retoméis: 'retomen', habléis: 'hablen',
  seáis: 'sean', hagáis: 'hagan', aprobéis: 'aprueben', podáis: 'puedan', tengáis: 'tengan', veáis: 'vean', queráis: 'quieran',
  // futuro
  veréis: 'van a ver', dejaréis: 'van a dejar', podréis: 'van a poder', acabaréis: 'van a terminar', tendréis: 'van a tener',
  // pronombres y posesivos
  vosotros: 'ustedes', vosotras: 'ustedes', vuestro: 'su', vuestra: 'su', vuestros: 'sus', vuestras: 'sus',
};

const RE_FORMA = new RegExp(`(?<![\\p{L}\\p{N}_\\-/@#])(${Object.keys(FORMAS).join('|')})(?![\\p{L}\\p{N}_\\-/])`, 'giu');
const RE_RAPIDO = /[áé]is|vosotr|vuestr|[Oo]s |ves vos y/u;

function conCaso(orig, nuevo) {
  if (orig.length > 1 && orig === orig.toUpperCase()) return nuevo.toUpperCase();
  if (orig[0] === orig[0].toUpperCase()) return nuevo[0].toUpperCase() + nuevo.slice(1);
  return nuevo;
}

export function vosotrosAUstedes(texto) {
  if (!RE_RAPIDO.test(texto) && !/\bsois\b|\bveis\b|\bvais\b/iu.test(texto)) return texto;
  let s = texto;
  for (const [re, a] of FRASES) s = s.replace(re, a);
  return s.replace(RE_FORMA, (m) => conCaso(m, FORMAS[m.toLowerCase()]));
}

/** Lo que pueda quedar de «vosotros» sin regla: aplicar-voseo.mjs lo avisa (no falla). */
export const RESTO_VOSOTROS = /(?<![\p{L}])(?:\p{L}+(?:áis|éis)|vosotr[oa]s|vuestr[oa]s?|[Oo]s(?= \p{Ll}))(?![\p{L}])/u;
