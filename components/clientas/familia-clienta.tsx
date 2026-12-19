'use client';

// Cuentas familiares en la ficha de una clienta (lib/familia/reglas.ts).
//
// La dueña o recepción une dos fichas: esta clienta como TITULAR y otra como persona A
// SU CARGO (o, al revés, se ve de quién está a cargo ella). La titular, desde su app,
// reserva, cancela y le compra packs a esa persona. Cada una sigue con su propio pack.
//
// Todo va por `/api/clientas/familia` (service_role, estudio de la sesión): la tabla no
// se lee desde el navegador.

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus, Users, X } from 'lucide-react';
import { TarjetaFicha } from '@/components/clientas/piezas';
import { authHeader } from '@/lib/api-client';
import { RELACIONES, type Relacion } from '@/lib/familia/reglas';
import type { FamiliaDeClienta } from '@/lib/familia/servidor';

type Candidata = { id: string; nombre: string };

async function llamar(metodo: 'GET' | 'POST', cuerpoOQuery: Record<string, string | null>): Promise<{ ok: boolean; datos: unknown }> {
  try {
    const url = metodo === 'GET' ? `/api/clientas/familia?${new URLSearchParams(cuerpoOQuery as Record<string, string>)}` : '/api/clientas/familia';
    const res = await fetch(url, {
      method: metodo,
      headers: { ...(metodo === 'POST' ? { 'Content-Type': 'application/json' } : {}), ...(await authHeader()) },
      ...(metodo === 'POST' ? { body: JSON.stringify(cuerpoOQuery) } : {}),
    });
    return { ok: res.ok, datos: await res.json().catch(() => null) };
  } catch {
    return { ok: false, datos: { error: 'No se pudo contactar con el servidor' } };
  }
}

const errorDe = (d: unknown, porDefecto: string) =>
  (d && typeof d === 'object' && 'error' in d && typeof (d as { error: unknown }).error === 'string') ? (d as { error: string }).error : porDefecto;

