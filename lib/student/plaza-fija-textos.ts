// Lo que se le dice a la alumna sobre su clase fija. Sin imports ni `@/`: lo
// leen la app de la alumna (el interruptor «Clase fija» de la ficha de una clase, «Mis clases → Fija» y la
// tarjeta de Inicio) y la vista previa de Configuración («Así lo ve tu
// alumna»), y tiene que ser EXACTAMENTE el mismo texto en todos los sitios — si
// la vista previa dijera otra cosa que la app, explicar el ajuste sería peor que
// no explicarlo.
//
// ⚠️ Cara a la alumna se llama «clase fija»: es como la llaman ellas y los
// estudios. En el código y en el panel del estudio sigue siendo «plaza fija»
// (`plazas_fijas`): es el hueco que el motor mantiene reservado.
//
// Solo se afirma lo que el sistema hace de verdad: el motor reserva la clase
// cada semana (`materializar_plazas_fijas`, con meses de antelación), la
// petición no cambia nada hasta que el estudio la aprueba, cancelar UNA semana
// no toca la clase fija, y solo se guarda una clase para recuperar si cancela a
// tiempo y su cuota limita las clases por semana (`otorgarRecuperacionPlazaFijaSiAplica`).

const DIAS_PLURAL = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'];

/** «los martes», «los sábados». `diaSemana`: 0 = domingo. */
import { avisoRetirada } from '../plazas-fijas-retirada.ts';

export function losDias(diaSemana: number): string {
  return `los ${DIAS_PLURAL[diaSemana] ?? ''}`.trim();
}

