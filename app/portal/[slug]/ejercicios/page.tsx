'use client';

import { useCallback } from 'react';
import { StudentShell } from '@/components/student/shell/StudentShell';
import { PageHeader } from '@/components/student/shell/PageHeader';
import { useEstudio, usePortalHref } from '@/components/student/contexto';
import { useAsync } from '@/lib/student/useAsync';
import { EmptyState, ErrorState, Skeleton } from '@/components/student/ui/States';
import { etiquetaDia, hoyISO } from '@/lib/student/formato';
import { fechaEnZona } from '@/lib/student/agenda-instructora';
import { getEjerciciosCasa, type EjerciciosVista } from '@/lib/student/ejercicios-casa';

// Perfil → Ejercicios para casa.
//
// Lo que su instructora (o la dirección) le dejó para practicar entre clases, en
// la nota de la sesión. Es lo ÚNICO de esa nota que ella ve: progreso, alertas y
// plan de la próxima sesión siguen siendo del equipo (lib/datos-salud/ejercicios-casa.ts).
// Sin consentimiento de salud vigente no hay lista: se dice por qué y dónde darlo.
export default function EjerciciosCasaPage() {
  const { estudio } = useEstudio();
  const href = usePortalHref();
  const cargar = useCallback(() => getEjerciciosCasa(estudio.id), [estudio.id]);
  const { data, estado, reintentar } = useAsync<EjerciciosVista>(
    cargar,
    (d) => d.consentimiento === 'VIGENTE' && d.ejercicios.length === 0,
  );
  const hoy = hoyISO();

  return (
    <StudentShell>
      <PageHeader titulo="Ejercicios para casa" back />
      <div className="px stack" style={{ ['--gap' as string]: 'var(--s-3)', marginTop: 14, maxWidth: 520, marginInline: 'auto' }}>
        {estado === 'loading' && (
          <>
            <Skeleton h={96} r={16} />
            <Skeleton h={96} r={16} />
          </>
        )}

        {(estado === 'error' || estado === 'offline') && (
          <ErrorState
            cuerpo={estado === 'offline' ? 'Sin conexión. Cuando vuelvas a tener, probá otra vez.' : undefined}
            onRetry={reintentar}
          />
        )}

        {estado === 'empty' && (
          <EmptyState
            ilustracion="postura"
            titulo="Todavía no tenés ejercicios"
            cuerpo="Cuando tu instructora te deje algo para practicar entre clases, lo vas a ver acá."
          />
        )}

        {estado === 'ready' && data?.consentimiento === 'SIN_CONSENTIMIENTO' && (
          <EmptyState
            ilustracion="postura"
            titulo="Falta tu autorización"
            cuerpo="Los ejercicios van en tu ficha de salud. Para verlos, autorizá a tu estudio a guardar tus datos de salud."
            accion="Ver mi privacidad"
            href={href('/perfil/privacidad')}
          />
        )}

        {estado === 'ready' && data?.consentimiento === 'VIGENTE' && data.ejercicios.map((e) => (
          <article key={e.id} className="card card--pad-lg stack" style={{ ['--gap' as string]: 'var(--s-1)' }} data-testid="ejercicio-casa">
            <p className="t-meta">
              {etiquetaDia(fechaEnZona(e.creadaEn), hoy)}
              {e.deQuien ? ` · De ${e.deQuien}` : ''}
            </p>
            <p className="t-body" style={{ whiteSpace: 'pre-line', lineHeight: 1.5 }}>{e.texto}</p>
          </article>
        ))}

        {estado === 'ready' && data?.consentimiento === 'VIGENTE' && (
          <p className="t-small t-dim" style={{ lineHeight: 1.5 }}>
            Si algo te duele o te molesta, pará y contáselo a tu instructora en la próxima clase.
          </p>
        )}
      </div>
    </StudentShell>
  );
}
