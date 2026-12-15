'use client';

// Cuántas y quiénes se anotaron a un evento del tablón. Se recarga sola cada
// 30 s mientras la pestaña está a la vista y al volver a ella, para que una
// alumna que se anota desde la app aparezca sin recargar la página.

import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, UserCheck } from 'lucide-react';
import { supabase } from '@/lib/db/supabase';
import { mapearAnotadas, resumenAnotadas, type AnotadaEvento, type FilaAnotada } from '@/lib/comunidad/anotadas-evento';
import { cn } from '@/lib/utils';

const REFRESCO_MS = 30_000;

export function AnotadasEvento({ postId, aforo, className }: { postId: string; aforo?: number | null; className?: string }) {
  const [anotadas, setAnotadas] = useState<AnotadaEvento[] | null>(null);
  const [abierta, setAbierta] = useState(false);

  const cargar = useCallback(async () => {
    const { data, error } = await supabase
      .from('post_evento_asistentes')
      .select('socio_id, creado_en, socios(nombre, apellidos)')
      .eq('post_id', postId);
    if (!error) setAnotadas(mapearAnotadas(data as unknown as FilaAnotada[]));
  }, [postId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga de datos externos (la lista de anotadas) al montar.
    void cargar();
    const t = setInterval(() => { if (!document.hidden) void cargar(); }, REFRESCO_MS);
    const alVolver = () => { if (!document.hidden) void cargar(); };
    document.addEventListener('visibilitychange', alVolver);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', alVolver); };
  }, [cargar]);

  if (anotadas === null) return null;
  const total = anotadas.length;

  return (
    <div className={cn('text-[12.5px]', className)}>
      <button
        type="button"
        onClick={() => setAbierta(v => !v)}
        disabled={total === 0}
        aria-expanded={total > 0 ? abierta : undefined}
        className="flex items-center gap-1.5 font-semibold text-foreground disabled:cursor-default disabled:font-normal disabled:text-muted-foreground"
      >
        <UserCheck size={13} className="shrink-0" aria-hidden />
        {resumenAnotadas(total, aforo)}
        {total > 0 && <ChevronDown size={13} aria-hidden className={cn('transition-transform', abierta && 'rotate-180')} />}
      </button>
      {abierta && total > 0 && (
        <ul className="mt-1.5 space-y-0.5 pl-5 text-foreground">
          {anotadas.map(a => <li key={a.socioId} className="truncate">{a.nombre}</li>)}
        </ul>
      )}
    </div>
  );
}
