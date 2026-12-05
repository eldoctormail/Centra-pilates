'use client';

// Transferencias por confirmar (Argentina, 5-dic-2026): lo que las alumnas avisaron
// «ya transferí» desde su app. Arriba de «Quién me debe», porque es lo primero que
// hay que mirar: hay alguien que cree haber pagado. Cada fila se confirma (el recibo
// se cobra por el servidor, método transferencia) o se rechaza con un motivo (a la
// alumna le llega el aviso y puede volver a pagar).
//
// ⚠️ Nada optimista: la fila sale de la lista cuando el servidor contesta, y la
// lista de recibos se relee (`resetDatosPilates`).

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Banknote, Check, FileText, X } from 'lucide-react';
import { authHeader } from '@/lib/api-client';
import { formatEuro } from '@/lib/utils';
import { useStudio } from '@/lib/studio-context';
import { useRol } from '@/lib/permisos';
import { puedeMoverDinero } from '@/lib/permisos-reglas';
import { FUNCIONES_DE_ESPANA } from '@/lib/locale';
import { MAX_MOTIVO_RECHAZO, type TransferenciaPorConfirmar } from '@/lib/transferencia/reglas';
import type { AvisosCobros } from './use-acciones-recibo';

export function TransferenciasPorConfirmar({ avisos }: { avisos: AvisosCobros }) {
  const rol = useRol();
  const { resetDatosPilates } = useStudio();
  const visible = !FUNCIONES_DE_ESPANA && puedeMoverDinero(rol);
  const [lista, setLista] = useState<TransferenciaPorConfirmar[] | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [rechazando, setRechazando] = useState<{ id: string; motivo: string } | null>(null);

  const cargar = useCallback(async () => {
    try {
      const res = await fetch('/api/cobros/transferencias', { headers: { ...(await authHeader()) } });
      if (!res.ok) return;
      const d = await res.json() as { transferencias?: TransferenciaPorConfirmar[] };
      setLista(d.transferencias ?? []);
    } catch { /* sin red: no se pinta la tarjeta; se vuelve a leer al volver */ }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga al entrar en Cobros
  useEffect(() => { if (visible) void cargar(); }, [visible, cargar]);

  async function resolver(t: TransferenciaPorConfirmar, accion: 'confirmar' | 'rechazar' | 'descartar', motivo?: string) {
    if (ocupado) return;
    setOcupado(t.id);
    try {
      const res = await fetch('/api/cobros/transferencias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(await authHeader()) },
        body: JSON.stringify({ id: t.id, accion, motivo }),
      });
      const d = await res.json().catch(() => null) as { ok?: boolean; error?: string; aviso?: string; yaResuelto?: boolean } | null;
      if (!res.ok || !d?.ok) {
        avisos.error(d?.error ?? 'No se pudo guardar. Intentalo otra vez.');
        if (d?.yaResuelto) await cargar();
        return;
      }
      setRechazando(null);
      if (accion === 'confirmar') avisos.ok(d.aviso ?? `${t.esCompra ? 'Entregado' : 'Cobrado'}: ${t.concepto} de ${t.socia}`);
      else if (accion === 'rechazar') avisos.ok(`Le avisamos a ${t.socia} que no encontraste la transferencia`);
      else avisos.ok('Quitado de la lista');
      await cargar();
      if (accion === 'confirmar') resetDatosPilates();
    } catch {
      avisos.error('No hay conexión. Intentalo otra vez.');
    } finally {
      setOcupado(null);
    }
  }

  if (!visible || !lista || lista.length === 0) return null;
  const total = lista.filter(t => !t.yaNoSeDebe).reduce((s, t) => s + t.importe, 0);

  return (
    <section id="transferencias" aria-label="Transferencias por confirmar" data-testid="transferencias-por-confirmar"
      className="rounded-2xl border border-[color:var(--warning)] bg-card p-4">
      <header className="mb-2 flex flex-wrap items-baseline gap-x-2">
        <Banknote size={16} aria-hidden className="self-center text-[color:var(--warning)]" />
        <h2 className="text-[15px] font-semibold text-foreground">
          Transferencias por confirmar · {lista.length}
        </h2>
        {total > 0 && <span className="text-[13px] text-muted-foreground tabular-nums">{formatEuro(total)}</span>}
      </header>
      <p className="mb-3 text-[13px] text-muted-foreground">
        Fijate en tu banco si te llegó cada una. Al confirmarla, el recibo queda cobrado y le avisamos.
      </p>
      <ul className="divide-y divide-border">
        {lista.map(t => (
          <li key={t.id} className="py-3" data-testid="transferencia-fila">
            <div className="flex flex-wrap items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-foreground">
                  <Link href={`/clientas/${t.socioId}`} className="hover:underline">{t.socia}</Link>
                  {' · '}<span className="tabular-nums">{formatEuro(t.importe)}</span>
                </p>
                <p className="text-[12.5px] text-muted-foreground">
                  {t.concepto} · avisó el {new Date(t.creadoEn).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}
                </p>
                {t.nota && <p className="mt-1 text-[12.5px] text-foreground">«{t.nota}»</p>}
                {t.comprobanteUrl ? (
                  <a href={t.comprobanteUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-[12.5px] font-semibold text-foreground underline">
                    <FileText size={13} aria-hidden /> Ver comprobante{t.comprobantePdf ? ' (PDF)' : ''}
                  </a>
                ) : <p className="mt-1 text-[12.5px] text-muted-foreground">Sin comprobante adjunto</p>}
                {t.yaNoSeDebe && (
                  <p className="mt-1 text-[12.5px] font-medium text-[color:var(--warning)]">
                    Ese recibo ya no se debe (se cobró por otro lado o se anuló). Si la transferencia entró igual, devolvésela.
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {t.yaNoSeDebe ? (
                  <button type="button" disabled={!!ocupado} onClick={() => void resolver(t, 'descartar')}
                    className="zona-tactil inline-flex min-h-9 items-center gap-1 rounded-lg border border-border px-3 text-[13px] font-semibold text-foreground disabled:opacity-50">
                    Quitar de la lista
                  </button>
                ) : (
                  <>
                    <button type="button" disabled={!!ocupado} onClick={() => void resolver(t, 'confirmar')} data-testid="transferencia-confirmar"
                      className="zona-tactil inline-flex min-h-9 items-center gap-1 rounded-lg bg-primary px-3 text-[13px] font-semibold text-primary-foreground disabled:opacity-50">
                      <Check size={14} aria-hidden /> {ocupado === t.id ? 'Guardando…' : 'Me llegó'}
                    </button>
                    <button type="button" disabled={!!ocupado} onClick={() => setRechazando({ id: t.id, motivo: '' })}
                      className="zona-tactil inline-flex min-h-9 items-center gap-1 rounded-lg border border-border px-3 text-[13px] font-semibold text-foreground disabled:opacity-50">
                      <X size={14} aria-hidden /> No me llegó
                    </button>
                  </>
                )}
              </div>
            </div>
            {rechazando?.id === t.id && (
              <div className="mt-3 space-y-2 rounded-xl bg-muted p-3">
                <label className="block text-[12.5px] font-medium text-foreground">
                  ¿Qué le decimos? (opcional)
                  <textarea
                    className="mt-1 w-full rounded-lg border border-border bg-card p-2 text-[13px]"
                    rows={2} maxLength={MAX_MOTIVO_RECHAZO} value={rechazando.motivo}
                    onChange={e => setRechazando({ id: t.id, motivo: e.target.value })}
                    placeholder="Por ejemplo: no vemos ninguna transferencia por ese importe"
                  />
                </label>
                <div className="flex gap-2">
                  <button type="button" disabled={!!ocupado} onClick={() => void resolver(t, 'rechazar', rechazando.motivo)}
                    className="zona-tactil inline-flex min-h-9 items-center rounded-lg bg-destructive px-3 text-[13px] font-semibold text-destructive-foreground disabled:opacity-50">
                    Avisarle que no llegó
                  </button>
                  <button type="button" onClick={() => setRechazando(null)} className="zona-tactil inline-flex min-h-9 items-center rounded-lg px-3 text-[13px] font-semibold text-muted-foreground">
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
