"use client";
// Centra Payments con Mercado Pago: lo cobrado por MP, comisión, neto, cuándo
// se libera cada pago y devolver desde acá. Los retiros al banco y la
// verificación de la cuenta se ven en Mercado Pago (no tienen API equivalente
// a la de Stripe).
import { useCallback, useEffect, useState } from "react";
import { ExternalLink, RefreshCw, Undo2 } from "lucide-react";
import { authHeader, reembolsarRecibo } from "@/lib/api-client";
import { useRol } from "@/lib/permisos";
import { puedeMoverDinero } from "@/lib/permisos-reglas";
import { formatEuro } from "@/lib/utils";
import { LOCALE } from "@/lib/locale";
import { ZONA_HORARIA } from "@/lib/zona-horaria";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import {
  ETIQUETA_ESTADO,
  sePuedeDevolver,
  type EstadoMp,
  type ResumenMp,
  type TransaccionMp,
} from "@/lib/payments/mercadopago-modelo";

const CARD = "rounded-t-card border border-border bg-card shadow-t-card";
const ACTIVIDAD_MP = "https://www.mercadopago.com.ar/activities";

type Respuesta =
  | { sinCuenta: true }
  | {
      transacciones: TransaccionMp[];
      resumen: ResumenMp;
      dias: number;
      hayMas: boolean;
      siguiente: number;
      cuentaCompartida: boolean;
    };

const COLOR: Record<EstadoMp, string> = {
  aprobado: "bg-success/10 text-success",
  pendiente: "bg-warning/10 text-warning",
  rechazado: "bg-destructive/10 text-destructive",
  cancelado: "bg-muted text-muted-foreground",
  devuelto: "bg-muted text-muted-foreground",
  devuelto_parcial: "bg-warning/10 text-warning",
  contracargo: "bg-destructive/10 text-destructive",
};

function fecha(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(LOCALE, { day: "numeric", month: "short", timeZone: ZONA_HORARIA });
}

async function leer(offset: number): Promise<Respuesta> {
  const r = await fetch(`/api/payments/mercadopago?offset=${offset}`, { headers: await authHeader() });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? "No se pudo consultar Mercado Pago.");
  return d as Respuesta;
}

