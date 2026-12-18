'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { StudentShell } from '@/components/student/shell/StudentShell';
import { PageHeader } from '@/components/student/shell/PageHeader';
import { useEstudio, usePortalHref } from '@/components/student/contexto';
import { useAsync } from '@/lib/student/useAsync';
import { EmptyState, ErrorState, Skeleton } from '@/components/student/ui/States';
import { Button } from '@/components/student/ui/Button';
import { catalogo } from '@/lib/student/catalogo';
import { proyectarClases } from '@/lib/student/mapeo';
import { etiquetaDia, euros, hoyISO } from '@/lib/student/formato';
import { fechaEnZona, horaEnZona } from '@/lib/student/agenda-instructora';
import { cancelarPara, comprarPara, getFamilia, reservarPara, type PersonaACargoPortal } from '@/lib/student/familia';
import { pasarelaEsMercadoPago } from '@/lib/mercadopago/config';

// Perfil → Mi familia (cuentas familiares, lib/familia/reglas.ts).
//
// Las personas que el estudio puso a su cargo (su hija, su pareja): sus próximas clases
// (con «Cancelar»), sus packs, «Reservar una clase» y «Comprarle un pack». Cada persona
// usa SU PROPIO pack. Todo lo decide el servidor, que vuelve a comprobar que esa persona
// esté a cargo de quien entra; esta pantalla solo pide y cuenta qué pasó.
//
// Para no inventar un segundo horario, «Reservar una clase» lista las clases del mismo
// catálogo que la pestaña Reservar, y el servidor aplica las reglas de siempre (cupo,
// pack, antelación, firma) a la persona por la que se reserva.

const DIAS_A_LA_VISTA = 14;

