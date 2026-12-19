'use client';

// «Subir precios» de Paquetes: el mismo porcentaje a las tarifas que se elijan, con
// la lista de antes → después a la vista ANTES de tocar nada. Cada tarifa se guarda
// con `updatePlan`, como al editarla a mano (misma RLS, misma actividad reciente), y
// lo que no se guardó se dice por su nombre: nunca «todo subido» si fue parcial.
// La cuenta vive en `lib/planes/subida-masiva.ts`.

import { useMemo, useState } from 'react';
import { Loader2, TrendingUp, X } from 'lucide-react';
import { DashboardSheet } from '@/components/ui/dashboard-sheet';
import { useStudio } from '@/lib/studio-context';
import type { PlanTarifa } from '@/lib/types';
import { formatoMoneda, MONEDA_SIMBOLO } from '@/lib/moneda';
import { NOMBRE_TIPO_PLAN } from '@/lib/planes/formulario';
import {
  cuotasConPocoAviso, DIAS_AVISO_SUBIDA, leerPorcentaje, planDeSubida, REDONDEOS, SUBIDA_MAXIMA_PCT, type Redondeo,
} from '@/lib/planes/subida-masiva';
import { cn, hoyEnEstudio, masDias } from '@/lib/utils';
import { LOCALE } from '@/lib/locale';

