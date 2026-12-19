// El editor de camas de una sala (reformers, esterillas, sillas…): la cuadrícula
// que la dueña arma en Configuración → Salas y que alimenta el plano «Elegí tu
// sitio» de la app y de /reservar, y el mapa de la clase en el calendario.
//
// Puro y sin imports: lo usa el editor y lo prueban sus tests. Las camas viven en
// `spots` (una fila por cama, con `fila`/`columna` en la cuadrícula); antes no
// había ninguna pantalla que las creara, así que el plano solo aparecía si
// alguien las cargaba a mano en la base de datos.

export type TipoCama = 'REFORMER' | 'MAT' | 'SILLA' | 'OTRO';

export const TIPOS_CAMA: readonly { valor: TipoCama; etiqueta: string }[] = [
  { valor: 'REFORMER', etiqueta: 'Reformer' },
  { valor: 'MAT', etiqueta: 'Mat' },
  { valor: 'SILLA', etiqueta: 'Silla' },
  { valor: 'OTRO', etiqueta: 'Otro' },
];

export function etiquetaTipoCama(tipo: string | null | undefined): string {
  return TIPOS_CAMA.find(t => t.valor === tipo)?.etiqueta ?? 'Otro';
}

/** Lo que el editor necesita de cada cama. `id` es el de `spots`. */
export interface Cama {
  id: string;
  numero: number;
  nombre: string;
  fila: number;
  columna: number;
  tipo: TipoCama;
  activo: boolean;
}

/** Una fila de `spots` tal como llega (fila/columna/tipo pueden venir nulos). */
export interface CamaGuardada {
  id: string;
  numero: number;
  nombre: string | null;
  fila: number | null;
  columna: number | null;
  tipo: string | null;
  activo: boolean | null;
}

export const LIMITE_FILAS = 10;
export const LIMITE_COLUMNAS = 10;
const TAMANO_VACIO = { filas: 2, columnas: 4 };

function tipoValido(t: string | null | undefined): TipoCama {
  return TIPOS_CAMA.some(x => x.valor === t) ? (t as TipoCama) : 'OTRO';
}

/**
 * Las camas guardadas, listas para editar: pegadas arriba a la izquierda (si la
 * primera fila o columna con camas no es la 0, se corre todo para que el editor
 * no empiece con huecos vacíos que no se pueden quitar). Correrlas no cambia
 * nada que vea la alumna: los planos pintan el orden relativo, no el número.
 */
export function camasParaEditar(guardadas: readonly CamaGuardada[]): Cama[] {
  if (guardadas.length === 0) return [];
  const minFila = Math.min(...guardadas.map(c => c.fila ?? 0));
  const minCol = Math.min(...guardadas.map(c => c.columna ?? 0));
  return guardadas.map(c => ({
    id: c.id,
    numero: c.numero,
    nombre: (c.nombre ?? '').trim() || String(c.numero),
    fila: (c.fila ?? 0) - minFila,
    columna: (c.columna ?? 0) - minCol,
    tipo: tipoValido(c.tipo),
    activo: c.activo !== false,
  }));
}

/** Tamaño de la cuadrícula al abrir: lo justo para las camas que hay, o 2×4 si no hay ninguna. */
export function tamanoInicial(camas: readonly Cama[]): { filas: number; columnas: number } {
  if (camas.length === 0) return { ...TAMANO_VACIO };
  return {
    filas: Math.max(...camas.map(c => c.fila)) + 1,
    columnas: Math.max(...camas.map(c => c.columna)) + 1,
  };
}

/** El número más bajo que no usa ninguna cama (empieza en 1). */
export function siguienteNumero(camas: readonly Cama[]): number {
  const usados = new Set(camas.map(c => c.numero));
  let n = 1;
  while (usados.has(n)) n++;
  return n;
}

export function camaEn(camas: readonly Cama[], fila: number, columna: number): Cama | undefined {
  return camas.find(c => c.fila === fila && c.columna === columna);
}

/** Pone una cama nueva en un casillero libre. Si ya hay una, no cambia nada. */
export function ponerCama(camas: readonly Cama[], fila: number, columna: number, tipo: TipoCama, id: string): Cama[] {
  if (camaEn(camas, fila, columna)) return [...camas];
  const numero = siguienteNumero(camas);
  return [...camas, { id, numero, nombre: String(numero), fila, columna, tipo, activo: true }];
}

