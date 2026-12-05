'use client';

import { useEffect, useState } from 'react';
import { portalAuthHeader } from '@/lib/student/api-publica';
import type { EstadoDebitoAlumna } from '@/lib/mercadopago/debito-cuota-reglas';
import { euros } from '@/lib/student/formato';
import { Button } from '@/components/student/ui/Button';
import { Input } from '@/components/student/ui/Input';
import { useToast } from '@/components/student/ui/Toast';

// Débito automático de la cuota con Mercado Pago (Argentina), debajo de la cuota en Mi plan. Solo aparece si el estudio
// lo ofrece (o si ella ya lo tiene). Lo decide y lo relee el SERVIDOR (`/api/public/debito-cuota`): esta tarjeta no
// dice «activo» hasta que Mercado Pago lo autoriza. Activar la manda a Mercado Pago a autorizarlo; al volver
// (`?debito=1`) se vuelve a preguntar.
//
// ⚠️ Nada optimista: «Activo» y «Dado de baja» los dice la respuesta del servidor, nunca el clic.

async function pedir(studioId: string, suscripcionId: string, cuerpo?: Record<string, unknown>) {
  const auth = await portalAuthHeader();
  const res = cuerpo
    ? await fetch('/api/public/debito-cuota', {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...auth },
      body: JSON.stringify({ studioId, suscripcionId, ...cuerpo }),
    })
    : await fetch(`/api/public/debito-cuota?${new URLSearchParams({ studioId, suscripcionId })}`, { headers: auth, cache: 'no-store' });
  const datos = await res.json().catch(() => null) as (EstadoDebitoAlumna & { url?: string; error?: string }) | null;
  if (!res.ok || !datos) throw new Error(datos?.error ?? 'No pudimos hablar con el servidor. Probá de nuevo.');
  return datos;
}

export function DebitoCuota({ studioId, suscripcionId, alVolver }: { studioId: string; suscripcionId: string; alVolver: boolean }) {
  const { toast } = useToast();
  const [estado, setEstado] = useState<EstadoDebitoAlumna | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enCurso, setEnCurso] = useState<'activar' | 'cancelar' | null>(null);
  const [confirmarBaja, setConfirmarBaja] = useState(false);

  useEffect(() => {
    let vivo = true;
    void pedir(studioId, suscripcionId).then(
      (e) => { if (vivo) setEstado(e); },
      () => { if (vivo) setEstado({ ofrecido: false }); },
    );
    return () => { vivo = false; };
  }, [studioId, suscripcionId]);

  // Vuelta de Mercado Pago: el aviso puede tardar un poco; se dice lo que contesta el servidor.
  useEffect(() => {
    if (!alVolver || !estado?.ofrecido) return;
    if (estado.estado === 'activo') toast('Débito automático activado ✓');
  }, [alVolver, estado, toast]);

  if (!estado?.ofrecido) return null;

  const activar = async () => {
    if (enCurso) return;
    setEnCurso('activar'); setError(null);
    try {
      const r = await pedir(studioId, suscripcionId, { accion: 'activar', email });
      if (!r.url) throw new Error('Mercado Pago no devolvió el enlace. Probá de nuevo.');
      window.location.href = r.url;
    } catch (e) {
      setEnCurso(null);
      setError(e instanceof Error ? e.message : 'No se pudo activar.');
    }
  };
  const cancelar = async () => {
    if (enCurso) return;
    setEnCurso('cancelar'); setError(null);
    try {
      setEstado(await pedir(studioId, suscripcionId, { accion: 'cancelar' }));
      setConfirmarBaja(false);
      toast('Débito automático dado de baja');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo dar de baja.');
    } finally {
      setEnCurso(null);
    }
  };

  const importe = estado.importe ? ` de ${euros(estado.importe)}` : '';
  return (
    <section className="card card--pad stack" data-testid="debito-cuota" style={{ ['--gap' as string]: 'var(--s-2)' }}>
      <p className="t-label" style={{ margin: 0 }}>Débito automático</p>

      {estado.estado === 'activo' && (
        <>
          <p className="t-small" style={{ margin: 0, fontWeight: 700 }}>Activo con Mercado Pago</p>
          <p className="t-meta" style={{ margin: 0 }}>Tu cuota{importe} se cobra sola cada vez que vence. No tenés que hacer nada.</p>
        </>
      )}
      {estado.estado === 'pausado' && (
        <p className="t-meta" style={{ margin: 0 }}>En pausa, como tu cuota. Vuelve a cobrar cuando tu cuota se reanude.</p>
      )}
      {estado.estado === 'pendiente' && (
        <>
          <p className="t-meta" style={{ margin: 0 }}>Falta que lo autorices en Mercado Pago. Hasta entonces no se cobra nada.</p>
          {estado.url && <a className="btn btn--primary btn--sm tap" href={estado.url} data-testid="debito-autorizar">Autorizar en Mercado Pago</a>}
        </>
      )}
      {estado.estado === 'sin' && (
        estado.noDisponible ? (
          <p className="t-meta" style={{ margin: 0 }}>{estado.noDisponible}</p>
        ) : !abierto ? (
          <>
            <p className="t-meta" style={{ margin: 0 }}>Que tu cuota{importe} se pague sola cada mes con Mercado Pago, con tarjeta o con dinero en tu cuenta.</p>
            <Button size="sm" variant="secondary" onClick={() => setAbierto(true)} data-testid="debito-empezar">Activar débito automático</Button>
          </>
        ) : (
          <>
            <Input
              label="Correo de tu cuenta de Mercado Pago" type="email" autoComplete="email" inputMode="email" value={email}
              onChange={(e) => setEmail(e.target.value)} hint="Tiene que ser el mismo con el que entrás a Mercado Pago."
            />
            <p className="t-meta" style={{ margin: 0 }}>
              Te llevamos a Mercado Pago para autorizarlo. Se cobra cuando vence tu cuota (si debés la de este mes, al autorizarlo).
              Lo podés dar de baja cuando quieras desde acá.
            </p>
            <Button loading={enCurso === 'activar'} disabled={!email.trim()} onClick={() => void activar()} data-testid="debito-activar">
              {enCurso === 'activar' ? 'Preparando…' : 'Continuar a Mercado Pago'}
            </Button>
          </>
        )
      )}

      {(estado.estado === 'activo' || estado.estado === 'pausado' || estado.estado === 'pendiente') && (
        confirmarBaja ? (
          <div className="stack" style={{ ['--gap' as string]: 'var(--s-1)' }}>
            <p className="t-meta" style={{ margin: 0 }}>Dejás de pagarla sola: la próxima la vas a pagar desde Recibos. Tu cuota no cambia.</p>
            <div className="row" style={{ ['--gap' as string]: '8px' }}>
              <Button size="sm" variant="danger" loading={enCurso === 'cancelar'} onClick={() => void cancelar()} data-testid="debito-baja-si">Sí, dar de baja</Button>
              <Button size="sm" variant="ghost" disabled={!!enCurso} onClick={() => setConfirmarBaja(false)}>No</Button>
            </div>
          </div>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setConfirmarBaja(true)} data-testid="debito-baja">Dar de baja el débito</Button>
        )
      )}

      {error && <p role="alert" className="field-error" style={{ margin: 0 }}>{error}</p>}
    </section>
  );
}
