// Centra Payments con Mercado Pago: transacciones de la cuenta del estudio.
//
// Solo lee. Las devoluciones van por /api/reembolsos (misma política, permisos
// y webhook que el resto de Cobros).
import { type NextRequest } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { contextoPayments, respuestaPayments } from "@/lib/payments/servidor";
import { configDelEstudio } from "@/lib/mercadopago/cuenta";
import { listarPagosRecientes } from "@/lib/mercadopago/api";
import {
  aTransaccion,
  resumirMp,
  type LocalMp,
  type PagoMpPanel,
} from "@/lib/payments/mercadopago-modelo";

export const dynamic = "force-dynamic";

const POR_PAGINA = 50;
const DIAS = 90;

export async function GET(req: NextRequest) {
  const ctx = await contextoPayments(req, false, "mercadopago");
  if ("error" in ctx) return ctx.error;
  const { sesion, admin } = ctx;
  const offset = Math.max(0, Math.min(10_000, Number(req.nextUrl.searchParams.get("offset")) || 0));

  let config: Awaited<ReturnType<typeof configDelEstudio>>;
  try {
    config = await configDelEstudio(admin, sesion.studioId);
  } catch {
    return respuestaPayments({ error: "No se pudo leer la cuenta de Mercado Pago." }, 503);
  }
  if (!config.ok) return respuestaPayments({ sinCuenta: true });
  // La cuenta del .env la pueden compartir varios estudios del mismo servidor:
  // con ella solo se muestran los pagos que Centra ya ató a ESTE estudio.
  const cuentaPropia = config.origen === "panel";

  const hasta = new Date();
  const desde = new Date(hasta.getTime() - DIAS * 86_400_000);
  const res = await listarPagosRecientes<PagoMpPanel>(config.accessToken, { desde, hasta, offset, limit: POR_PAGINA });
  if (!res.ok) {
    Sentry.captureMessage("[payments/mercadopago] no se pudo listar", {
      level: "warning",
      tags: { area: "cobros", pasarela: "mercadopago" },
      extra: { studioId: sesion.studioId, status: res.status, error: res.error },
    });
    const token = res.status === 401 || res.status === 403;
    return respuestaPayments(
      {
        error: token
          ? "Mercado Pago rechazó el Access Token. Revisalo en Apps e integraciones › Mercado Pago."
          : "No se pudo consultar Mercado Pago. Reintentá en un momento; no se modificó ningún cobro.",
      },
      502,
    );
  }

  const pagos = res.datos.results ?? [];
  const ids = pagos.map(p => String(p.id));
  const locales = new Map<string, LocalMp>();
  if (ids.length) {
    const { data: filas, error } = await admin
      .from("pagos_mercadopago")
      .select("payment_id, recibo_id")
      .eq("studio_id", sesion.studioId)
      .in("payment_id", ids);
    if (error) return respuestaPayments({ error: "No se pudieron leer los recibos." }, 503);
    const reciboIds = [...new Set((filas ?? []).map(f => f.recibo_id).filter((x): x is string => !!x))];
    const clientaDe = new Map<string, string>();
    if (reciboIds.length) {
      const { data: recibos } = await admin
        .from("recibos")
        .select("id, socio_id")
        .eq("studio_id", sesion.studioId)
        .in("id", reciboIds);
      const socioIds = [...new Set((recibos ?? []).map(r => r.socio_id).filter((x): x is string => !!x))];
      const nombres = new Map<string, string>();
      if (socioIds.length) {
        const { data: socios } = await admin
          .from("socios")
          .select("id, nombre, apellidos")
          .eq("studio_id", sesion.studioId)
          .in("id", socioIds);
        for (const s of socios ?? []) nombres.set(s.id, [s.nombre, s.apellidos].filter(Boolean).join(" "));
      }
      for (const r of recibos ?? []) if (r.socio_id && nombres.has(r.socio_id)) clientaDe.set(r.id, nombres.get(r.socio_id)!);
    }
    for (const f of filas ?? [])
      locales.set(String(f.payment_id), {
        reciboId: f.recibo_id,
        clienta: f.recibo_id ? clientaDe.get(f.recibo_id) ?? null : null,
      });
  }

  const visibles = cuentaPropia ? pagos : pagos.filter(p => locales.has(String(p.id)));
  const transacciones = visibles.map(p => aTransaccion(p, locales.get(String(p.id))));
  const total = res.datos.paging?.total ?? pagos.length;
  return respuestaPayments({
    transacciones,
    resumen: resumirMp(transacciones),
    dias: DIAS,
    hayMas: offset + pagos.length < total,
    siguiente: offset + pagos.length,
    cuentaCompartida: !cuentaPropia,
  });
}
