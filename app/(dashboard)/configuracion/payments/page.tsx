'use client';

import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { PanelPayments } from '@/components/cobros/payments/panel-payments';
import { useStudio } from '@/lib/studio-context';
import { PanelMercadoPago } from '@/components/cobros/payments/panel-mercadopago';
import { paymentsActivo, paymentsMercadoPagoActivo } from '@/lib/payments/estudios';
import { MenuConfiguracionFuera } from '@/components/configuracion/shell/menu-configuracion-fuera';

// Centra Payments vive en Configuración (16-dic-2026, fundador): aquí se conecta
// Stripe y se ven cobros, ingresos al banco y devoluciones. La API repite la
// comprobación de rol y de estudio (`contextoPayments`).
export default function PaymentsPage() {
  const { studio } = useStudio();
  return (
    <div className="space-y-5 pb-24">
      <MenuConfiguracionFuera />
      <Link href="/configuracion?tab=cobros" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft size={16} aria-hidden />Cobros y facturas
      </Link>
      {!studio ? null : paymentsMercadoPagoActivo() ? (
        // Centra: con Mercado Pago el panel es el de MP (comisión, neto y cuándo se libera).
        <>
          <div className="pt-2">
            <h1 className="text-3xl font-semibold tracking-tight">Pagos</h1>
            <p className="mt-1 text-sm text-muted-foreground">Tus cobros de Mercado Pago: comisión, neto y cuándo se libera.</p>
          </div>
          <PanelMercadoPago key={studio.id} />
        </>
      ) : paymentsActivo(studio.id)
        ? <PanelPayments key={studio.id} />
        : <p className="text-sm text-muted-foreground">Centra Payments todavía no está activado en tu estudio.</p>}
    </div>
  );
}
