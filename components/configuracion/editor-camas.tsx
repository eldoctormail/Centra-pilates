'use client';

// Editor de camas de una sala: la cuadrícula que ve la alumna en «Elegí tu
// sitio» (app y /reservar) y recepción en el mapa de la clase. La dueña toca un
// casillero vacío para poner una cama y toca una cama para cambiarle el número,
// el tipo, dejarla fuera de uso o quitarla. Nada se escribe hasta «Guardar».
// La lógica (numeración, validación, qué cambió) vive en lib/salas/camas.ts.

import { useMemo, useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Toggle, btnPrimary, btnSecondary, inputCls } from '@/components/configuracion/estilos';
import { useStudio } from '@/lib/studio-context';
import { dbUsoFuturoDeCamas } from '@/lib/supabase-data';
import type { Sala } from '@/lib/types';
import type { MostrarToast } from '@/components/ui/toast';
import { cn, uid } from '@/lib/utils';
import {
  LIMITE_COLUMNAS, LIMITE_FILAS, TIPOS_CAMA, avisoCamasEnUso, camaEn, camasParaEditar, cambiarCama,
  diferenciasDeCamas, etiquetaTipoCama, hayCambios, ponerCama, problemaDeCamas, puedeQuitarColumna,
  puedeQuitarFila, sacarCama, tamanoInicial, type Cama, type TipoCama,
} from '@/lib/salas/camas';

