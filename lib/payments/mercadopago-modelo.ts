// Centra Payments con Mercado Pago: de un pago de la API de MP a una fila del panel.
//
// Puro (sin red ni base) para poder probarlo. Lo que no tiene equivalente en
// Mercado Pago respecto del panel de Stripe (ingresos al banco conciliados pago
// por pago, verificación de la cuenta dentro del panel) no está acá: el panel
// manda a la cuenta de Mercado Pago.

export interface PagoMpPanel {
  id: number;
  status: string;
  status_detail?: string | null;
  transaction_amount: number;
  transaction_amount_refunded?: number | null;
  currency_id?: string | null;
  date_created?: string | null;
  date_approved?: string | null;
  money_release_date?: string | null;
  money_release_status?: string | null;
  payment_type_id?: string | null;
  payment_method_id?: string | null;
  installments?: number | null;
  description?: string | null;
  payer?: { email?: string | null } | null;
  fee_details?: { type?: string; amount?: number; fee_payer?: string }[] | null;
  transaction_details?: { net_received_amount?: number | null } | null;
}

export type EstadoMp =
  | 'aprobado' | 'pendiente' | 'rechazado' | 'cancelado'
  | 'devuelto' | 'devuelto_parcial' | 'contracargo';

export interface TransaccionMp {
  id: string;
  fecha: string | null;
  estado: EstadoMp;
  importe: number;
  devuelto: number;
  comision: number;
  neto: number;
  /** Cuándo queda disponible la plata en la cuenta de MP (null si no aplica). `liberado`: ya pasó. */
  liberacion: string | null;
  liberado: boolean;
  medio: string;
  cuotas: number;
  descripcion: string | null;
  email: string | null;
  reciboId: string | null;
  clienta: string | null;
}

export interface LocalMp {
  reciboId: string | null;
  clienta: string | null;
}

const redondear = (n: number) => Math.round(n * 100) / 100;

export function estadoMp(p: Pick<PagoMpPanel, 'status' | 'transaction_amount' | 'transaction_amount_refunded'>): EstadoMp {
  const devuelto = Number(p.transaction_amount_refunded) || 0;
  switch (p.status) {
    case 'approved':
    case 'authorized':
      return devuelto > 0 ? 'devuelto_parcial' : 'aprobado';
    case 'refunded':
      return 'devuelto';
    case 'charged_back':
      return 'contracargo';
    case 'rejected':
      return 'rechazado';
    case 'cancelled':
      return 'cancelado';
    default:
      return 'pendiente'; // pending | in_process | in_mediation
  }
}

export const ETIQUETA_ESTADO: Record<EstadoMp, string> = {
  aprobado: 'Aprobado',
  pendiente: 'Pendiente',
  rechazado: 'Rechazado',
  cancelado: 'Cancelado',
  devuelto: 'Devuelto',
  devuelto_parcial: 'Devuelto en parte',
  contracargo: 'Contracargo',
};

const TIPOS: Record<string, string> = {
  credit_card: 'Tarjeta de crédito',
  debit_card: 'Tarjeta de débito',
  prepaid_card: 'Tarjeta prepaga',
  account_money: 'Dinero en cuenta',
  bank_transfer: 'Transferencia',
  ticket: 'Efectivo',
  atm: 'Cajero',
  digital_currency: 'Mercado Crédito',
};

export function etiquetaMedio(tipo?: string | null, metodo?: string | null): string {
  const t = tipo ? TIPOS[tipo] ?? tipo : null;
  const m = metodo && metodo !== 'account_money' ? metodo.toUpperCase() : null;
  if (t && m && tipo !== 'bank_transfer') return `${t} · ${m}`;
  return t ?? m ?? 'Mercado Pago';
}

/** Comisión que paga el estudio: las cuotas de MP a cargo del vendedor. */
export function comisionMp(p: Pick<PagoMpPanel, 'fee_details' | 'transaction_amount' | 'transaction_details'>): number {
  const fees = (p.fee_details ?? []).filter(f => !f.fee_payer || f.fee_payer === 'collector');
  if (fees.length) return redondear(fees.reduce((s, f) => s + (Number(f.amount) || 0), 0));
  const neto = p.transaction_details?.net_received_amount;
  return neto != null ? redondear(Math.max(0, p.transaction_amount - Number(neto))) : 0;
}

export function aTransaccion(p: PagoMpPanel, local?: LocalMp | null, ahora: Date = new Date()): TransaccionMp {
  const estado = estadoMp(p);
  const cobrado = estado === 'aprobado' || estado === 'devuelto_parcial' || estado === 'devuelto';
  const comision = cobrado ? comisionMp(p) : 0;
  const netoApi = p.transaction_details?.net_received_amount;
  const neto = cobrado ? redondear(netoApi != null ? Number(netoApi) : p.transaction_amount - comision) : 0;
  const devuelto = estado === 'devuelto'
    ? redondear(Number(p.transaction_amount_refunded) || p.transaction_amount)
    : redondear(Number(p.transaction_amount_refunded) || 0);
  return {
    id: String(p.id),
    fecha: p.date_approved ?? p.date_created ?? null,
    estado,
    importe: redondear(p.transaction_amount),
    devuelto,
    comision,
    neto,
    liberacion: cobrado ? p.money_release_date ?? null : null,
    liberado: p.money_release_status === 'released'
      || (p.money_release_date != null && new Date(p.money_release_date).getTime() <= ahora.getTime()),
    medio: etiquetaMedio(p.payment_type_id, p.payment_method_id),
    cuotas: Math.max(1, Number(p.installments) || 1),
    descripcion: p.description ?? null,
    email: p.payer?.email ?? null,
    reciboId: local?.reciboId ?? null,
    clienta: local?.clienta ?? null,
  };
}

export interface ResumenMp {
  cobrado: number;
  comisiones: number;
  neto: number;
  devuelto: number;
  /** Neto aprobado que MP todavía no liberó. */
  aLiberar: number;
}

export function resumirMp(ts: readonly TransaccionMp[], ahora: Date = new Date()): ResumenMp {
  const r = { cobrado: 0, comisiones: 0, neto: 0, devuelto: 0, aLiberar: 0 };
  for (const t of ts) {
    if (t.estado !== 'aprobado' && t.estado !== 'devuelto_parcial' && t.estado !== 'devuelto') continue;
    r.cobrado += t.importe;
    r.comisiones += t.comision;
    r.neto += t.neto;
    r.devuelto += t.devuelto;
    const pendiente = !t.liberado && t.liberacion != null && new Date(t.liberacion).getTime() > ahora.getTime();
    if (pendiente && t.estado === 'aprobado') r.aLiberar += t.neto;
  }
  return {
    cobrado: redondear(r.cobrado), comisiones: redondear(r.comisiones), neto: redondear(r.neto),
    devuelto: redondear(r.devuelto), aLiberar: redondear(r.aLiberar),
  };
}

/** Se puede pedir la devolución desde Centra: cobrado entero, sin devolver, y con su recibo. */
export function sePuedeDevolver(t: TransaccionMp): boolean {
  return t.estado === 'aprobado' && t.devuelto === 0 && !!t.reciboId;
}
