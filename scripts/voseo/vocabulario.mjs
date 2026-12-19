// Vocabulario general de lo que se ve (decisión de Javier, 19-dic-2026, tras el
// #3163 del original): «cliente», «instructor» y «propietario» en vez de alumna,
// socia, clienta, instructora, profesora y propietaria, con su concordancia
// («la alumna nueva» → «el cliente nuevo», «a la socia» → «al cliente»).
//
// El original ya hizo este cambio a mano en sus textos; este paso lo repite en
// lo que solo existe en Centra (versión argentina, Mercado Pago…) y en lo que
// traigan los syncs. Lo llama aplicar-voseo.mjs para cada cadena y texto JSX.
// No toca nombres de código, rutas ni claves (no llegan acá: son «claves» o
// van pegadas a «/», «-», «_» o «.»).

const NOMBRE = {
  alumna: ['cliente', 'clientes'], socia: ['cliente', 'clientes'], clienta: ['cliente', 'clientes'],
  instructora: ['instructor', 'instructores'], profesora: ['instructor', 'instructores'],
  propietaria: ['propietario', 'propietarios'],
};

// Lo que va delante y concuerda (artículos, demostrativos, adjetivos comunes).
const ANTES = {
  la: 'el', una: 'un', las: 'los', unas: 'unos', esa: 'ese', esta: 'este', esas: 'esos', estas: 'estos',
  aquella: 'aquel', aquellas: 'aquellos', nuestra: 'nuestro', nuestras: 'nuestros', otra: 'otro', otras: 'otros',
  toda: 'todo', todas: 'todos', ninguna: 'ningún', alguna: 'algún', algunas: 'algunos', muchas: 'muchos',
  pocas: 'pocos', varias: 'varios', tantas: 'tantos', cuántas: 'cuántos', cuánta: 'cuánto', cuantas: 'cuantos',
  primera: 'primer', primeras: 'primeros', segunda: 'segundo', última: 'último', últimas: 'últimos',
  nueva: 'nuevo', nuevas: 'nuevos', misma: 'mismo', mismas: 'mismos', propia: 'propio', propias: 'propios',
  buena: 'buen', buenas: 'buenos', antigua: 'antiguo', antiguas: 'antiguos', futura: 'futuro', futuras: 'futuros',
  vieja: 'viejo', viejas: 'viejos', habituales: 'habituales', tercera: 'tercer', cada: 'cada',
};
// Lo que va detrás y concuerda: participios y adjetivos en -a/-as.
const DETRAS_FIJO = {
  nueva: 'nuevo', nuevas: 'nuevos', activa: 'activo', activas: 'activos', inactiva: 'inactivo', inactivas: 'inactivos',
  inscripta: 'inscripto', inscriptas: 'inscriptos', dispuesta: 'dispuesto', dispuestas: 'dispuestos',
  misma: 'mismo', mismas: 'mismos', sola: 'solo', solas: 'solos', perdida: 'perdido', perdidas: 'perdidos',
  fija: 'fijo', fijas: 'fijos', favorita: 'favorito', favoritas: 'favoritos', fiel: 'fiel', fieles: 'fieles',
};
const NO_PARTICIPIO = new Set(['nada', 'cada', 'toda', 'vida', 'ida', 'entrada', 'salida', 'llegada', 'jornada', 'partida',
  'medida', 'comida', 'temporada', 'mirada', 'parada', 'bajada', 'subida', 'caída', 'semana', 'estada', 'pasada', 'década']);

const L = 'A-Za-zÁÉÍÓÚÜÑáéíóúüñ';
const conMayuscula = (modelo, p) => (modelo[0] === modelo[0].toUpperCase() && modelo[0] !== modelo[0].toLowerCase() ? p[0].toUpperCase() + p.slice(1) : p);
const masculino = (w) => {
  const b = w.toLowerCase();
  if (DETRAS_FIJO[b]) return conMayuscula(w, DETRAS_FIJO[b]);
  if (NO_PARTICIPIO.has(b) || b.length < 5) return null;
  const m = /^(.*(?:ad|id))(a)(s?)$/.exec(b);
  return m ? conMayuscula(w, `${m[1]}o${m[3]}`) : null;
};

const RX = new RegExp(`(?<![${L}0-9/_.\\-#@:=?&{]|=["'])(alumna|socia|clienta|instructora|profesora|propietaria)(s?)(?![${L}0-9/_\\-:@=&}$]|\\.[${L}0-9])`, 'gi');

export function aVocabularioGeneral(texto) {
  if (!/alumna|socia|clienta|instructora|profesora|propietaria/i.test(texto)) return texto;
  // Una constante de código en mayúsculas ('CLIENTA', 'INSTRUCTORA'): un valor, no un texto.
  if (!/[a-záéíóúüñ]/.test(texto)) return texto;
  let out = '';
  let ultimo = 0;
  for (const m of texto.matchAll(RX)) {
    const [entero, raiz, s] = m;
    const par = NOMBRE[raiz.toLowerCase()];
    let nuevo = conMayuscula(raiz, s ? par[1] : par[0]);
    // En mayúsculas es un valor de código ('SOCIA'), no un texto: se deja.
    if (raiz === raiz.toUpperCase()) continue;
    // Hacia atrás: hasta dos palabras que concuerdan («la nueva alumna»).
    let antes = texto.slice(ultimo, m.index);
    for (let i = 0; i < 2; i++) {
      const a = new RegExp(`(^|[^${L}])([${L}]+)(\\s+)((?:[${L}]+\\s+){${i}})$`).exec(antes);
      if (!a) break;
      const w = a[2];
      const r = ANTES[w.toLowerCase()];
      if (!r) break;
      antes = antes.slice(0, a.index + a[1].length) + conMayuscula(w, r) + a[3] + a[4];
    }
    // «a el» → «al», «de el» → «del».
    antes = antes.replace(new RegExp(`(^|[^${L}])([Aa]|[Dd]e)(\\s+)el(\\s+)$`), (_, p, prep, e1, e2) => `${p}${prep.toLowerCase() === 'a' ? prep[0] + 'l' : prep + 'l'}${e2}`);
    out += antes + nuevo;
    ultimo = m.index + entero.length;
    // Hacia adelante: la palabra siguiente, si es un adjetivo o participio que concuerda.
    const d = new RegExp(`^(\\s+)([${L}]+)(?![${L}])`).exec(texto.slice(ultimo));
    if (d) {
      const w = masculino(d[2]);
      if (w) { out += d[1] + w; ultimo += d[0].length; }
    }
  }
  return out + texto.slice(ultimo);
}
