'use client';

import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { authHeader } from '@/lib/api-client';
import { hayCambios } from '@/lib/configuracion/formulario-sincronizado';
import { inputCls } from '@/components/configuracion/estilos';
import { BarraGuardar } from '@/components/configuracion/shell/barra-guardar';
import { Campo } from '@/components/configuracion/formulario-estudio';
import type { PropsFormularioCajon } from '@/components/configuracion/shell/cajon-ajuste';

// Pago por transferencia (Configuración › Cobros y facturas, solo Argentina): el
// alias o CBU/CVU que ven las alumnas en Recibos para pagar desde su banco. Lo
// guarda el servidor (`/api/estudio/transferencia`, solo la dueña): es la cuenta
// donde entra el dinero. Acá se pinta lo que devolvió ya normalizado.

export type FormTransferencia = { alias: string; cbu: string; titular: string; banco: string };
const VACIO: FormTransferencia = { alias: '', cbu: '', titular: '', banco: '' };

export interface EstadoTransferencia { datos: FormTransferencia; activa: boolean; puedeCambiar: boolean }

/** Lo guardado, para la fila (resumen) y para el cajón. `null` mientras carga o si no se pudo leer. */
export function useTransferencia() {
  const [estado, setEstado] = useState<EstadoTransferencia | null>(null);
  const recargar = useCallback(async () => {
    try {
      const res = await fetch('/api/estudio/transferencia', { headers: { ...(await authHeader()) } });
      if (!res.ok) return;
      setEstado(await res.json() as EstadoTransferencia);
    } catch { /* sin datos: la fila dice «Sin configurar» hasta que se pueda leer */ }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga al montar la sección
  useEffect(() => { void recargar(); }, [recargar]);
  return { estado, recargar, setEstado };
}

/** «Alias pilates.sol» / «CBU terminado en 1234» / «Sin configurar». */
export function resumenTransferencia(e: EstadoTransferencia | null): string | null {
  if (!e) return null;
  if (!e.activa) return 'Sin configurar';
  if (e.datos.alias) return `Alias ${e.datos.alias}`;
  return `CBU terminado en ${e.datos.cbu.slice(-4)}`;
}

export function FormPagoTransferencia({ estado, onGuardadoEstado, onGuardado }: {
  estado: EstadoTransferencia | null;
  onGuardadoEstado: (e: EstadoTransferencia) => void;
} & Pick<PropsFormularioCajon, 'onGuardado'>) {
  const base = estado?.datos ?? VACIO;
  const [form, setForm] = useState<FormTransferencia>(base);
  const [baseVista, setBaseVista] = useState(base);
  if (base !== baseVista) { setBaseVista(base); setForm(base); }

  const campo = (k: keyof FormTransferencia) => (e: ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setForm(f => ({ ...f, [k]: v }));
  };
  const soloLectura = estado ? !estado.puedeCambiar : true;

  async function alGuardar(): Promise<string | null> {
    const res = await fetch('/api/estudio/transferencia', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...(await authHeader()) },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => null) as { datos?: FormTransferencia; error?: string } | null;
    if (!res.ok || !data?.datos) return data?.error ?? 'No se pudieron guardar los datos de la transferencia';
    const activa = !!(data.datos.alias || data.datos.cbu);
    onGuardadoEstado({ datos: data.datos, activa, puedeCambiar: true });
    onGuardado(activa ? 'Datos para transferir guardados' : 'Pago por transferencia quitado');
    return null;
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-5 pb-6">
        <p className="text-[13px] text-muted-foreground">
          Tus clientes ven estos datos en Recibos de su app, te transfieren y te avisan con el comprobante. El recibo queda
          pagado recién cuando lo confirmás en Cobros. Para dejar de ofrecerlo, borrá todos los campos.
        </p>
        {soloLectura && estado && (
          <p className="text-[13px] font-medium text-foreground">Solo la dueña del estudio puede cambiar la cuenta donde le transfieren.</p>
        )}
        <Campo label="Alias" ayuda="Entre 6 y 20 caracteres. Por ejemplo: estudio.pilates.sol">
          {id => <input id={id} className={inputCls} value={form.alias} onChange={campo('alias')} disabled={soloLectura} autoCapitalize="none" autoComplete="off" />}
        </Campo>
        <Campo label="CBU o CVU (opcional si pusiste alias)" ayuda="Los 22 números.">
          {id => <input id={id} className={inputCls} value={form.cbu} onChange={campo('cbu')} disabled={soloLectura} inputMode="numeric" autoComplete="off" />}
        </Campo>
        <Campo label="Titular de la cuenta" ayuda="Como aparece en el banco: tus clientes lo ven al transferir y lo comparan.">
          {id => <input id={id} className={inputCls} value={form.titular} onChange={campo('titular')} disabled={soloLectura} />}
        </Campo>
        <Campo label="Banco o billetera (opcional)">
          {id => <input id={id} className={inputCls} value={form.banco} onChange={campo('banco')} disabled={soloLectura} placeholder="Por ejemplo: Banco Nación, Mercado Pago" />}
        </Campo>
      </div>
      {!soloLectura && (
        <BarraGuardar
          seccion="cobros"
          cambios={hayCambios(form, baseVista) ? ['Pago por transferencia'] : []}
          onGuardar={alGuardar}
          onDescartar={() => setForm(baseVista)}
        />
      )}
    </>
  );
}
