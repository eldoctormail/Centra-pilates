'use client';

import { useRef, useState } from 'react';
import { Sheet } from '@/components/student/ui/Sheet';
import { Button } from '@/components/student/ui/Button';
import { euros } from '@/lib/student/formato';
import { copiarAlPortapapeles } from '@/lib/utils';
import { portalAuthHeader } from '@/lib/student/api-publica';
import { cbuLegible, MAX_COMPROBANTE_BYTES, MAX_NOTA, TIPOS_COMPROBANTE, type DatosTransferencia } from '@/lib/transferencia/reglas';

/**
 * Pagar un recibo por transferencia (Argentina, 5-dic-2026).
 *
 * La alumna ve el alias o CBU del estudio, transfiere desde la app de su banco y avisa «Ya transferí», con el
 * comprobante si quiere. ⚠️ Nada optimista: el recibo NO queda pagado acá. Queda «en revisión» hasta que el estudio lo
 * confirma en Cobros; la hoja solo dice que el aviso llegó, y quien la abrió vuelve a leer los recibos.
 *
 * Copiar: `copiarAlPortapapeles` dice si de verdad copió (Safari puede no hacerlo). Si no, se avisa y el dato sigue en
 * pantalla para copiarlo a mano.
 */
export function HojaTransferencia({ studioId, reciboId, compra, concepto, importe: importeInicial, datos, onCerrar, onAvisada }: {
  studioId: string;
  /** Pagar un recibo que ya existe… */
  reciboId?: string;
  /**
   * …o COMPRAR un plan (segunda etapa). El importe ya lo cotizó el servidor; al avisar se manda como `totalVisto` y,
   * si cambió entre medias, el servidor contesta el nuevo y no guarda nada.
   */
  compra?: { planId: string; codigoDescuento: string | null; aceptaCondiciones: boolean };
  concepto: string;
  importe: number;
  datos: DatosTransferencia;
  onCerrar: () => void;
  /** El servidor guardó el aviso: releer los recibos (el que se avisó pasa a «en revisión»). */
  onAvisada: () => void;
}) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [nota, setNota] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState(false);
  const [copiado, setCopiado] = useState<string | null>(null);
  const [importe, setImporte] = useState(importeInicial);
  const input = useRef<HTMLInputElement>(null);

  async function copiar(que: 'alias' | 'cbu', texto: string) {
    const ok = await copiarAlPortapapeles(texto);
    setCopiado(ok ? que : `${que}-no`);
  }

  function elegir(f: File | null) {
    setError(null);
    if (!f) { setArchivo(null); return; }
    if (!TIPOS_COMPROBANTE[f.type]) { setError('El comprobante tiene que ser una foto o un PDF.'); return; }
    if (f.size > MAX_COMPROBANTE_BYTES) { setError('El comprobante pesa demasiado (máximo 10 MB).'); return; }
    setArchivo(f);
  }

  async function avisar() {
    if (enviando) return;
    setEnviando(true);
    setError(null);
    try {
      const form = new FormData();
      form.set('studioId', studioId);
      if (compra) {
        form.set('accion', 'avisar');
        form.set('planId', compra.planId);
        if (compra.codigoDescuento) form.set('codigoDescuento', compra.codigoDescuento);
        form.set('aceptaCondiciones', compra.aceptaCondiciones ? 'true' : 'false');
        form.set('totalVisto', String(importe));
      } else if (reciboId) {
        form.set('reciboId', reciboId);
      }
      if (nota.trim()) form.set('nota', nota.trim());
      if (archivo) form.set('comprobante', archivo);
      const ruta = compra ? '/api/public/transferencia/compra' : '/api/public/transferencia';
      const res = await fetch(ruta, { method: 'POST', headers: { ...(await portalAuthHeader()) }, body: form });
      const cuerpo = (await res.json().catch(() => null)) as { ok?: boolean; error?: string; codigo?: string; total?: number } | null;
      if (res.ok && cuerpo?.ok) { setHecho(true); onAvisada(); return; }
      // Ya estaba avisada (otra pestaña, doble toque): es el mismo final que un aviso bueno.
      if (cuerpo?.codigo === 'ya-avisada') { setHecho(true); onAvisada(); return; }
      // El importe cambió: se enseña el nuevo y no se guardó nada.
      if (cuerpo?.codigo === 'importe-cambio' && typeof cuerpo.total === 'number') setImporte(cuerpo.total);
      setError(cuerpo?.error ?? 'No pudimos guardar tu aviso. Probá de nuevo en un momento.');
    } catch {
      setError('No pudimos conectar. Revisá tu conexión y probá de nuevo.');
    } finally {
      setEnviando(false);
    }
  }

  const fila = (etiqueta: string, valor: string, que?: 'alias' | 'cbu', copiarTexto?: string) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderTop: '1px solid var(--border)' }}>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span className="t-meta" style={{ display: 'block' }}>{etiqueta}</span>
        <b className="t-num" style={{ display: 'block', wordBreak: 'break-all', fontSize: 'var(--t-body)' }} data-testid={que ? `transferencia-${que}` : undefined}>{valor}</b>
        {que && copiado === `${que}-no` && <span className="t-meta" role="status">No se pudo copiar: copialo a mano.</span>}
      </span>
      {que && copiarTexto && (
        <Button size="sm" variant="secondary" onClick={() => void copiar(que, copiarTexto)}>
          {copiado === que ? 'Copiado ✓' : 'Copiar'}
        </Button>
      )}
    </div>
  );

  return (
    <Sheet open onClose={onCerrar} label="Pagar por transferencia">
      <div className="stack" style={{ ['--gap' as string]: 'var(--s-3)', paddingBottom: 'var(--s-4)' }} data-testid="hoja-transferencia">
        {hecho ? (
          <>
            <p className="t-card-title" style={{ margin: 0 }}>¡Listo! Avisamos a tu estudio</p>
            <p className="t-meta" style={{ margin: 0 }}>
              {compra
                ? 'Cuando confirmen que les llegó la transferencia, tenés tu plan en Mi plan y te avisamos. Mientras tanto no vuelvas a pagarlo.'
                : 'Cuando confirmen que les llegó la transferencia, el recibo queda pagado y te avisamos. Mientras tanto no vuelvas a pagarlo.'}
            </p>
            <Button full onClick={onCerrar}>Entendido</Button>
          </>
        ) : (
          <>
            <div>
              <p className="t-label" style={{ margin: 0 }}>Pagar por transferencia</p>
              <p className="t-card-title t-num" style={{ margin: '4px 0 0' }}>{concepto} · {euros(importe)}</p>
            </div>
            <p className="t-meta" style={{ margin: 0 }}>Transferí {euros(importe)} desde la app de tu banco a esta cuenta y después avisanos acá.</p>
            <div>
              {datos.alias && fila('Alias', datos.alias, 'alias', datos.alias)}
              {datos.cbu && fila('CBU / CVU', cbuLegible(datos.cbu), 'cbu', datos.cbu)}
              {fila('Titular', datos.titular)}
              {datos.banco && fila('Banco', datos.banco)}
            </div>

            <div className="stack" style={{ ['--gap' as string]: 'var(--s-2)' }}>
              <span className="t-meta" style={{ fontWeight: 700 }}>Comprobante (opcional)</span>
              <input
                ref={input} type="file" accept="image/*,application/pdf" style={{ display: 'none' }}
                onChange={(e) => elegir(e.target.files?.[0] ?? null)} data-testid="transferencia-archivo"
              />
              <Button variant="secondary" full onClick={() => input.current?.click()}>
                {archivo ? `Cambiar: ${archivo.name}` : 'Adjuntar foto o PDF'}
              </Button>
              <label className="t-meta" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                Mensaje para el estudio (opcional)
                <textarea
                  value={nota} maxLength={MAX_NOTA} rows={2} onChange={(e) => setNota(e.target.value)}
                  placeholder="Por ejemplo: la hice desde la cuenta de mi pareja"
                  style={{ width: '100%', borderRadius: 12, border: '1px solid var(--border)', padding: 10, font: 'inherit', background: 'var(--surface, transparent)', color: 'inherit' }}
                />
              </label>
            </div>

            {error && <p role="alert" className="note note--danger" style={{ margin: 0 }}>{error}</p>}
            <Button full loading={enviando} disabled={enviando} onClick={() => void avisar()} data-testid="transferencia-avisar">
              Ya transferí
            </Button>
            <p className="t-meta" style={{ margin: 0 }}>
              {compra ? 'Tu plan queda activo cuando tu estudio confirme que le llegó la plata.' : 'El recibo queda pagado cuando tu estudio confirme que le llegó la plata.'}
            </p>
          </>
        )}
      </div>
    </Sheet>
  );
}