export const TEXTOS_PLAZA_FIJA = {
  // ── Pedirla (la hoja del interruptor «Clase fija», en la ficha de la clase) ──
  /** Lo que es, en una frase, con SU día y SU hora. */
  ofrecer: (diaSemana: number, hora: string) =>
    `¿Venís ${losDias(diaSemana)} a las ${hora}? Con una clase fija se te reserva sola cada semana, sin que tengas que volver a reservarla.`,
  /** Lo que pasa después de pedirla. */
  quePasa: 'Tu estudio tiene que confirmarla: su respuesta te llega acá. Hasta entonces, sigue reservando como siempre.',
  /** Estudio con aprobación automática: se dice lo que puede pasar de las DOS formas, no solo la buena. */
  quePasaAutomatica: 'Si cumplís las reglas de tu estudio, se te da al momento. Si no, tu estudio la confirma y su respuesta te llega acá; hasta entonces, sigue reservando como siempre.',
  /** Respaldo si el servidor dijo «dada» sin decir con qué texto (no debería pasar). */
  dada: 'Ya es tu clase fija ✓',
  pedida: 'Ya la pediste: tu estudio te contestará acá. Hasta entonces, sigue reservando esta clase como siempre.',
  botonAnular: 'Anular la petición',

  // ── Cuánto tiempo la quiere (la ficha de la clase fija): una duración cerrada, y la fecha exacta que resulta ──
  cuantoTiempo: '¿Cuánto tiempo la querés?',
  hastaEl: (fecha: string) => `Hasta el ${fecha}`,
  /** La etiqueta corta del botón (cabe en la misma fila que las demás) y lo que se dice debajo al elegirla. */
  sinFecha: 'Sin fin',
  sinFechaDetalle: 'Sin fecha de fin',

  // ── El interruptor «Clase fija» de la ficha de una clase que se repite: el ÚNICO camino para pedirla (4-oct-2026). ──
  autoTitulo: 'Clase fija',
  autoPuede: (diaSemana: number, hora: string) => {
    const dias = losDias(diaSemana);
    return `${dias.charAt(0).toUpperCase()}${dias.slice(1)} a las ${hora}, reservada cada semana`;
  },
  autoPedida: 'Ya la pediste: tu estudio te contestará',
  autoTiene: 'Ya es tu clase fija ✓',
  autoActivar: 'Hacerla mi clase fija',
  /** En el pago, con una cuota elegida: qué pasa al marcarla (aún no se ha pagado nada). */
  alPagar: 'Con el pago confirmado, revisás tus fechas y la activás.',
  /** Lo mismo cuando reserva con su cuota, sin pagar. */
  alReservar: 'Con tu lugar confirmado, revisás tus fechas y la activás.',
  /** La había elegido y, ya con la plaza, no se puede pedir todavía. */
  aunNoSePuede: 'Tu lugar está confirmado, pero todavía no podemos hacerla tu clase fija. Pedila desde la ficha de la clase.',
  /** La elección de la hoja: una sola clase o toda la serie. */
  modoSoloEsta: 'Solo esta clase',
  modoCadaSemana: 'Cada semana',
  /** «Solo esta clase»: no se reserva ninguna otra. */
  soloEstaCuerpo: 'Reservas solo esta clase, con el botón de la ficha. No se reserva ninguna más y no se cobra nada extra.',
  soloEstaCerrar: 'Entendido',
  /** Vista previa de las fechas antes de confirmar. */
  planTitulo: 'Qué pasa con tus próximas fechas',
  planReintentar: 'Reintentar',
  planEntrar: 'Entrar de nuevo',
  planCargando: 'Calculando tus fechas…',
  planNota: 'Es una vista previa: al confirmar se reserva lo que haya sitio. Cancelar una fecha no te quita la clase fija; dejarla, sí.',
  planConfirmada: 'Confirmada',
  planPendiente: 'Pendiente',
  planSinPlaza: 'Sin lugar',
  /** Sin cuota que la cubra: no hay interruptor, solo esta frase. */
  autoSoloConCuota: 'Con una cuota que incluya esta clase, podés hacerla tu clase fija y no tener que reservarla cada semana.',
  /** En el pago, con una cuota elegida que reparte las clases por actividad y no permite clase fija. */
  autoEstaCuotaNo: 'Esta cuota no permite hacerla tu clase fija: la reservás cuando quieras venir.',

  // ── «Y cuando la tengas», en la pestaña aún vacía: qué pasa después y cómo se deja ──
  luegoTitulo: 'Y cuando la tengas',
  luegoReserva: 'Se te reserva sola cada semana. La verás acá, con tus próximos días.',
  luegoUnDia: '¿Un día no podés? Cancelás solo ese día y tu clase fija sigue.',
  /** Con el ajuste del estudio encendido sale «Dejar mi clase fija»; sin él, no hay botón. */
  luegoDejarla: (desdeLaApp: boolean) => desdeLaApp
    ? '¿Ya no la querés? La dejás acá mismo, con «Dejar mi clase fija».'
    : '¿Ya no la querés? Escribí a tu estudio y te la quita.',

  // ── Su tarjeta, cuando ya la tiene ──
  tarjetaUna: 'Tu clase fija',
  tarjetaVarias: 'Tus clases fijas',
  enPausa: 'Está en pausa: mientras dure no se te reserva la clase. Al terminar la pausa vuelve sola.',
  noPuedo: 'No puedo asistir',
  /** Cuando aún no hay ninguna reservada (recién asignada, o el horario no llega tan lejos). */
  /** «Mis clases → Próximas» solo enseña las primeras; el resto sigue reservado. */
  masReservadas: (n: number) =>
    n === 1
      ? 'Y 1 clase más de tu clase fija, ya reservada: irá apareciendo acá según se acerque.'
      : `Y ${n} clases más de tu clase fija, ya reservadas: irán apareciendo acá según se acerquen.`,
  sinProximas: 'Tu próxima clase se reservará sola en cuanto la programe el estudio.',
  /** Baja, reactivarla o cambiarla: no se hace desde la app, se le escribe al estudio (la fila de Mis clases → Clase fija). */
  cambiarla: 'Cambiarla o dejarla',
  escribir: 'Escribir al estudio',
  escribeAlEstudio: 'Escribí al estudio',
  /** El héroe de Mis clases → Clase fija: con qué se paga (una clase fija va SIEMPRE con cuota, `res-pf-`). */
  vaConTuCuota: 'va con tu cuota',
  // ── «No puedo asistir esta semana» ──
  noPuedoTitulo: '¿No podés asistir?',
  noPuedoSolo: (diaSemana: number, conBolsa = false, conFin = false) =>
    `Solo cancelás esta clase. Tu clase fija de ${losDias(diaSemana)} sigue activa${conBolsa || conFin ? '.' : ' y la semana que viene vuelve a estar reservada.'}`,
  noPuedoATiempo: 'Si cancelás a tiempo y tu cuota limita las clases por semana, se te guarda una clase para recuperar.',
  noPuedoTarde: (horas: number) => `Quedan menos de ${horas} h: es una cancelación tardía y no se te guardará una clase para recuperar.`,
  noPuedoConfirmar: 'Sí, no puedo asistir',
  /** «Cancelar esta clase» y «Dejar el grupo» son cosas distintas: lo segundo se dice aparte, en el mismo diálogo. */
  dejarElGrupo: 'Dejar el grupo',
  dejarElGrupoAyuda: 'Cancelar esta clase no te quita tu clase fija. Si ya no querés venir ningún día, deja el grupo.',
  dejarElGrupoEscribe: 'Para dejar el grupo, escribí a tu estudio.',
  noPuedoMantener: 'Mantener mi clase',
  // ── Dejarla (ella, con confirmación) ──
  dejarBoton: 'Dejar mi clase fija',
  dejarTitulo: '¿Dejar tu clase fija?',
  dejarConfirmar: 'Sí, dejarla',
  dejarMantener: 'Mantenerla',
  dejarCancela: (horas: number) =>
    `Se cancelan las clases que tenés reservadas con ella, sin penalización y sin clase para recuperar, salvo las que quedan a menos de ${horas} h: esas las mantenés. Si de alguna no se puede saber si es de tu clase fija, no se cancela y te lo decimos.`,
  dejarVarios: 'Es una clase fija de varios días: los dejás todos.',
  /** Solo si de verdad se puede: el estudio deja pedirla desde la app y ella tiene cuota (si no, en la ficha no hay interruptor). */
  dejarVuelve: 'Si cambiás de idea, podrás volver a pedirla desde la ficha de la clase (según el sitio que haya).',
  /** Lo que ha pasado de verdad, con las cifras del servidor. */
  dejada: (r: { plazas: number; canceladas: number; mantenidas: number; sinDejar: number; fallidas?: number; sinAtribuir?: number; sinComprobar?: boolean }) => {
    const partes = [r.plazas > 1 ? 'Dejaste tus clases fijas' : 'Dejaste tu clase fija'];
    if (r.canceladas > 0) partes.push(r.canceladas === 1 ? 'se ha cancelado 1 clase reservada' : `se han cancelado ${r.canceladas} clases reservadas`);
    if (r.mantenidas > 0) partes.push(r.mantenidas === 1 ? 'mantenés 1 clase, que ya está dentro del plazo de cancelación' : `mantenés ${r.mantenidas} clases, que ya están dentro del plazo de cancelación`);
    if (r.fallidas) partes.push(r.fallidas === 1 ? '1 clase no se ha podido cancelar: revisala en tus reservas' : `${r.fallidas} clases no se han podido cancelar: revisalas en tus reservas`);
    if (r.sinDejar > 0) partes.push('alguna no se ha podido dejar: habla con tu estudio');
    const aviso = avisoRetirada(r, 'alumna');
    if (aviso) partes.push(aviso);
    return `${partes.join(' · ')}.`;
  },
  /** Con botón de dejarla, lo que queda por hablar con el estudio es cambiarla. */
  cambiarlaDeDiaHora: 'Cambiar de día u hora',

  // ── El calendario del mes ──
  calendarioTitulo: 'Tus días este mes',
  marcaReservada: 'Reservada',
  marcaAsistida: 'Fuiste',
  marcaNoAsistio: 'No fuiste',
  marcaNoVa: 'No vas',
  marcaPausa: 'En pausa',
  marcaSinReservar: 'Sin reservar',
  marcaPendienteSaldo: 'Pendiente de saldo',
  pendienteSaldoAyuda: 'Pendiente de saldo: no te quedan sesiones de esa actividad en ese periodo. Se reserva sola si se libera una; no ocupa sitio ni gasta un pack.',
  /** Un día de su horario con clase y sin reserva: no se promete nada, se dice a quién preguntar. */
  sinReservarAyuda: 'Si un día sale sin reservar, preguntale a tu estudio: puede que la clase esté llena o que tu cuota no la cubra.',
  cambiosTitulo: '¿Un día no podés venir?',
  cambiosCuerpo: 'Tocá ese día en «Próximas semanas». Solo se cancela ese día: tu clase fija sigue igual.',
  cambiosListaEspera: 'Tu sitio queda libre para otra persona: si hay lista de espera, para quien esté en ella.',
} as const;