export function FamiliaClienta({ socioId, nombre, candidatas, puedeCambiar, onToast }: {
  socioId: string;
  /** Su nombre de pila, para los textos. */
  nombre: string;
  /** Las demás clientas del estudio (sin ella), para elegir a quién poner a su cargo. */
  candidatas: readonly Candidata[];
  puedeCambiar: boolean;
  onToast: (texto: string) => void;
}) {
  const [familia, setFamilia] = useState<FamiliaDeClienta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [agregando, setAgregando] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [elegida, setElegida] = useState<string>('');
  const [relacion, setRelacion] = useState<Relacion>('Hija');
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    const r = await llamar('GET', { socioId });
    if (r.ok) { setFamilia(r.datos as FamiliaDeClienta); setError(null); } else setError(errorDe(r.datos, 'No se pudo leer la familia.'));
  }, [socioId]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial desde el servidor, al abrir la ficha.
  useEffect(() => { void cargar(); }, [cargar]);

  const opciones = useMemo(() => {
    const yaEstan = new Set([socioId, ...(familia?.aCargo ?? []).map((p) => p.id), familia?.titular?.id].filter(Boolean));
    const q = busqueda.trim().toLowerCase();
    return candidatas.filter((c) => !yaEstan.has(c.id) && (!q || c.nombre.toLowerCase().includes(q))).slice(0, 30);
  }, [candidatas, familia, busqueda, socioId]);

  async function agregar() {
    if (!elegida) return;
    setGuardando(true);
    const r = await llamar('POST', { accion: 'vincular', titularId: socioId, aCargoId: elegida, relacion });
    setGuardando(false);
    if (!r.ok) { setError(errorDe(r.datos, 'No se pudo guardar.')); return; }
    setAgregando(false); setElegida(''); setBusqueda('');
    onToast('Listo: ya puede reservar por esa persona desde su app');
    void cargar();
  }

  async function quitar(aCargoId: string) {
    const r = await llamar('POST', { accion: 'quitar', aCargoId });
    if (!r.ok) { setError(errorDe(r.datos, 'No se pudo quitar.')); return; }
    onToast('Vínculo quitado');
    void cargar();
  }

  const aCargo = familia?.aCargo ?? [];
  const titular = familia?.titular ?? null;
  // Quien está a cargo de alguien no puede tener gente a su cargo: no se le ofrece agregar.
  const puedeAgregar = puedeCambiar && !titular;

  return (
    <TarjetaFicha
      titulo="Familia"
      icono={<Users size={16} />}
      accion={puedeAgregar && !agregando ? (
        <button type="button" onClick={() => setAgregando(true)} aria-label="Agregar a la familia" className="zona-tactil inline-flex items-center gap-1 text-[12.5px] font-semibold text-foreground hover:underline underline-offset-2">
          <Plus size={12} aria-hidden /> Agregar
        </button>
      ) : undefined}
    >
      <div className="space-y-2.5 text-[13px]">
        {titular && (
          <div className="flex items-center justify-between gap-2">
            <p className="text-foreground">
              A cargo de <Link href={`/clientas/${encodeURIComponent(titular.id)}`} className="font-semibold underline underline-offset-2">{titular.nombre}</Link>
              {titular.relacion ? <span className="text-muted-foreground"> · {titular.relacion}</span> : null}
            </p>
            {puedeCambiar && (
              <button type="button" onClick={() => void quitar(socioId)} className="zona-tactil text-[12px] font-medium text-muted-foreground hover:text-destructive">Quitar</button>
            )}
          </div>
        )}
        {aCargo.length > 0 && (
          <ul className="space-y-1.5">
            {aCargo.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2">
                <span>
                  <Link href={`/clientas/${encodeURIComponent(p.id)}`} className="font-semibold text-foreground underline underline-offset-2">{p.nombre}</Link>
                  {p.relacion ? <span className="text-muted-foreground"> · {p.relacion}</span> : null}
                </span>
                {puedeCambiar && (
                  <button type="button" onClick={() => void quitar(p.id)} aria-label={`Quitar a ${p.nombre} de la familia`} className="zona-tactil rounded-full p-1 text-muted-foreground hover:text-destructive">
                    <X size={14} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {familia && !titular && aCargo.length === 0 && !agregando && (
          <p className="text-muted-foreground">
            Si {nombre} reserva por su hija o su pareja, agregala acá. Desde su app va a poder reservar, cancelar y comprarle packs. Cada una usa su propio pack.
          </p>
        )}
        {aCargo.length > 0 && (
          <p className="text-[12px] text-muted-foreground">{nombre} reserva, cancela y compra packs por estas personas desde su app. Cada una usa su propio pack.</p>
        )}

        {agregando && (
          <div className="space-y-2 rounded-xl border border-border p-3">
            <label className="block text-[12px] font-semibold text-foreground" htmlFor={`familia-buscar-${socioId}`}>¿Quién queda a cargo de {nombre}?</label>
            <input
              id={`familia-buscar-${socioId}`}
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar clienta"
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-[13px] outline-none focus:border-brand"
            />
            <select
              value={elegida}
              onChange={(e) => setElegida(e.target.value)}
              aria-label="Clienta"
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-[13px]"
            >
              <option value="">Elegí una clienta</option>
              {opciones.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
            <select
              value={relacion}
              onChange={(e) => setRelacion(e.target.value as Relacion)}
              aria-label="Relación"
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-[13px]"
            >
              {RELACIONES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <p className="text-[12px] text-muted-foreground">Si todavía no tiene ficha, creala primero desde Clientas (puede ser sin email).</p>
            <div className="flex gap-2">
              <button type="button" disabled={!elegida || guardando} onClick={() => void agregar()} className="rounded-lg bg-brand px-3 py-1.5 text-[12.5px] font-semibold text-brand-foreground disabled:opacity-50">
                {guardando ? 'Guardando…' : 'Agregar a la familia'}
              </button>
              <button type="button" onClick={() => { setAgregando(false); setError(null); }} className="rounded-lg border border-border px-3 py-1.5 text-[12.5px] font-semibold text-foreground">Cancelar</button>
            </div>
          </div>
        )}
        {error && <p role="alert" className="text-[12.5px] text-destructive">{error}</p>}
      </div>
    </TarjetaFicha>
  );
}
