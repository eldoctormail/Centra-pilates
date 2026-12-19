// Documento fiscal argentino en lo que se ve (pedido de Javier, 19-dic-2026): el
// original dice «NIF» (España); en Centra el del estudio es el CUIT y el de un
// cliente, su DNI/CUIT. Lo llama aplicar-voseo.mjs para cada cadena y texto JSX.
//
// Reglas, en orden:
//  1. Frases fijas («NIF / CIF» → «CUIT», «NIF / DNI» → «DNI/CUIT»).
//  2. Rótulos cortos (una columna «NIF», «NIF:», «NIF (opcional)»): de quien recibe la
//     factura o del cliente → «DNI/CUIT».
//  3. Un texto que habla del cliente o del receptor y no del estudio → «DNI/CUIT».
//  4. El resto (tu NIF, el NIF del estudio…) → «CUIT».
// Las rutas de abajo (CLIENTE) son siempre del documento del cliente.

// Las del estudio, aunque el texto sea un rótulo corto («NIF» en Datos fiscales).
const ESTUDIO = ['components/configuracion/', 'components/ayuda/', 'lib/ayuda/', 'lib/dpa/', 'lib/configuracion/'];
const CLIENTE = ['app/api/socios/', 'components/clientas/', 'lib/csv.ts', 'lib/importar-plantillas.ts', 'components/migracion/'];

const FIJAS = [
  [/\bNIF fiscal\b/g, 'CUIT'],
  [/\bNIF\s*\/\s*CIF\b|\bNIF o CIF\b/g, 'CUIT'],
  [/\bNIF\s*\/\s*DNI\b|\bDNI\s*\/\s*NIF\b/g, 'DNI/CUIT'],
  [/\bguardar el NIF\b/g, 'guardar el DNI/CUIT'],
];

const DE_CLIENTE = /\b(clientes?|ficha|receptor|su NIF|quien las? recibe|socias?|alumnas?)\b/i;
const DEL_ESTUDIO = /\b(estudio|tu NIF|emisor)\b/i;

export function aDocumentoArgentino(texto, ruta = '') {
  if (!/\bNIF\b/.test(texto) && !/\bNIF\s*\/|\/\s*NIF\b/.test(texto)) return texto;
  let t = texto;
  for (const [rx, nuevo] of FIJAS) t = t.replace(rx, nuevo);
  if (!/\bNIF\b/.test(t)) return t;
  const recorte = t.trim();
  // Una cabecera de columna sola.
  if (recorte === 'NIF' && !ESTUDIO.some((p) => ruta.startsWith(p))) return t.replace('NIF', 'DNI/CUIT');
  if (ESTUDIO.some((p) => ruta.startsWith(p))) return t.replace(/\bNIF\b/g, 'CUIT');
  const deCliente = /^NIF\s*:/.test(recorte) || CLIENTE.some((p) => ruta.startsWith(p))
    || /^NIF\s*(:|\(opcional\))?\s*$/.test(recorte)
    || (DE_CLIENTE.test(t) && !DEL_ESTUDIO.test(t));
  return t.replace(/\bNIF\b/g, deCliente ? 'DNI/CUIT' : 'CUIT');
}
