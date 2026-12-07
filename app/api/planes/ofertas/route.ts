import { NextRequest, NextResponse } from 'next/server';
import { verificarSesionStaff } from '@/lib/auth-server';
import { getSupabaseAdmin } from '@/lib/db/supabase-admin';
import { puedeVerFinanzas } from '@/lib/permisos-reglas';
import { errorInterno } from '@/lib/errores-servidor';
import { ventasDeOfertas } from '@/lib/planes/ventas-oferta-servidor';

// Cuántas se vendieron con el precio de oferta de cada tarifa, desde que empezó su
// oferta actual (`ventas_oferta`, migr 20261207200000). Para el contador de Tarifas.
// La tabla es solo de service_role: el navegador no la lee directo.

export async function GET(req: NextRequest) {
  const sesion = await verificarSesionStaff(req);
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!puedeVerFinanzas(sesion.rol)) return NextResponse.json({ error: 'Tu rol no puede ver las ventas' }, { status: 403 });
  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: 'Servidor no configurado' }, { status: 503 });

  try {
    const { data: planes, error } = await admin.from('planes_tarifa')
      .select('*').eq('studio_id', sesion.studioId).not('precio_oferta', 'is', null);
    if (error) {
      // Sin la migración todavía: sin ofertas que contar.
      if (error.code === '42703') return NextResponse.json({ vendidas: {} });
      throw error;
    }
    const vendidas = await ventasDeOfertas(admin, sesion.studioId, (planes ?? []).map((p) => ({
      id: p.id as string, ofertaDesde: (p.oferta_desde as string | null) ?? null,
    })));
    return NextResponse.json({ vendidas });
  } catch (e) {
    return errorInterno('planes/ofertas:GET', e, 'No se pudieron contar las ventas de las ofertas.');
  }
}
