// «cita» → «turno», que es como se dice en Argentina (decisión de Javier,
// 1-dic-2026). Lo usa aVoseo() al final, así que corre con el resto del voseo
// tras cada sync.
//
// Lo difícil es el género: «la cita» es femenina y «el turno», masculino. Se
// cambian también las palabras de alrededor que concuerdan: hasta dos antes
// (determinantes y adjetivos: «a la próxima cita» → «al próximo turno») y una
// después si es un participio o un adjetivo de la lista («cita confirmada» →
// «turno confirmado»). Lo que concuerda más lejos («la cita… la cancelás») no
// se ve: si aparece, se corrige a mano en el lado del turno.

const dic = (o) => Object.assign(Object.create(null), o);

// Palabras de delante, ya en minúscula. El valor es el masculino.
const ANTES = dic({
  la: 'el', una: 'un', las: 'los', unas: 'unos',
  esta: 'este', estas: 'estos', esa: 'ese', esas: 'esos', aquella: 'aquel', aquellas: 'aquellos',
  nueva: 'nuevo', nuevas: 'nuevos', próxima: 'próximo', próximas: 'próximos',
  primera: 'primer', primeras: 'primeros', última: 'último', últimas: 'últimos',
  otra: 'otro', otras: 'otros', ninguna: 'ningún', alguna: 'algún', algunas: 'algunos',
  misma: 'mismo', mismas: 'mismos', toda: 'todo', todas: 'todos', propia: 'propio', propias: 'propios',
  nuestra: 'nuestro', nuestras: 'nuestros', vuestra: 'su',
  siguiente: 'siguiente', cada: 'cada', tu: 'tu', tus: 'tus', su: 'su', sus: 'sus', mi: 'mi', mis: 'mis',
  dicha: 'dicho', cuya: 'cuyo', cuántas: 'cuántos', muchas: 'muchos', pocas: 'pocos',
  varias: 'varios', ambas: 'ambos', sola: 'solo', buena: 'buen', mejor: 'mejor',
});

// Palabras de detrás que concuerdan, además de los participios -ada/-ida.
const DESPUES = dic({
  nueva: 'nuevo', nuevas: 'nuevos', próxima: 'próximo', próximas: 'próximos',
  gratuita: 'gratuito', gratuitas: 'gratuitos', privada: 'privado', privadas: 'privados',
  suelta: 'suelto', sueltas: 'sueltos', propia: 'propio', propias: 'propios',
  sola: 'solo', activa: 'activo', activas: 'activos', médica: 'médico', médicas: 'médicos',
  única: 'único', únicas: 'únicos', pasada: 'pasado', pasadas: 'pasados',
  futura: 'futuro', futuras: 'futuros', vendible: 'vendible', vendibles: 'vendibles',
  esta: 'este', misma: 'mismo', concreta: 'concreto', concretas: 'concretos',
  previa: 'previo', previas: 'previos', resuelta: 'resuelto', resueltas: 'resueltos',
  abierta: 'abierto', abiertas: 'abiertos', hecha: 'hecho', hechas: 'hechos',
  cubierta: 'cubierto', cubiertas: 'cubiertos', vista: 'visto', vistas: 'vistos',
  puesta: 'puesto', puestas: 'puestos', ocupada: 'ocupado', ocupadas: 'ocupados',
});

// Palabras tras las que «cita» es el sustantivo aunque la siga un artículo
// («de cita la semana…»). Fuera de estas y de ANTES, «X cita la ley» es el verbo.
const PREPOSICIONES = new Set(['de', 'a', 'con', 'sin', 'para', 'por', 'en', 'sobre', 'tras', 'cuya', 'sin', 'otra', 'pedir', 'reservar', 'confirmar', 'cancelar', 'cobrar', 'mover', 'crear', 'tienes', 'tenés', 'tiene', 'hay', 'nueva', 'próxima', 'primera']);

const PARTICIPIO = /^(\p{L}+)(ada|ida)(s?)$/u;
// «nada», «vida», «salida», «llegada», «entrada»… no son participios que concuerden.
const NO_PARTICIPIO = new Set(['cada', 'nada', 'vida', 'salida', 'llegada', 'entrada', 'parada', 'comida', 'medida', 'partida', 'bebida', 'temporada', 'jornada', 'mirada', 'pisada']);

const conCaso = (modelo, palabra) => {
  if (modelo.length > 1 && modelo === modelo.toUpperCase() && modelo !== modelo.toLowerCase()) return palabra.toUpperCase();
  if (modelo[0] !== modelo[0].toLowerCase()) return palabra[0].toUpperCase() + palabra.slice(1);
  return palabra;
};

function masculinoDetras(w, extra = {}) {
  const k = w.toLowerCase();
  if (Object.hasOwn(extra, k)) return conCaso(w, extra[k]);
  if (DESPUES[k]) return conCaso(w, DESPUES[k]);
  const m = PARTICIPIO.exec(k);
  if (m && m[1].length >= 3 && !NO_PARTICIPIO.has(k.replace(/s$/, ''))) return conCaso(w, `${m[1]}${m[2] === 'ada' ? 'ado' : 'ido'}${m[3]}`);
  return null;
}