export function EditorCamas({ sala, onClose, showToast }: { sala: Sala; onClose: () => void; showToast: MostrarToast }) {
  const { spots, guardarCamasDeSala } = useStudio();

  // Lo guardado al abrir: contra esto se calcula qué escribir.
  const originales = useMemo(() => camasParaEditar(spots.filter(s => s.salaId === sala.id)), [spots, sala.id]);
  const [camas, setCamas] = useState<Cama[]>(originales);
  const [tamano, setTamano] = useState(() => tamanoInicial(originales));
  const [tipoNuevo, setTipoNuevo] = useState<TipoCama>(() => originales[0]?.tipo ?? 'REFORMER');
  const [elegida, setElegida] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const cama = elegida ? camas.find(c => c.id === elegida) ?? null : null;
  const activas = camas.filter(c => c.activo).length;
  const idsGuardados = useMemo(() => new Set(originales.map(c => c.id)), [originales]);

  function tocarCasillero(fila: number, columna: number) {
    setError(null);
    const hay = camaEn(camas, fila, columna);
    if (hay) { setElegida(hay.id === elegida ? null : hay.id); return; }
    const id = `spot-${uid()}`;
    setCamas(prev => ponerCama(prev, fila, columna, tipoNuevo, id));
    setElegida(id);
  }

  // Una cama ya guardada solo se quita si no tiene a nadie de acá en adelante.
  // Se mira al tocar «Quitar» y otra vez al guardar (entre medio alguien pudo reservarla).
  async function quitar(c: Cama) {
    setError(null);
    if (idsGuardados.has(c.id)) {
      setOcupado(true);
      const r = await dbUsoFuturoDeCamas([c.id]);
      setOcupado(false);
      if (!r.ok) { setError(r.error); return; }
      const u = r.uso[c.id];
      if (u) { setError(avisoCamasEnUso([{ nombre: c.nombre, ...u }])); return; }
    }
    setCamas(prev => sacarCama(prev, c.id));
    setElegida(null);
  }

  async function guardar() {
    const problema = problemaDeCamas(camas);
    if (problema) { setError(problema); return; }
    const cambios = diferenciasDeCamas(originales, camas);
    if (!hayCambios(cambios)) { onClose(); return; }
    setOcupado(true);
    setError(null);
    if (cambios.borradas.length > 0) {
      const r = await dbUsoFuturoDeCamas(cambios.borradas);
      if (!r.ok) { setOcupado(false); setError(r.error); return; }
      const enUso = cambios.borradas
        .filter(id => r.uso[id])
        .map(id => ({ nombre: originales.find(c => c.id === id)?.nombre ?? '', ...r.uso[id] }));
      const aviso = avisoCamasEnUso(enUso);
      if (aviso) { setOcupado(false); setError(aviso); return; }
    }
    const res = await guardarCamasDeSala(sala.id, cambios);
    setOcupado(false);
    if (!res.ok) { setError(res.error); return; }
    showToast(`Camas de «${sala.nombre}» guardadas`);
    onClose();
  }

  const filas = Array.from({ length: tamano.filas }, (_, i) => i);
  const columnas = Array.from({ length: tamano.columnas }, (_, i) => i);

  return (
    <Dialog open onOpenChange={open => { if (!open && !ocupado) onClose(); }}>
      <DialogContent className="sm:max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Camas de «{sala.nombre}»</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-[13px]">
          <p className="text-muted-foreground">
            Armá la sala como la ve el cliente desde la puerta. Tocá un casillero vacío para poner una cama y
            tocá una cama para cambiarle el número o el tipo. Así el cliente puede elegir su lugar al reservar
            y recepción ve quién está en cada cama.
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <div className="flex items-center gap-1.5" role="group" aria-label="Tipo de las camas nuevas">
              <span className="text-[12px] text-muted-foreground mr-1">Las nuevas son:</span>
              {TIPOS_CAMA.map(t => (
                <button key={t.valor} type="button" onClick={() => setTipoNuevo(t.valor)}
                  aria-pressed={tipoNuevo === t.valor}
                  className={cn('px-2.5 py-1 rounded-full border text-[12px] font-medium transition-colors',
                    tipoNuevo === t.valor ? 'bg-foreground text-background border-foreground' : 'border-border text-muted-foreground hover:bg-muted')}>
                  {t.etiqueta}
                </button>
              ))}
            </div>
            <Contador etiqueta="Filas" valor={tamano.filas}
              menos={puedeQuitarFila(camas, tamano.filas) ? () => setTamano(t => ({ ...t, filas: t.filas - 1 })) : undefined}
              mas={tamano.filas < LIMITE_FILAS ? () => setTamano(t => ({ ...t, filas: t.filas + 1 })) : undefined} />
            <Contador etiqueta="Columnas" valor={tamano.columnas}
              menos={puedeQuitarColumna(camas, tamano.columnas) ? () => setTamano(t => ({ ...t, columnas: t.columnas - 1 })) : undefined}
              mas={tamano.columnas < LIMITE_COLUMNAS ? () => setTamano(t => ({ ...t, columnas: t.columnas + 1 })) : undefined} />
          </div>

          <div className="rounded-2xl bg-muted p-3">
            <p className="mb-2 rounded-lg bg-card py-1 text-center text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              Frente · espejo e instructor
            </p>
            <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${tamano.columnas}, minmax(0, 1fr))` }}>
              {filas.map(f => columnas.map(c => {
                const cm = camaEn(camas, f, c);
                if (!cm) {
                  return (
                    <button key={`${f}-${c}`} type="button" onClick={() => tocarCasillero(f, c)}
                      aria-label={`Poner una cama en la fila ${f + 1}, columna ${c + 1}`}
                      className="flex h-14 items-center justify-center rounded-xl border-2 border-dashed border-border text-muted-foreground/60 hover:border-foreground/40 hover:text-foreground transition-colors">
                      <Plus size={14} />
                    </button>
                  );
                }
                const sel = cm.id === elegida;
                return (
                  <button key={cm.id} type="button" onClick={() => tocarCasillero(f, c)}
                    aria-pressed={sel}
                    aria-label={`Cama ${cm.nombre}, ${etiquetaTipoCama(cm.tipo)}${cm.activo ? '' : ', fuera de uso'}`}
                    className={cn('flex h-14 flex-col items-center justify-center rounded-xl border-2 px-1 transition-all',
                      cm.activo ? 'bg-card border-border' : 'bg-muted border-dashed border-border opacity-60',
                      sel && 'ring-2 ring-foreground ring-offset-2 ring-offset-muted')}>
                    <span className={cn('max-w-full truncate text-[13px] font-semibold text-foreground', !cm.activo && 'line-through')}>{cm.nombre}</span>
                    <span className="text-[10px] text-muted-foreground">{cm.activo ? etiquetaTipoCama(cm.tipo) : 'Fuera de uso'}</span>
                  </button>
                );
              }))}
            </div>
            <p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Puerta</p>
          </div>

          {cama && (
            <div className="rounded-xl border border-border p-3 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium text-foreground">Número o nombre</span>
                  <input className={inputCls} value={cama.nombre} maxLength={12}
                    onChange={e => { setError(null); setCamas(prev => cambiarCama(prev, cama.id, { nombre: e.target.value })); }} />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium text-foreground">Tipo</span>
                  <select className={inputCls} value={cama.tipo}
                    onChange={e => setCamas(prev => cambiarCama(prev, cama.id, { tipo: e.target.value as TipoCama }))}>
                    {TIPOS_CAMA.map(t => <option key={t.valor} value={t.valor}>{t.etiqueta}</option>)}
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Toggle on={!cama.activo} ariaLabel="Fuera de uso"
                    onChange={v => setCamas(prev => cambiarCama(prev, cama.id, { activo: !v }))} />
                  <div>
                    <p className="font-medium text-foreground">Fuera de uso</p>
                    <p className="text-[12px] text-muted-foreground">Nadie nueva la puede elegir. Quien ya la tiene, la conserva.</p>
                  </div>
                </div>
                <button type="button" onClick={() => void quitar(cama)} disabled={ocupado}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[12px] font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-50">
                  <Trash2 size={13} /> Quitar cama
                </button>
              </div>
            </div>
          )}

          <p className="text-[12px] text-muted-foreground">
            {activas === 1 ? '1 cama en uso' : `${activas} camas en uso`} · la sala tiene capacidad para {sala.capacidad}.
            {activas > 0 && activas !== sala.capacidad && ' Si no coinciden, revisá la capacidad de la sala: es el tope de reservas de cada clase.'}
          </p>

          {error && (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{error}</p>
          )}

          <div className="flex gap-2">
            <button type="button" className={cn(btnSecondary, 'flex-1 justify-center')} onClick={onClose} disabled={ocupado}>
              Cancelar
            </button>
            <button type="button" className={cn(btnPrimary, 'flex-1 justify-center')} onClick={() => void guardar()} disabled={ocupado}>
              {ocupado ? 'Guardando…' : 'Guardar camas'}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Contador({ etiqueta, valor, menos, mas }: { etiqueta: string; valor: number; menos?: () => void; mas?: () => void }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[12px] text-muted-foreground">{etiqueta}</span>
      <button type="button" onClick={menos} disabled={!menos} aria-label={`Quitar ${etiqueta.toLowerCase().slice(0, -1)}`}
        className="flex h-6 w-6 items-center justify-center rounded-full border border-border disabled:opacity-40">
        <Minus size={12} />
      </button>
      <span className="w-4 text-center font-semibold text-foreground">{valor}</span>
      <button type="button" onClick={mas} disabled={!mas} aria-label={`Agregar ${etiqueta.toLowerCase().slice(0, -1)}`}
        className="flex h-6 w-6 items-center justify-center rounded-full border border-border disabled:opacity-40">
        <Plus size={12} />
      </button>
    </div>
  );
}