export function sacarCama(camas: readonly Cama[], id: string): Cama[] {
  return camas.filter(c => c.id !== id);
}

export function cambiarCama(camas: readonly Cama[], id: string, cambios: Partial<Pick<Cama, 'nombre' | 'tipo' | 'activo'>>): Cama[] {
  return camas.map(c => (c.id === id ? { ...c, ...cambios } : c));
}

/** Se puede quitar la última fila/columna solo si está vacía. */
export function puedeQuitarFila(camas: readonly Cama[], filas: number): boolean {
  return filas > 1 && !camas.some(c => c.fila === filas - 1);
}
export function puedeQuitarColumna(camas: readonly Cama[], columnas: number): boolean {
  return columnas > 1 && !camas.some(c => c.columna === columnas - 1);
}

/** Qué está mal antes de guardar, o `null` si se puede. */
export function problemaDeCamas(camas: readonly Cama[]): string | null {
  const sinNombre = camas.find(c => c.nombre.trim() === '');
  if (sinNombre) return 'Hay una cama sin número o nombre. Ponele uno para que el cliente la reconozca.';
  const vistos = new Map<string, number>();
  for (const c of camas) {
    const clave = c.nombre.trim().toLowerCase();
    vistos.set(clave, (vistos.get(clave) ?? 0) + 1);
  }
  const repetido = [...vistos].find(([, n]) => n > 1);
  if (repetido) {
    const nombre = camas.find(c => c.nombre.trim().toLowerCase() === repetido[0])!.nombre.trim();
    return `Hay dos camas que se llaman «${nombre}». Cada una necesita un número distinto.`;
  }
  return null;
}

export interface CambiosDeCamas {
  nuevas: Cama[];
  cambiadas: Cama[];
  borradas: string[];
}

/** Qué hay que escribir para pasar de lo guardado al borrador. */
export function diferenciasDeCamas(antes: readonly Cama[], despues: readonly Cama[]): CambiosDeCamas {
  const porId = new Map(antes.map(c => [c.id, c]));
  const quedan = new Set(despues.map(c => c.id));
  const nuevas: Cama[] = [];
  const cambiadas: Cama[] = [];
  for (const c of despues) {
    const a = porId.get(c.id);
    if (!a) { nuevas.push(c); continue; }
    if (a.nombre !== c.nombre.trim() || a.fila !== c.fila || a.columna !== c.columna
      || a.tipo !== c.tipo || a.activo !== c.activo || a.numero !== c.numero) {
      cambiadas.push({ ...c, nombre: c.nombre.trim() });
    }
  }
  return {
    nuevas: nuevas.map(c => ({ ...c, nombre: c.nombre.trim() })),
    cambiadas,
    borradas: antes.filter(c => !quedan.has(c.id)).map(c => c.id),
  };
}

export function hayCambios(c: CambiosDeCamas): boolean {
  return c.nuevas.length + c.cambiadas.length + c.borradas.length > 0;
}

/**
 * El aviso cuando la dueña quiere quitar camas que tienen reservas próximas o
 * una clase fija asignada. No se borran: esas alumnas se quedarían sin su lugar
 * sin enterarse. Puede cambiarlas de cama desde la clase o marcar la cama fuera
 * de uso (las que ya la tienen la conservan; nadie nueva la puede elegir).
 */
export function avisoCamasEnUso(enUso: readonly { nombre: string; reservas: number; fijas: number }[]): string | null {
  if (enUso.length === 0) return null;
  const partes = enUso.map(c => {
    const que: string[] = [];
    if (c.reservas > 0) que.push(c.reservas === 1 ? '1 reserva próxima' : `${c.reservas} reservas próximas`);
    if (c.fijas > 0) que.push(c.fijas === 1 ? '1 clase fija' : `${c.fijas} clases fijas`);
    return `«${c.nombre}» (${que.join(' y ')})`;
  });
  const una = enUso.length === 1;
  return `No se puede${una ? '' : 'n'} quitar ${una ? 'la cama' : 'las camas'} ${partes.join(', ')}: `
    + `${una ? 'tiene' : 'tienen'} clientes asignados. Cambialas de cama desde la clase, o marcá la cama «Fuera de uso» `
    + 'en vez de quitarla: quien ya la tiene la conserva y nadie nueva la puede elegir.';
}
