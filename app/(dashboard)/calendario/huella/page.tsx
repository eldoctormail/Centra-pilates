'use client';

// Asistencia con lector de huellas ZKTeco.
//
// Vive bajo /calendario, como el control de acceso con QR, porque es lo mismo
// con otra forma de identificarse: la marcación pasa por la misma regla (su
// reserva para la clase de ese momento) y deja su fila en el mismo historial.
// Acá se ve lo propio de la huella: las marcaciones del día con el ID del
// lector, los ID sin vincular, qué ID es qué cliente, el modo de prueba y —solo
// la dueña— el interruptor y los lectores.

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Fingerprint } from 'lucide-react';
import { authHeader } from '@/lib/api-client';
import { useStudio } from '@/lib/studio-context';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Interruptor } from '@/components/ui/interruptor';
import { cn, hoyEnEstudio } from '@/lib/utils';
import { MOTIVO_CORTO, explicacionAcceso, horaAcceso, fechaAcceso } from '@/lib/acceso/textos-acceso';
import type { MotivoAcceso } from '@/lib/acceso/evaluar-acceso';
import type { EstadoHuella, MarcacionDelDia } from '@/lib/huella/config-servidor';
import type { EquipoHuella } from '@/lib/huella/equipos-servidor';
import type { ResultadoMarcacion } from '@/lib/huella/procesar';

type Estado = EstadoHuella & { puedeConfigurar: boolean };

const PUNTO: Record<string, string> = { PERMITIDO: 'bg-success', REVISAR: 'bg-warning', DENEGADO: 'bg-destructive' };
const inputCls = 'rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground';

async function pedir<T>(url: string, init?: RequestInit): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', ...(await authHeader()), ...init?.headers } });
    const data = await res.json().catch(() => null) as (T & { error?: string }) | null;
    if (!res.ok || !data) return { ok: false, error: data?.error ?? 'No se pudo completar. Probá de nuevo.' };
    return { ok: true, data };
  } catch {
    return { ok: false, error: 'Sin conexión. Probá de nuevo.' };
  }
}

const motivoCorto = (m: string | null) => (m ? MOTIVO_CORTO[m as MotivoAcceso] ?? m : 'Procesando…');

export default function AsistenciaHuellaPage() {
  const { socios } = useStudio();
  const [estado, setEstado] = useState<Estado | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    const r = await pedir<Estado>(`/api/huella/config?dia=${hoyEnEstudio()}`, { method: 'GET' });
    if (r.ok) { setEstado(r.data); setError(null); } else setError(r.error);
  }, []);

  // Recepción la deja abierta: se refresca sola cada 15 segundos.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga al montar y cada 15 s
    void cargar();
    const id = setInterval(() => void cargar(), 15_000);
    return () => clearInterval(id);
  }, [cargar]);

  const cabecera = (
    <PageHeader
      title="Asistencia con huella"
      description="Tus clientes marcan con su huella en el lector ZKTeco y Centra les marca la asistencia en la clase que tienen reservada."
      back={{ href: '/calendario/pase', label: 'Volver a control de acceso' }}
    />
  );

  if (!estado) {
    return (
      <div className="p-4 max-w-2xl mx-auto flex flex-col gap-4">
        {cabecera}
        {error ? <p role="alert" className="text-sm font-semibold text-destructive">{error}</p> : <p className="text-sm text-muted-foreground">Cargando…</p>}
      </div>
    );
  }

  const nombrePorPin = new Map(estado.vinculos.map(v => [v.pin, v.nombre]));

  return (
    <div className="p-4 max-w-2xl mx-auto flex flex-col gap-6">
      {cabecera}

      <Encendido estado={estado} onCambio={activa => setEstado(e => e && { ...e, activa })} onError={setAviso} />
      {aviso && <p role="alert" className="text-sm font-semibold text-destructive">{aviso}</p>}

      <section aria-label="Marcaciones de hoy" className="flex flex-col gap-3">
        <h2 className="text-base font-bold text-foreground">Marcaciones de hoy</h2>
        <Marcaciones filas={estado.marcaciones} equipos={estado.equipos} />
        <p className="text-xs text-muted-foreground text-pretty">
          Todo queda también en el{' '}
          <Link href="/calendario/pase" className="font-semibold underline">historial de accesos</Link>, junto a los QR.
          Si alguien marcó sin reserva o con un pago pendiente, no se le marca nada: lo ves acá y decidís vos.
        </p>
      </section>

      <Simulador nombrePorPin={nombrePorPin} onHecho={() => void cargar()} />

      <Vinculos estado={estado} socios={socios} onCambio={() => void cargar()} />

      {estado.puedeConfigurar && <Lectores equipos={estado.equipos} onCambio={() => void cargar()} />}
    </div>
  );
}