export default function FamiliaPage() {
  const { estudio } = useEstudio();
  const href = usePortalHref();
  const router = useRouter();
  const cargar = useCallback(async () => {
    const [personas, d] = await Promise.all([getFamilia(estudio.id), catalogo(estudio.slug)]);
    const hoy = hoyISO();
    const ahora = Date.now();
    const clases = d ? proyectarClases(d)
      .filter((c) => new Date(c.inicio).getTime() > ahora && c.fecha <= sumarDias(hoy, DIAS_A_LA_VISTA))
      .sort((a, b) => a.inicio.localeCompare(b.inicio)) : [];
    const planes = (d?.planesTarifa ?? []).filter((p) => p.activo && p.precio > 0 && p.esPrueba !== true);
    return { personas, clases, planes };
  }, [estudio.id, estudio.slug]);
  const { data, estado, reintentar } = useAsync(cargar, (x) => x.personas.length === 0);
  // Lo que pasó, en verde si salió y en rojo (role="alert") si no: dos avisadores para que no se confundan.
  const [aviso, setAviso] = useState<{ texto: string; error?: boolean } | null>(null);
  const avisarError = (texto: string) => setAviso({ texto, error: true });
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [abierta, setAbierta] = useState<{ personaId: string; que: 'reservar' | 'comprar' } | null>(null);
  const [acepta, setAcepta] = useState(false);
  const pagaConMp = pasarelaEsMercadoPago();

  async function reservar(p: PersonaACargoPortal, sesionId: string) {
    setOcupado(sesionId);
    const r = await reservarPara(estudio.id, p.id, sesionId);
    setOcupado(null);
    if (!r.ok) {
      if (r.sesionCaducada) { router.push(href('/acceso/login')); return; }
      avisarError(r.error);
      return;
    }
    setAviso({ texto: `Listo, reservaste para ${p.nombre}.` });
    setAbierta(null);
    reintentar();
  }

  async function cancelar(p: PersonaACargoPortal, reservaId: string) {
    setOcupado(reservaId);
    const r = await cancelarPara(estudio.id, p.id, reservaId);
    setOcupado(null);
    if (!r.ok) {
      if (r.sesionCaducada) { router.push(href('/acceso/login')); return; }
      avisarError(r.error);
      return;
    }
    setAviso({ texto: `Cancelaste la clase de ${p.nombre}.` });
    reintentar();
  }

  async function comprar(p: PersonaACargoPortal, planId: string) {
    setOcupado(planId);
    const r = await comprarPara(estudio.id, p.id, planId, acepta);
    if (!r.ok) { setOcupado(null); avisarError(r.error); return; }
    window.location.assign(r.url);
  }

  return (
    <StudentShell>
      <PageHeader titulo="Mi familia" back />
      <div className="px stack" style={{ ['--gap' as string]: 'var(--s-3)', marginTop: 14, maxWidth: 560, marginInline: 'auto' }}>
        {estado === 'loading' && (<><Skeleton h={120} r={16} /><Skeleton h={120} r={16} /></>)}
        {(estado === 'error' || estado === 'offline') && (
          <ErrorState cuerpo={estado === 'offline' ? 'Sin conexión. Cuando vuelvas a tener, probá otra vez.' : undefined} onRetry={reintentar} />
        )}
        {estado === 'empty' && (
          <EmptyState
            ilustracion="tienda"
            titulo="Todavía no tenés a nadie a cargo"
            cuerpo={`Si reservás por tu hija o tu pareja, pedile a ${estudio.nombre} que las una a tu cuenta. Después las vas a ver acá.`}
            accion="Escribir al estudio"
            href={href('/mensajes')}
          />
        )}

        {aviso && (
          <p role={aviso.error ? 'alert' : 'status'} className="card card--pad t-small" style={{ margin: 0, fontWeight: 600, color: aviso.error ? 'var(--danger, #b42318)' : undefined }}>
            {aviso.texto}
          </p>
        )}

        {data && data.personas.map((p) => {
          const abiertaAqui = abierta?.personaId === p.id ? abierta.que : null;
          return (
            <section key={p.id} className="card card--pad" data-testid="persona-a-cargo">
              <h2 className="t-title" style={{ margin: 0 }}>{p.nombre}</h2>
              {p.relacion && <p className="t-meta" style={{ margin: '2px 0 0' }}>{p.relacion}</p>}

              <h3 className="t-label" style={{ margin: '14px 0 6px' }}>Próximas clases</h3>
              {p.reservas.length === 0 ? (
                <p className="t-meta" style={{ margin: 0 }}>No tiene clases reservadas.</p>
              ) : (
                <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {p.reservas.map((r) => (
                    <li key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                      <span className="t-small">
                        <b>{r.clase}</b> · {etiquetaDia(fechaEnZona(r.inicio))} {horaEnZona(r.inicio)}
                        {r.estado === 'LISTA_ESPERA' ? ' · en lista de espera' : r.estado === 'PENDIENTE_APROBACION' ? ' · esperando confirmación' : ''}
                      </span>
                      <Button variant="ghost" size="sm" loading={ocupado === r.id} disabled={!!ocupado} onClick={() => void cancelar(p, r.id)}>Cancelar</Button>
                    </li>
                  ))}
                </ul>
              )}

              <h3 className="t-label" style={{ margin: '14px 0 6px' }}>Sus packs</h3>
              {p.packs.length === 0 ? (
                <p className="t-meta" style={{ margin: 0 }}>No tiene ningún pack activo.</p>
              ) : (
                <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {p.packs.map((b) => (
                    <li key={b.id} className="t-small">
                      <b>{b.nombre}</b>
                      {b.sesionesRestantes !== null ? ` · le quedan ${b.sesionesRestantes} ${b.sesionesRestantes === 1 ? 'clase' : 'clases'}` : ''}
                      {b.vence ? ` · vence ${etiquetaDia(b.vence.slice(0, 10))}` : ''}
                    </li>
                  ))}
                </ul>
              )}

              <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                <Button size="sm" variant={abiertaAqui === 'reservar' ? 'secondary' : 'primary'} onClick={() => setAbierta(abiertaAqui === 'reservar' ? null : { personaId: p.id, que: 'reservar' })}>
                  Reservar una clase
                </Button>
                {pagaConMp && data.planes.length > 0 && (
                  <Button size="sm" variant="secondary" onClick={() => { setAcepta(false); setAbierta(abiertaAqui === 'comprar' ? null : { personaId: p.id, que: 'comprar' }); }}>
                    Comprarle un pack
                  </Button>
                )}
              </div>

              {abiertaAqui === 'reservar' && (
                <div style={{ marginTop: 12 }}>
                  <p className="t-meta" style={{ margin: '0 0 8px' }}>Se usa el pack de {p.nombre}. Si no tiene uno que sirva, el estudio te lo va a decir.</p>
                  {data.clases.length === 0 ? (
                    <p className="t-meta" style={{ margin: 0 }}>No hay clases en las próximas dos semanas.</p>
                  ) : (
                    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 360, overflowY: 'auto' }}>
                      {data.clases.map((c) => (
                        <li key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                          <span className="t-small"><b>{c.nombre}</b> · {etiquetaDia(c.fecha)} {c.hora}{c.plazasLibres <= 0 ? ' · completa' : ''}</span>
                          <Button size="sm" loading={ocupado === c.id} disabled={!!ocupado} onClick={() => void reservar(p, c.id)}>Reservar</Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {abiertaAqui === 'comprar' && (
                <div style={{ marginTop: 12 }}>
                  <p className="t-meta" style={{ margin: '0 0 8px' }}>El pack queda a nombre de {p.nombre}. Pagás vos con Mercado Pago.</p>
                  <label className="t-small" style={{ display: 'flex', gap: 8, alignItems: 'flex-start', margin: '0 0 10px' }}>
                    <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
                    <span>Acepto las condiciones del servicio y la política de privacidad del estudio.</span>
                  </label>
                  <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {data.planes.map((pl) => (
                      <li key={pl.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                        <span className="t-small"><b>{pl.nombre}</b> · {euros(pl.precio)}</span>
                        <Button size="sm" loading={ocupado === pl.id} disabled={!!ocupado || !acepta} onClick={() => void comprar(p, pl.id)}>Comprar</Button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </StudentShell>
  );
}

function sumarDias(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
