// Textos del aviso «una alumna se anotó a un evento del tablón» (emitirEventoComunidadApuntada).

/** «Primera línea» del evento, recortada y entre comillas; «un evento» si no tiene texto. */
export function tituloEvento(texto: string | null | undefined): string {
  const linea = (texto ?? '').split('\n').map(l => l.trim()).find(Boolean) ?? '';
  if (!linea) return 'un evento';
  return `«${linea.length > 60 ? `${linea.slice(0, 57).trimEnd()}…` : linea}»`;
}

/** « (3 de 10 lugares)» o « (3 anotadas)»; vacío si no se sabe el total. */
export function textoCupo(total: number | null | undefined, aforo: number | null | undefined): string {
  if (total == null || total < 1) return '';
  if (aforo) return ` (${total} de ${aforo} lugares)`;
  return ` (${total} ${total === 1 ? 'anotada' : 'anotadas'})`;
}
