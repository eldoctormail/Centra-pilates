// «bono» → «pack» y «plaza» → «lugar» (decisión de Javier, 5-dic-2026): en
// Argentina un estudio vende «packs de clases» y la alumna reserva «su lugar»;
// «bono» y «plaza» son de España. Corre con el resto del voseo tras cada sync.
//
// «pack» va en todo el producto (web, panel, app de la alumna, correos).
// «lugar» solo en la web pública (WEB_PUBLICA en aplicar-voseo.mjs): el panel
// ya decía «lugares» donde se ve, y lo que queda allí de «plaza» se mira aparte.
//
// «pack» es masculino como «bono»: no hay nada que concuerde. «lugar» es
// masculino y «plaza» femenina: se ajusta alrededor igual que «cita → turno»
// («tu plaza fija» → «tu lugar fijo», «a la plaza» → «al lugar»).

import { femeninoAMasculino } from './turnos.mjs';

// La palabra suelta, nunca parte de una ruta o un identificador
// («/funcionalidades/plazas-fijas», «bonos-y-membresias», «bono.id»). En
// MAYÚSCULAS es un valor de código (BONO), y se deja.
const RE_BONO = /(?<![\p{L}\p{N}_\-/.#@=?&])(?<!['"](?=(?:bono|bonos|Bono|Bonos|BONO|BONOS)['"]))(bono|bonos|Bono|Bonos|BONO|BONOS)(?![\p{L}\p{N}_\-/@&=#]|\\?\.[\p{L}_$])/gu;
const RE_PLAZA = /(?<![\p{L}\p{N}_\-/.#@=?&'"])(plaza|plazas|Plaza|Plazas)(?![\p{L}\p{N}_\-/@&=#'"]|\\?\.[\p{L}_$])/gu;

// Lo que va detrás de «plaza» y concuerda, además de los participios.
const DESPUES_PLAZA = {
  fija: 'fijo', fijas: 'fijos', vacía: 'vacío', vacías: 'vacíos', vacia: 'vacio', vacias: 'vacios',
  sobrante: 'sobrante', libre: 'libre', libres: 'libres',
};

// Concordancia más lejos que la palabra de al lado, solo detrás de un «plaza»
// recién cambiado (lo marca MARCA): «su plaza sigue intacta» → «su lugar sigue
// intacto», «Centra se la reserva sola» → «Centra se lo reserva solo».
const MARCA = '\uE100';
const ADJ = {
  sola: 'solo', solas: 'solos', guardada: 'guardado', guardadas: 'guardados', intacta: 'intacto', intactas: 'intactos',
  bloqueada: 'bloqueado', bloqueadas: 'bloqueados', vacía: 'vacío', vacías: 'vacíos', ocupada: 'ocupado', ocupadas: 'ocupados',
  reservada: 'reservado', reservadas: 'reservados', confirmada: 'confirmado', confirmadas: 'confirmados',
  ofrecida: 'ofrecido', ofrecidas: 'ofrecidos', liberada: 'liberado', liberadas: 'liberados', asignada: 'asignado', asignadas: 'asignados',
  garantizada: 'garantizado', garantizadas: 'garantizados', perdida: 'perdido', perdidas: 'perdidos', apartada: 'apartado',
  apartadas: 'apartados', cubierta: 'cubierto', cubiertas: 'cubiertos', pagada: 'pagado', pagadas: 'pagados',
  segura: 'seguro', suya: 'suyo', suyas: 'suyos', fija: 'fijo', fijas: 'fijos', pausada: 'pausado', pausadas: 'pausados',
  cancelada: 'cancelado', canceladas: 'cancelados', disponible: 'disponible', mantenida: 'mantenido',
};
// «la» delante de estos verbos es el lugar: «nadie la ocupa» → «nadie lo ocupa».
const VERBOS_LA = /^(ocupa|ocupan|ocupe|reserva|reservan|reserve|libera|liberan|pierde|pierden|guarda|guardan|recupera|recuperan|ofrece|ofrecen|ofrezca|cancela|cancelan|da|dan|deja|dejan|tiene|tienen|tenga|quita|quitan|mantiene|conserva|conservan|devuelve|aparta|apartan|pausa|pausan|cede|ceden|toma|toman|coja|cojan|agarra|agarran|vende|venden|pide|piden|confirma|asigna)$/u;
const CORTE = /[.;!?()«»"“”\n—–]/u;
const CORTE_ADJ = new Set(['y', 'o', 'u', 'que', 'pero', 'si', 'cuando', 'porque', 'aunque', 'la', 'las', 'una', 'unas', 'esta', 'esa', 'estas', 'esas', 'ella', 'ellas', 'nadie']);

function concordarLejos(s) {
  return s.replace(new RegExp(`${MARCA}([^]{0,120})`, 'gu'), (_, resto) => {
    const corte = resto.search(CORTE);
    const ventana = corte === -1 ? resto : resto.slice(0, corte);
    const fuera = corte === -1 ? '' : resto.slice(corte);
    const trozos = ventana.split(/(\s+)/);
    let adjAbierto = true;
    let palabras = 0;
    for (let i = 0; i < trozos.length && palabras < 10; i++) {
      const w = trozos[i];
      if (!w || /^\s+$/.test(w)) continue;
      palabras++;
      const low = w.toLowerCase();
      const sig = (trozos[i + 2] ?? '').toLowerCase().replace(/[^\p{L}]+$/u, '');
      if ((low === 'la' || low === 'las') && VERBOS_LA.test(sig)) {
        trozos[i] = w[0] === 'L' ? (low === 'la' ? 'Lo' : 'Los') : (low === 'la' ? 'lo' : 'los');
        // «se la reserva sola»: lo de justo detrás del verbo vuelve a concordar.
        const tras = (trozos[i + 4] ?? '').toLowerCase().replace(/[^\p{L}]+$/u, '');
        if (tras === 'sola' || tras === 'solas') trozos[i + 4] = trozos[i + 4].replace(/^sola/u, 'solo');
        adjAbierto = false;
        continue;
      }
      // «el lugar que se libera pasa sola»: la de relativo justo detrás del lugar habla de él.
      if (low === 'que' && palabras <= 2) continue;
      if (CORTE_ADJ.has(low)) { adjAbierto = false; continue; }
      const limpia = low.replace(/[^\p{L}]+$/u, '');
      if (adjAbierto && Object.hasOwn(ADJ, limpia)) {
        const m = ADJ[limpia];
        trozos[i] = (w[0] !== low[0] ? m[0].toUpperCase() + m.slice(1) : m) + w.slice(limpia.length);
        adjAbierto = false;
      }
      if (limpia !== low) adjAbierto = false;
    }
    return trozos.join('') + fuera;
  });
}

// Lo que la concordancia no alcanza a ver: el texto JSX partido por un enlace
// («<Link>plazas fijas</Link> reservan solas…») o lo que concuerda tras una
// coma. Frases exactas, ya con «lugar» puesto; si una deja de aparecer, sobra.
const ARREGLOS = [
  [' reservan solas el sitio', ' reservan solos el sitio'],
  [' reservan solas cada semana', ' reservan solos cada semana'],
  ['lugares que, si no, se quedarían vacías', 'lugares que, si no, se quedarían vacíos'],
  ['esos lugares vendés y no quedan vacías', 'esos lugares vendés y no quedan vacíos'],
  ['esos lugares vendés y no se quedan vacías', 'esos lugares vendés y no se quedan vacíos'],
  ['lo pausa cuando se va de vacaciones y la suelta', 'lo pausa cuando se va de vacaciones y lo suelta'],
  ['se le libera un lugar, ofrecida a la primera', 'se le libera un lugar, ofrecido a la primera'],
  ['se ofrece a la primera de la lista [y se confirma sola', 'se ofrece a la primera de la lista [y se confirma solo'],
  [' den la mismo último lugar', ' den el mismo último lugar'],
];

/** «bono» → «pack». En todo el producto (decisión de Javier, 5-dic-2026): web, panel y app. */
export function bonoAPack(texto) {
  if (!/bono/i.test(texto)) return texto;
  return texto.replace(RE_BONO, (w, _p, i, s) => {
    // En MAYÚSCULAS suele ser un valor de código (BONO): solo se cambia junto a
    // otra palabra en mayúsculas («BONO 10 SESIONES»).
    if (w === w.toUpperCase() && !/[A-ZÁÉÍÓÚ]{2,}\s+$/.test(s.slice(0, i)) && !/^\s+[0-9A-ZÁÉÍÓÚ]{2,}/.test(s.slice(i + w.length))) return w;
    const pack = w === w.toUpperCase() ? 'PACK' : w[0] === 'B' ? 'Pack' : 'pack';
    return pack + (/s$/i.test(w) ? (w === w.toUpperCase() ? 'S' : 's') : '');
  });
}

/** «bono» → «pack» y «plaza» → «lugar» (este último, solo en la web pública). @param {string} texto */
export function terminosArgentinos(texto) {
  let s = bonoAPack(texto);
  if (/plaza/i.test(s)) {
    s = femeninoAMasculino(s, {
      re: RE_PLAZA, singular: 'lugar' + MARCA, plural: 'lugares' + MARCA, despues: DESPUES_PLAZA,
      // «Plaza Mayor 3»: una dirección, no un lugar en la clase.
      saltar: (_antes, tras, w) => /^Plaza$/.test(w) && /^\s+[A-ZÁÉÍÓÚ]\p{Ll}/u.test(tras) && !/^\s+(?:fija|libre)/i.test(tras),
    });
    s = concordarLejos(s).split(MARCA).join('');
  }
  if (/lugar|reservan solas/.test(s)) for (const [a, b] of ARREGLOS) s = s.split(a).join(b);
  return s;
}