function Encendido({ estado, onCambio, onError }: { estado: Estado; onCambio: (a: boolean) => void; onError: (e: string | null) => void }) {
  const [guardando, setGuardando] = useState(false);
  const cambiar = async (activa: boolean) => {
    setGuardando(true);
    onError(null);
    const r = await pedir<{ activa: boolean }>('/api/huella/config', { method: 'PUT', body: JSON.stringify({ activa }) });
    setGuardando(false);
    if (r.ok) onCambio(r.data.activa); else onError(r.error);
  };
  return (
    <div className={cn('rounded-2xl border bg-card p-4 flex items-start gap-3', !estado.activa && 'border-warning/50')}>
      <Fingerprint className="size-6 shrink-0 text-muted-foreground mt-0.5" aria-hidden />
      <div className="flex-1 min-w-0">
        <p id="huella-activa" className="text-sm font-semibold text-foreground">
          {estado.activa ? 'Activada: los lectores dados de alta marcan la asistencia' : 'Desactivada: los lectores no marcan nada'}
        </p>
        <p className="text-sm text-muted-foreground text-pretty">
          {estado.puedeConfigurar
            ? 'Con esto apagado, Centra no procesa ninguna marcación de los lectores. El modo de prueba funciona igual.'
            : 'La activa la dueña del estudio.'}
        </p>
      </div>
      {estado.puedeConfigurar && (
        <Interruptor on={estado.activa} onChange={v => void cambiar(v)} labelledBy="huella-activa" ocupado={guardando} disabled={guardando} />
      )}
    </div>
  );
}