export function SubirPrecios({ planes, onCerrar, onHecho }: {
  /** Las tarifas que se pueden subir (sin las archivadas). */
  planes: readonly PlanTarifa[];
  onCerrar: () => void;
  /** Lo que se dice al terminar: `error` si algo no se guardó. */
  onHecho: (r: { ok: string } | { error: string }) => void;
}) {
  const { updatePlan, suscripciones } = useStudio();
  const [texto, setTexto] = useState('');
  const [redondeo, setRedondeo] = useState<Redondeo>(100);
  // De serie, las que están a la venta. Una retirada se puede marcar a mano.
  const [elegidas, setElegidas] = useState<Set<string>>(() => new Set(planes.filter(p => p.activo).map(p => p.id)));
  const [guardando, setGuardando] = useState(false);

  const pct = leerPorcentaje(texto);
  const filas = useMemo(() => (pct === null ? [] : planDeSubida(planes, pct, redondeo)), [planes, pct, redondeo]);
  const deFila = new Map(filas.map(f => [f.id, f]));
  const aSubir = filas.filter(f => elegidas.has(f.id) && !f.sinCambio);
  const cuotasASubir = new Set(aSubir.filter(f => planes.find(p => p.id === f.id)?.tipo === 'MENSUAL').map(f => f.id));
  const hayCuotas = cuotasASubir.size > 0;
  // Las que renuevan esta semana: el precio nuevo vale ya, así que su aviso llega con menos de 7 días.
  const hoy = hoyEnEstudio();
  const conPocoAviso = hayCuotas ? cuotasConPocoAviso(suscripciones, cuotasASubir, hoy, masDias(hoy, DIAS_AVISO_SUBIDA)) : 0;

  function alternar(id: string) {
    setElegidas(prev => { const s = new Set(prev); if (s.has(id)) s.delete(id); else s.add(id); return s; });
  }

  async function aplicar() {
    if (guardando || aSubir.length === 0) return;
    setGuardando(true);
    const fallidas: string[] = [];
    let subidas = 0;
    // Una por vez: son pocas, y así cada fallo queda con su nombre.
    for (const f of aSubir) {
      const res = await updatePlan(f.id, { precio: f.despues });
      if (res.ok) subidas++; else fallidas.push(f.nombre);
    }
    setGuardando(false);
    if (fallidas.length === 0) {
      onHecho({ ok: subidas === 1 ? 'Subiste el precio de 1 tarifa' : `Subiste el precio de ${subidas} tarifas` });
    } else {
      onHecho({ error: `${subidas > 0 ? `Se subieron ${subidas}, pero no` : 'No'} se pudo guardar: ${fallidas.join(', ')}. Volvé a intentarlo con esas.` });
    }
  }

  const textoInvalido = texto.trim() !== '' && pct === null;

  return (
    <DashboardSheet
      open onClose={() => { if (!guardando) onCerrar(); }}
      label="Subir precios"
      closeOnBackdropClick={!guardando}
      portal
      sheetClassName="bg-card rounded-2xl w-full max-w-xl shadow-2xl flex flex-col max-h-[92vh]">
      <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-border shrink-0">
        <div className="min-w-0">
          <h2 className="font-bold text-foreground">Subir precios</h2>
          <p className="text-[12px] text-muted-foreground">El mismo porcentaje a varias tarifas a la vez.</p>
        </div>
        <button onClick={onCerrar} disabled={guardando} aria-label="Cerrar"
          className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground disabled:opacity-50">
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-[13px] font-semibold text-foreground">Cuánto suben</span>
            <span className="relative mt-1.5 block">
              <input
                inputMode="decimal" autoFocus value={texto} onChange={e => setTexto(e.target.value)}
                placeholder="Por ejemplo, 8" aria-invalid={textoInvalido} data-testid="subir-precios-pct"
                className={cn('h-11 w-full rounded-xl border bg-card pl-3 pr-9 text-sm text-foreground outline-none focus:border-brand',
                  textoInvalido ? 'border-destructive' : 'border-border')}
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>
            </span>
            {textoInvalido && <span className="mt-1 block text-[12px] text-destructive">Un número entre 0 y {SUBIDA_MAXIMA_PCT}.</span>}
          </label>
          <label className="block">
            <span className="text-[13px] font-semibold text-foreground">Redondear a</span>
            <select
              value={redondeo} onChange={e => setRedondeo(Number(e.target.value) as Redondeo)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-brand">
              {REDONDEOS.map(r => (
                <option key={r} value={r}>{r === 0 ? 'Sin redondear' : `${MONEDA_SIMBOLO} ${r.toLocaleString(LOCALE)}`}</option>
              ))}
            </select>
          </label>
        </div>

        <div>
          <p className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground">Tarifas</p>
          <ul className="divide-y divide-border rounded-xl border border-border">
            {planes.map(p => {
              const f = deFila.get(p.id);
              const marcada = elegidas.has(p.id);
              const gratis = !(Number(p.precio) > 0);
              return (
                <li key={p.id}>
                  <label className={cn('flex items-center gap-3 px-3 py-2.5', gratis ? 'opacity-60' : 'cursor-pointer')}>
                    <input type="checkbox" checked={marcada && !gratis} disabled={gratis || guardando} onChange={() => alternar(p.id)}
                      className="size-4 accent-[var(--brand)]" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium text-foreground">{p.nombre}</span>
                      <span className="block text-[12px] text-muted-foreground">
                        {NOMBRE_TIPO_PLAN[p.tipo]}{!p.activo ? ' · no está a la venta' : ''}{gratis ? ' · gratis, no se sube' : ''}
                        {f?.sinCambio && marcada ? ' · con este redondeo queda igual' : ''}
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-[13px] tabular-nums">
                      <span className={cn(f && !f.sinCambio && marcada ? 'text-muted-foreground line-through' : 'text-foreground')}>
                        {formatoMoneda(Number(p.precio), 'auto')}
                      </span>
                      {f && !f.sinCambio && marcada && (
                        <span className="block font-semibold text-foreground">{formatoMoneda(f.despues, 'auto')}</span>
                      )}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="rounded-xl bg-muted px-3.5 py-3 text-[12.5px] leading-snug text-muted-foreground space-y-1.5">
          <p>El precio nuevo vale para lo que se venda o se renueve desde ahora. Lo que ya está cobrado o pendiente de cobro no cambia.</p>
          {hayCuotas && <p>A los clientes con cuota les llega un aviso con el precio anterior y el nuevo, 7 días antes de su próxima renovación. Si tienen el débito automático de Mercado Pago, se les cobra el precio nuevo.</p>}
          {conPocoAviso > 0 && (
            <p className="text-foreground" data-testid="subir-precios-poco-aviso">
              {conPocoAviso === 1 ? '1 cliente renueva' : `${conPocoAviso} clientes renuevan`} en los próximos 7 días: el precio nuevo
              {conPocoAviso === 1 ? ' le' : ' les'} toca igual, así que se {conPocoAviso === 1 ? 'entera' : 'enteran'} con menos tiempo (y sin aviso
              si {conPocoAviso === 1 ? 'renueva' : 'renuevan'} hoy).
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-border px-5 sm:px-6 py-4 shrink-0">
        <button type="button" onClick={onCerrar} disabled={guardando}
          className="h-11 rounded-xl px-4 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50">
          Cancelar
        </button>
        <button type="button" onClick={() => void aplicar()} disabled={guardando || aSubir.length === 0} data-testid="subir-precios-aplicar"
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-brand-foreground hover:brightness-95 disabled:opacity-50">
          {guardando ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <TrendingUp size={15} aria-hidden />}
          {aSubir.length === 0 ? 'Subir precios' : aSubir.length === 1 ? 'Subir 1 tarifa' : `Subir ${aSubir.length} tarifas`}
        </button>
      </div>
    </DashboardSheet>
  );
}
