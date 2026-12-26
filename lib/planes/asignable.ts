/** ¿Puede el equipo asignar esta tarifa desde el panel? A la venta, o marcada como de venta interna (nunca archivada).
 *  La web, el widget y la app NO usan esto: para ellos solo cuenta `activo`. El servidor lo vuelve a comprobar. */
export function asignableEnPanel(p: { activo: boolean; ventaInterna?: boolean; archivadoEn?: string | null }): boolean {
  return !p.archivadoEn && (p.activo || p.ventaInterna === true);
}

/** Lo que dice el panel cuando no hay ninguna que asignar: por qué está vacío y las dos formas de arreglarlo. Las archivadas no cuentan. */
export function avisoSinAsignables(planes: { archivadoEn?: string | null }[]): { titulo: string; detalle: string } {
  const n = planes.filter((p) => !p.archivadoEn).length;
  return {
    titulo: 'No tenés tarifas para asignar',
    detalle: n === 0
      ? 'Creá un pack o una cuota en Membresías y podrás asignarlo desde acá.'
      : `${n === 1 ? 'Tu tarifa no está' : `Tus ${n} tarifas no están`} a la venta. En Membresías, poné ${n === 1 ? 'su' : 'el'} precio y encendé «Disponible para vender». Si no querés venderla${n === 1 ? '' : 's'} todavía, encendé «Asignable desde el panel».`,
  };
}
