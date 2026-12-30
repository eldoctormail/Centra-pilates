// Qué va a pasar si se libera una plaza, dicho ANTES de apuntarse. El estudio elige:
// entra sola (plazo 0) o se le ofrece y caduca (`lista_espera_plazo_aceptacion_minutos`). Donde aprueba cada reserva a mano
// (`requiere_aprobacion`) nadie entra solo: la plaza la da el estudio (`promocionar_espera_automatica`).

function duracion(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  const horas = h === 1 ? '1 hora' : `${h} horas`;
  const minutos = m === 1 ? '1 minuto' : `${m} minutos`;
  if (!h) return minutos;
  return m ? `${horas} y ${minutos}` : horas;
}

export function textoListaEspera(plazoMin: number | null | undefined, apruebaElEstudio?: boolean | null): string {
  if (apruebaElEstudio) {
    return plazoMin && plazoMin > 0
      ? `Sin coste al anotarte. Acá el estudio aprueba cada reserva: si te ofrece un lugar, te avisamos y tenés ${duracion(plazoMin)} para aceptarlo.`
      : 'Sin coste al anotarte. Acá el estudio aprueba cada reserva: si te da un lugar, te avisamos; al entrar cuenta como una reserva normal.';
  }
  return plazoMin && plazoMin > 0
    ? `Sin coste al anotarte. Si se libera un lugar, te avisamos y tenés ${duracion(plazoMin)} para aceptarlo; si no, pasa a la siguiente persona.`
    : 'Sin coste al anotarte. Si se libera un lugar, te avisamos; al entrar cuenta como una reserva normal.';
}

/** Lo mismo para quien compra un bono para apuntarse: qué pasa con la plaza y con su bono. */
export function textoEsperaConBono(plazoMin: number | null | undefined, apruebaElEstudio?: boolean | null): string {
  if (apruebaElEstudio) {
    return plazoMin && plazoMin > 0
      ? `Acá el estudio aprueba cada reserva: si te ofrece un lugar, te avisamos y tenés ${duracion(plazoMin)} para aceptarlo; al entrar gastás una clase del pack.`
      : 'Acá el estudio aprueba cada reserva: si te da un lugar, te avisamos y gastás una clase del pack.';
  }
  return plazoMin && plazoMin > 0
    ? `Si se libera un lugar, te avisamos y tenés ${duracion(plazoMin)} para aceptarla; al entrar gastás una clase del pack.`
    : 'Si se libera un lugar, entrás sola y gastás una clase del pack.';
}
