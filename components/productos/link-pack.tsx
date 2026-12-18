'use client';

// Link directo a un pack u oferta (lib/planes/enlace-pack.ts): la hoja que se abre
// desde Productos con el link a la vista, listo para pegar en Instagram o WhatsApp.
//
// ⚠️ El link va SIEMPRE escrito en pantalla, no solo en el portapapeles: un servidor
// por IP sin HTTPS no tiene `navigator.clipboard` (copiarAlPortapapeles devuelve
// false) y entonces se copia a mano desde el campo.

import { useEffect, useRef, useState } from 'react';
import { Check, Link2, X } from 'lucide-react';
import { copiarAlPortapapeles } from '@/lib/utils';

export function HojaLinkPack({ nombre, url, onCerrar }: { nombre: string; url: string; onCerrar: () => void }) {
  const [estado, setEstado] = useState<'nada' | 'copiado' | 'a-mano'>('nada');
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const alTeclado = (e: KeyboardEvent) => { if (e.key === 'Escape') onCerrar(); };
    window.addEventListener('keydown', alTeclado);
    return () => window.removeEventListener('keydown', alTeclado);
  }, [onCerrar]);

  async function copiar() {
    const ok = await copiarAlPortapapeles(url);
    setEstado(ok ? 'copiado' : 'a-mano');
    if (!ok) campo.current?.select();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={onCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="link-pack-titulo"
        className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="link-pack-titulo" className="text-[15px] font-semibold text-foreground">Link a «{nombre}»</h2>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Pegalo en la bio de Instagram, una story o un WhatsApp. Quien lo toque ve este pack arriba y lo paga ahí mismo.
            </p>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
            <X size={16} />
          </button>
        </div>
        <input
          ref={campo}
          readOnly
          value={url}
          aria-label="Link al pack"
          onFocus={(e) => e.currentTarget.select()}
          className="mt-4 w-full rounded-xl border border-border bg-muted px-3 py-2.5 text-[13px] text-foreground outline-none"
        />
        <button
          type="button"
          onClick={copiar}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground hover:opacity-90"
        >
          {estado === 'copiado' ? <Check size={15} aria-hidden /> : <Link2 size={15} aria-hidden />}
          {estado === 'copiado' ? 'Link copiado' : 'Copiar link'}
        </button>
        {estado === 'a-mano' && (
          <p role="status" className="mt-2 text-[12.5px] text-muted-foreground">
            Este navegador no deja copiar solo. Ya quedó marcado: copialo a mano desde el campo.
          </p>
        )}
      </div>
    </div>
  );
}