// palabra (cita/citas en cualquier caja) que no sea parte de otra ni de un
// identificador («CitaManuscrita», «citas_id», «/citas»).
const RE_CITA = /(?<![\p{L}\p{N}_\-/.#@=?&])(cita|citas|Cita|Citas|CITA|CITAS)(?![\p{L}\p{N}_\-/@&=#]|\\?\.[\p{L}_$])/gu;

export function citaATurno(texto) {
  if (!/cita/i.test(texto)) return texto;
  return femeninoAMasculino(texto, {
    re: RE_CITA, singular: 'turno', plural: 'turnos',
    // «se cita», «te cita», «El aviso cita el artículo»: el verbo citar, se deja.
    saltar: (antes, tras, w, plural, desde) => {
      const previa = (/(\p{L}+)\s+$/u.exec(antes) || [])[1]?.toLowerCase();
      const esVerbo = !plural && /^\s+(?:el|la|los|las|este|esta|estos|estas|un|una|expresamente|textualmente)(?![\p{L}])/u.test(tras)
        && (previa === undefined ? antes.trim() !== '' || desde > 0 : !(previa in ANTES) && !PREPOSICIONES.has(previa));
      return esVerbo || (/(?:^|[^\p{L}])(?:se|te|me|lo|le|les|nos|los|las)\s+$/u.test(antes) && !plural) || /Square\s+$/u.test(antes);
    },
  });
}

/**
 * Cambia un sustantivo femenino por uno masculino (cita → turno, plaza → lugar)
 * y ajusta lo que concuerda alrededor: hasta dos palabras antes y una después.
 * `re` encuentra la palabra (con flag g); `saltar` dice si un caso concreto no
 * es el sustantivo y se deja como está.
 * @param {string} texto
 * @param {{ re: RegExp, singular: string, plural: string, despues?: Record<string,string>,
 *   saltar?: (antes: string, tras: string, w: string, plural: boolean, desde: number) => boolean }} op
 */
export function femeninoAMasculino(texto, op) {
  const s = texto;
  const extraDespues = op.despues ?? {};
  let salida = '';
  let desde = 0;
  for (const m of s.matchAll(op.re)) {
    const ini = m.index;
    const fin = ini + m[0].length;
    // Lo de antes que todavía no se ha copiado: ahí se ajustan hasta dos palabras.
    let antes = s.slice(desde, ini);
    const w = m[0];
    const plural = /s$/i.test(w);
    const tras = s.slice(fin);
    if (op.saltar?.(antes, tras, w, plural, desde)) {
      salida += antes + w; desde = fin; continue;
    }
    // Se recorre hacia atrás: «cabeza» es lo que queda por mirar y «cola», lo ya
    // ajustado (palabras y espacios hasta «cita»).
    let cabeza = antes;
    let cola = '';
    for (let k = 0; k < 2; k++) {
      const mm = /(^|[^\p{L}])(\p{L}+)(\s+)$/u.exec(cabeza);
      if (!mm) break;
      const pal = mm[2];
      const low = pal.toLowerCase();
      const resto = cabeza.slice(0, cabeza.length - pal.length - mm[3].length);
      // «a la cita» → «al turno», «de la cita» → «del turno».
      if (low === 'la') {
        const mp = /(^|[^\p{L}])(a|A|de|De)(\s+)$/u.exec(resto);
        if (mp) {
          const prep = mp[2].toLowerCase() === 'a' ? conCaso(mp[2], 'al') : conCaso(mp[2], 'del');
          cabeza = resto.slice(0, resto.length - mp[2].length - mp[3].length);
          cola = prep + mm[3] + cola;
          break;
        }
      }
      if (ANTES[low] === undefined) break;
      cabeza = resto;
      cola = conCaso(pal, ANTES[low]) + mm[3] + cola;
      // Solo se sigue hacia atrás si la que acabamos de cambiar es un adjetivo
      // que pudo llevar artículo delante («la próxima cita»).
      if (!['nueva', 'nuevas', 'próxima', 'próximas', 'primera', 'primeras', 'última', 'últimas', 'misma', 'mismas', 'otra', 'otras', 'siguiente', 'sola', 'buena', 'mejor'].includes(low)) break;
    }
    antes = cabeza + cola;
    salida += antes;
    salida += conCaso(w, plural ? op.plural : op.singular);
    // Una palabra de detrás.
    const md = /^(\s+(?:ya\s+|no\s+)?)(\p{L}+)(?![\p{L}])/u.exec(tras);
    desde = fin;
    const mv = /^(\s+(?:ya\s+|no\s+)?(?:está|estaba|estará|queda|quedó|quedará|fue|será|sigue|seguirá|ha sido|es)\s+(?:ya\s+|bien\s+)?)(\p{L}+)(?![\p{L}])/u.exec(tras);
    const mvp = /^(\s+(?:ya\s+|no\s+)?(?:están|estaban|quedan|quedaron|fueron|serán|siguen|son)\s+(?:ya\s+)?)(\p{L}+)(?![\p{L}])/u.exec(tras);
    const pred = plural ? mvp : mv;
    if (pred && masculinoDetras(pred[2], extraDespues)) {
      salida += pred[1] + masculinoDetras(pred[2], extraDespues); desde = fin + pred[0].length;
    } else if (md) {
      const n = masculinoDetras(md[2], extraDespues);
      if (n) { salida += md[1] + n; desde = fin + md[0].length; }
    }
  }
  return salida + s.slice(desde);
}