function Marcaciones({ filas, equipos }: { filas: MarcacionDelDia[]; equipos: EquipoHuella[] }) {
  const nombreEquipo = new Map(equipos.map(e => [e.id, e.nombre]));
  if (filas.length === 0) return <p className="text-sm text-muted-foreground py-2">Hoy todavía nadie marcó con su huella.</p>;
  return (
    <ul className="divide-y divide-border rounded-xl border border-border bg-card" data-testid="marcaciones-huella">
      {filas.map(f => (
        <li key={f.id} className="flex items-start gap-3 px-4 py-3" data-resultado={f.resultado ?? 'PENDIENTE'}>
          <span aria-hidden className={cn('mt-1.5 size-2.5 shrink-0 rounded-full', f.resultado ? PUNTO[f.resultado] : 'bg-muted-foreground')} />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-foreground">
              <span className="font-semibold tabular-nums">{horaAcceso(f.marcadaEn)}</span>
              {' · '}
              {f.alumna
                ? <Link href={`/clientas/${encodeURIComponent(f.alumna.id)}`} className="font-semibold hover:underline">{f.alumna.nombre}</Link>
                : <span className="font-semibold">ID {f.pin} sin vincular</span>}
            </p>
            <p className="text-sm text-muted-foreground text-pretty">
              {motivoCorto(f.motivo)}
              {f.clase && <> · {f.clase.nombre} {horaAcceso(f.clase.inicio)}{f.clase.sala ? ` · ${f.clase.sala}` : ''}</>}
              {f.asistenciaMarcada && ' · asistencia marcada'}
            </p>
            <p className="text-xs text-muted-foreground">
              {f.fuente === 'simulador' ? 'Marcación de prueba desde el panel' : nombreEquipo.get(f.fuente) ?? 'Lector dado de baja'} · ID {f.pin}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Simulador({ nombrePorPin, onHecho }: { nombrePorPin: Map<string, string>; onHecho: () => void }) {
  const [pin, setPin] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [res, setRes] = useState<ResultadoMarcacion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const probar = async () => {
    setEnviando(true);
    setError(null);
    setRes(null);
    const r = await pedir<ResultadoMarcacion>('/api/huella/simular', { method: 'POST', body: JSON.stringify({ pin }) });
    setEnviando(false);
    if (r.ok) { setRes(r.data); onHecho(); } else setError(r.error);
  };
  const limpio = pin.trim();
  const quien = limpio ? nombrePorPin.get(/^\d+$/.test(limpio) ? String(Number(limpio)) : limpio) : undefined;
  return (
    <section aria-label="Probar sin lector" className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <h2 className="text-base font-bold text-foreground">Probar sin lector</h2>
      <p className="text-sm text-muted-foreground text-pretty">
        Hace lo mismo que poner el dedo en el lector con ese ID. <strong className="text-foreground">Si tiene reserva para una clase de ahora, le marca la asistencia de verdad</strong>
        {' '}(la podés desmarcar en la lista de la clase).
      </p>
      <form className="flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); if (pin.trim()) void probar(); }}>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold">ID en el lector</span>
          <input value={pin} onChange={e => setPin(e.target.value)} inputMode="numeric" maxLength={24} className={cn(inputCls, 'w-36')} placeholder="Ej.: 23" />
        </label>
        <Button type="submit" disabled={enviando || !pin.trim()}>{enviando ? 'Probando…' : 'Simular marcación'}</Button>
        {quien && <span className="text-sm text-muted-foreground self-center">Es de {quien}</span>}
      </form>
      {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
      {res && (
        <div role="status" className="rounded-xl border border-border p-3 text-sm">
          {res.estado === 'procesada' ? (
            <>
              <p className="font-semibold text-foreground flex items-center gap-2">
                <span aria-hidden className={cn('size-2.5 rounded-full', PUNTO[res.resultado])} />
                {res.alumna?.nombre ?? 'Sin cliente'} · {motivoCorto(res.motivo)}
              </p>
              <p className="text-muted-foreground text-pretty">
                {explicacionAcceso(res.motivo, { clase: res.clase, otraClase: null, plazaFija: null, yaEntroEn: null, avisos: [] })}
                {res.asistenciaMarcada && ' Asistencia marcada.'}
                {res.errorAsistencia && ` No se pudo marcar la asistencia: ${res.errorAsistencia}`}
              </p>
            </>
          ) : (
            <p className="text-muted-foreground">Esa marcación ya estaba registrada.</p>
          )}
        </div>
      )}
    </section>
  );
}

function Vinculos({ estado, socios, onCambio }: {
  estado: Estado;
  socios: { id: string; nombre: string; apellidos?: string | null; borradoEn?: string | null }[];
  onCambio: () => void;
}) {
  const [pin, setPin] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [socioId, setSocioId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const nombre = (s: { nombre: string; apellidos?: string | null }) => [s.nombre, s.apellidos].filter(Boolean).join(' ');
  const opciones = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (q.length < 2 || socioId) return [];
    return socios.filter(s => !s.borradoEn && nombre(s).toLowerCase().includes(q)).slice(0, 8);
  }, [busqueda, socios, socioId]);

  const vincular = async () => {
    if (!socioId) { setError('Elegí a qué cliente corresponde.'); return; }
    setGuardando(true);
    setError(null);
    const r = await pedir<{ ok: true }>('/api/huella/vinculos', { method: 'POST', body: JSON.stringify({ pin, socioId }) });
    setGuardando(false);
    if (!r.ok) { setError(r.error); return; }
    setPin(''); setBusqueda(''); setSocioId(null);
    onCambio();
  };
  const desvincular = async (p: string) => {
    const r = await pedir<{ ok: true }>(`/api/huella/vinculos?pin=${encodeURIComponent(p)}`, { method: 'DELETE' });
    if (!r.ok) setError(r.error); else onCambio();
  };

  return (
    <section aria-label="Clientes vinculados" className="flex flex-col gap-3">
      <h2 className="text-base font-bold text-foreground">Qué ID es cada cliente</h2>
      <p className="text-sm text-muted-foreground text-pretty">
        Cuando registrás la huella de alguien en el lector, el equipo le da un número de usuario (ID). Anotalo acá para que Centra sepa quién es.
        Si tenés más de un lector y en cada uno tiene otro número, vinculá los dos. La huella queda solo en el lector: Centra no la guarda.
      </p>

      {estado.sinVincular.length > 0 && (
        <div className="rounded-xl border border-warning/50 bg-card p-3 flex flex-col gap-2">
          <p className="text-sm font-semibold text-foreground">ID que marcaron y no son de nadie</p>
          <div className="flex flex-wrap gap-2">
            {estado.sinVincular.map(s => (
              <button key={s.pin} type="button" onClick={() => { setPin(s.pin); setSocioId(null); setBusqueda(''); }}
                className="rounded-full border px-3 py-1.5 text-sm font-semibold hover:bg-muted">
                ID {s.pin} · {s.veces} {s.veces === 1 ? 'vez' : 'veces'}, la última el {fechaAcceso(s.ultimaVez)}
              </button>
            ))}
          </div>
        </div>
      )}

      <form className="rounded-xl border bg-card p-3 flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); void vincular(); }}>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold">ID en el lector</span>
          <input value={pin} onChange={e => setPin(e.target.value)} inputMode="numeric" maxLength={24} className={cn(inputCls, 'w-28')} required />
        </label>
        <label className="flex flex-col gap-1 text-sm flex-1 min-w-48 relative">
          <span className="font-semibold">Cliente</span>
          <input
            value={busqueda}
            onChange={e => { setBusqueda(e.target.value); setSocioId(null); }}
            className={inputCls}
            placeholder="Escribí su nombre"
            role="combobox"
            aria-expanded={opciones.length > 0}
            aria-controls="huella-opciones"
            aria-autocomplete="list"
          />
          {opciones.length > 0 && (
            <ul id="huella-opciones" role="listbox" className="absolute top-full left-0 right-0 z-10 mt-1 rounded-lg border bg-card shadow-md">
              {opciones.map(s => (
                <li key={s.id} role="option" aria-selected={false}>
                  <button type="button" className="w-full text-left px-3 py-2 text-sm hover:bg-muted"
                    onClick={() => { setSocioId(s.id); setBusqueda(nombre(s)); }}>
                    {nombre(s)}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </label>
        <Button type="submit" disabled={guardando || !pin.trim()}>{guardando ? 'Guardando…' : 'Vincular'}</Button>
      </form>
      {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}

      {estado.vinculos.length === 0
        ? <p className="text-sm text-muted-foreground">Todavía no vinculaste a nadie.</p>
        : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {estado.vinculos.map(v => (
              <li key={v.pin} className="flex items-center gap-3 px-4 py-2.5">
                <span className="w-16 shrink-0 text-sm font-semibold tabular-nums">ID {v.pin}</span>
                <Link href={`/clientas/${encodeURIComponent(v.socioId)}`} className="flex-1 min-w-0 truncate text-sm hover:underline">{v.nombre}</Link>
                <Button variant="ghost" size="sm" aria-label={`Desvincular el ID ${v.pin}`} onClick={() => void desvincular(v.pin)}>Desvincular</Button>
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}

function Lectores({ equipos, onCambio }: { equipos: EquipoHuella[]; onCambio: () => void }) {
  const [sn, setSn] = useState('');
  const [nombre, setNombre] = useState('');
  const [conToken, setConToken] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [{ host, puerto }, setServidor] = useState({ host: '', puerto: '' });
  useEffect(() => {
    const l = window.location;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- la dirección solo existe en el navegador
    setServidor({ host: l.hostname, puerto: l.port || (l.protocol === 'https:' ? '443' : '80') });
  }, []);

  const alta = async () => {
    setGuardando(true);
    setError(null);
    setToken(null);
    const r = await pedir<{ token: string | null }>('/api/huella/equipos', {
      method: 'POST', body: JSON.stringify({ numeroSerie: sn, nombre: nombre.trim() || undefined, conToken }),
    });
    setGuardando(false);
    if (!r.ok) { setError(r.error); return; }
    setSn(''); setNombre(''); setConToken(false);
    setToken(r.data.token);
    onCambio();
  };
  const cambiar = async (id: string, cambios: Record<string, unknown>) => {
    const r = await pedir<{ token: string | null }>('/api/huella/equipos', { method: 'PATCH', body: JSON.stringify({ id, ...cambios }) });
    if (!r.ok) { setError(r.error); return; }
    if (r.data.token) setToken(r.data.token);
    onCambio();
  };
  const quitar = async (id: string) => {
    const r = await pedir<{ ok: true }>(`/api/huella/equipos?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!r.ok) setError(r.error); else onCambio();
  };

  return (
    <section aria-label="Lectores" className="flex flex-col gap-3">
      <h2 className="text-base font-bold text-foreground">Lectores</h2>
      <div className="rounded-xl border bg-card p-4 text-sm text-muted-foreground flex flex-col gap-1.5 text-pretty">
        <p className="font-semibold text-foreground">Cómo conectar el lector</p>
        <p>1. Tiene que ser un modelo con <strong className="text-foreground">ADMS / Push</strong> (SpeedFace, MB460, K40, F18 con firmware Push…). Si en el menú no aparece «Servidor en la nube» o «ADMS», no lo tiene.</p>
        <p>2. En el equipo: Menú › Comunicación › Configuración del servidor en la nube (o ADMS). Dirección del servidor: <strong className="text-foreground">{host || '…'}</strong>, puerto: <strong className="text-foreground">{puerto || '…'}</strong>. Si tiene la opción de HTTPS, activala solo si Centra va por https.</p>
        <p>3. Dalo de alta acá abajo con su número de serie (está en la etiqueta y en Menú › Información del sistema).</p>
        <p>4. Fijate que la fecha y la hora del lector sean las del estudio: con la hora mal, la marcación no cae en la clase.</p>
      </div>

      <form className="rounded-xl border bg-card p-3 flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); void alta(); }}>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold">Número de serie</span>
          <input value={sn} onChange={e => setSn(e.target.value)} maxLength={40} className={cn(inputCls, 'w-48 uppercase')} required />
        </label>
        <label className="flex flex-col gap-1 text-sm flex-1 min-w-40">
          <span className="font-semibold">Nombre (opcional)</span>
          <input value={nombre} onChange={e => setNombre(e.target.value)} maxLength={60} className={inputCls} placeholder="Lector de la entrada" />
        </label>
        <label className="flex items-center gap-2 text-sm self-center">
          <input type="checkbox" checked={conToken} onChange={e => setConToken(e.target.checked)} />
          Usar token (programa puente)
        </label>
        <Button type="submit" disabled={guardando || !sn.trim()}>{guardando ? 'Guardando…' : 'Dar de alta'}</Button>
      </form>
      {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
      {token && (
        <div role="status" className="rounded-xl border border-warning/50 bg-card p-3 text-sm flex flex-col gap-1">
          <p className="font-semibold text-foreground">Token del programa puente (se muestra una sola vez)</p>
          <code className="break-all rounded bg-muted px-2 py-1 text-foreground">{token}</code>
          <p className="text-muted-foreground">Va en la cabecera <code>Authorization: Bearer …</code> de los envíos a <code>/api/huella/marcaciones</code>. Guardalo ahora: si lo perdés, generá otro.</p>
        </div>
      )}

      {equipos.length === 0
        ? <p className="text-sm text-muted-foreground">Todavía no diste de alta ningún lector.</p>
        : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {equipos.map(e => (
              <li key={e.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="flex-1 min-w-48">
                  <p className="text-sm font-semibold text-foreground">{e.nombre}</p>
                  <p className="text-xs text-muted-foreground">
                    N.º de serie {e.numeroSerie} · {e.ultimoContactoEn ? `última conexión ${fechaAcceso(e.ultimoContactoEn)}, ${horaAcceso(e.ultimoContactoEn)}` : 'todavía no se conectó'}
                    {e.conToken ? ' · con token' : ''}
                  </p>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Interruptor on={e.activo} onChange={v => void cambiar(e.id, { activo: v })} ariaLabel={`${e.nombre}: activo`} />
                  {e.activo ? 'Activo' : 'Pausado'}
                </label>
                <Button variant="ghost" size="sm" onClick={() => void cambiar(e.id, { nuevoToken: true })}>{e.conToken ? 'Nuevo token' : 'Usar token'}</Button>
                <Button variant="ghost" size="sm" onClick={() => void quitar(e.id)}>Quitar</Button>
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}