function Estado({ e }: { e: EstadoMp }) {
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${COLOR[e]}`}>{ETIQUETA_ESTADO[e]}</span>;
}

function Liberacion({ t }: { t: TransaccionMp }) {
  if (!t.liberacion) return <span className="text-muted-foreground">—</span>;
  if (t.liberado) return <span>Disponible</span>;
  return <span className="text-warning">El {fecha(t.liberacion)}</span>;
}

export function PanelMercadoPago() {
  const toast = useToast();
  const puedeDevolver = puedeMoverDinero(useRol());
  const [datos, setDatos] = useState<Respuesta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [mas, setMas] = useState(false);
  const [aDevolver, setADevolver] = useState<TransaccionMp | null>(null);
  const [enviadas, setEnviadas] = useState<Set<string>>(new Set());

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setDatos(await leer(0));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setCargando(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- primera lectura al entrar
  useEffect(() => { void cargar(); }, [cargar]);

  async function verMas() {
    if (!datos || "sinCuenta" in datos) return;
    setMas(true);
    try {
      const otra = await leer(datos.siguiente);
      if (!("sinCuenta" in otra))
        setDatos({ ...otra, transacciones: [...datos.transacciones, ...otra.transacciones], resumen: datos.resumen });
    } catch (e) {
      toast.showError(e instanceof Error ? e.message : String(e));
    } finally {
      setMas(false);
    }
  }

  async function devolver(t: TransaccionMp) {
    if (!t.reciboId) return;
    const r = await reembolsarRecibo(t.reciboId);
    if ("error" in r) {
      toast.showError(r.error);
      return;
    }
    setEnviadas(prev => new Set(prev).add(t.id));
    toast.show("Devolución pedida a Mercado Pago. El recibo se actualiza cuando MP la confirme.");
  }

  if (cargando && !datos)
    return <div data-testid="centra-payments-mp" className={`${CARD} p-6 text-sm text-muted-foreground`}>Consultando Mercado Pago…</div>;

  if (error)
    return (
      <div data-testid="centra-payments-mp" className="space-y-3 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
        <p>{error}</p>
        <Button variant="outline" size="sm" onClick={() => void cargar()}>Reintentar</Button>
      </div>
    );

  if (!datos || "sinCuenta" in datos)
    return (
      <section data-testid="centra-payments-mp" className={`${CARD} space-y-3 p-6`}>
        <h2 className="text-base font-semibold">Conectá tu cuenta de Mercado Pago</h2>
        <p className="text-sm text-muted-foreground">
          Acá vas a ver cada cobro de Mercado Pago con su comisión, lo que te queda y cuándo se libera la plata.
        </p>
        <a className={buttonVariants({ size: "sm" })} href="/apps/integraciones?pestana=mercadopago">Conectar Mercado Pago</a>
      </section>
    );

  const { resumen, transacciones } = datos;
  const cifras: [string, number, string?][] = [
    ["Cobrado", resumen.cobrado],
    ["Comisiones de MP", resumen.comisiones],
    ["Te queda", resumen.neto],
    ["Por liberar", resumen.aLiberar, "Aprobado, pero MP todavía no lo pasó a tu dinero disponible"],
  ];

  return (
    <section data-testid="centra-payments-mp" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Últimos {datos.dias} días de tu cuenta de Mercado Pago.</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => void cargar()} disabled={cargando}>
            <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden /> Actualizar
          </Button>
          <a className={buttonVariants({ variant: "outline", size: "sm" })} href={ACTIVIDAD_MP} target="_blank" rel="noopener noreferrer">
            Retiros en Mercado Pago <ExternalLink className="ml-1.5 h-4 w-4" aria-hidden />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cifras.map(([titulo, valor, ayuda]) => (
          <div key={titulo} className={`${CARD} p-4`} title={ayuda}>
            <p className="text-xs text-muted-foreground">{titulo}</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">{formatEuro(valor)}</p>
          </div>
        ))}
      </div>

      {datos.cuentaCompartida && (
        <p className="rounded-xl bg-warning/10 p-3 text-sm text-warning">
          Este servidor cobra con una cuenta de Mercado Pago común: solo ves los pagos que Centra ató a tu estudio.
        </p>
      )}

      {transacciones.length === 0 ? (
        <p className={`${CARD} p-6 text-sm text-muted-foreground`}>Todavía no hay cobros de Mercado Pago en estos días.</p>
      ) : (
        <div className={CARD}>
          <ul className="divide-y divide-border" aria-label="Transacciones de Mercado Pago">
            {transacciones.map(t => (
              <li key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{t.clienta ?? t.descripcion ?? t.email ?? `Pago ${t.id}`}</p>
                  <p className="text-xs text-muted-foreground">
                    {fecha(t.fecha)} · {t.medio}{t.cuotas > 1 ? ` · ${t.cuotas} cuotas` : ""} · N.º {t.id}
                  </p>
                </div>
                <Estado e={t.estado} />
                <div className="w-32 text-right tabular-nums">
                  <p className="font-medium">{formatEuro(t.importe)}</p>
                  {t.comision > 0 && <p className="text-xs text-muted-foreground">−{formatEuro(t.comision)} · neto {formatEuro(t.neto)}</p>}
                  {t.devuelto > 0 && <p className="text-xs text-muted-foreground">Devuelto {formatEuro(t.devuelto)}</p>}
                </div>
                <div className="w-28 text-right text-xs"><Liberacion t={t} /></div>
                <div className="w-28 text-right">
                  {puedeDevolver && sePuedeDevolver(t) && !enviadas.has(t.id) ? (
                    <Button variant="ghost" size="sm" onClick={() => setADevolver(t)}>
                      <Undo2 className="mr-1.5 h-4 w-4" aria-hidden /> Devolver
                    </Button>
                  ) : enviadas.has(t.id) ? (
                    <span className="text-xs text-muted-foreground">Devolución pedida</span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
          {datos.hayMas && (
            <div className="border-t border-border p-3 text-center">
              <Button variant="ghost" size="sm" onClick={() => void verMas()} disabled={mas}>
                {mas ? "Cargando…" : "Ver más"}
              </Button>
            </div>
          )}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Las devoluciones son del pago entero y siguen la política de devoluciones del estudio. Para una devolución parcial o un pago sin recibo en Centra, hacela desde Mercado Pago: Centra la detecta sola.
      </p>

      <ConfirmDialog
        open={!!aDevolver}
        onOpenChange={v => { if (!v) setADevolver(null); }}
        titulo="¿Devolver este pago?"
        descripcion={aDevolver ? `Se le devuelven ${formatEuro(aDevolver.importe)} a ${aDevolver.clienta ?? "la clienta"} por Mercado Pago. No se puede deshacer.` : undefined}
        textoConfirmar="Devolver"
        destructivo
        onConfirm={() => { const t = aDevolver; setADevolver(null); if (t) void devolver(t); }}
      />
    </section>
  );
}
