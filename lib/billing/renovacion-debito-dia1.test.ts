import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aplicarRenovacionServidor, type EfectosRenovacion } from './renovacion-server.ts';
import { terminaEnFinDeMes } from './prorrateo.ts';
import { hoyEnEstudio, masDias } from '../utils.ts';

// «Todas el día 1» (`cobro_dia_1_activo`) realinea al fin de mes una cuota de aniversario al renovarla. Con el débito
// automático de Mercado Pago, que cobra siempre el mismo día y no deja moverlo, eso la dejaría vencida días antes de
// cada cobro: la cuota con débito sigue en su aniversario. La que ya vence a fin de mes sigue alineada.

type Fila = Record<string, unknown>;

function fakeAdmin(opts: { sus: Fila; conDebito: boolean }) {
  const updates: Fila[] = [];
  const api = {
    rpc(nombre: string, args: Fila) {
      // Espejo de `extender_cuota_por_recibo`: aquí la cuota no cambia nunca a la vez.
      if (nombre === 'extender_cuota_por_recibo') {
        updates.push({ fecha_fin: args.p_fin_nuevo });
        return Promise.resolve({ data: { resultado: 'APLICADA', estado: 'ACTIVA' }, error: null });
      }
      return Promise.resolve({ data: [], error: null });
    },
    from(tabla: string) {
      return {
        select() { return this; },
        eq() { return this; },
        in() {
          return Promise.resolve({ data: tabla === 'debitos_cuota' && opts.conDebito ? [{ suscripcion_id: 'sus-1' }] : [], error: null });
        },
        maybeSingle() {
          if (tabla === 'recibos') return Promise.resolve({ data: { suscripcion_id: 'sus-1', es_renovacion: true, fecha_vencimiento: opts.sus.fecha_fin }, error: null });
          if (tabla === 'suscripciones') return Promise.resolve({ data: opts.sus, error: null });
          if (tabla === 'planes_tarifa') return Promise.resolve({ data: { tipo: 'MENSUAL', sesiones: null, periodicidad_meses: 1 }, error: null });
          if (tabla === 'studios') return Promise.resolve({ data: { cobro_dia_1_activo: true }, error: null });
          return Promise.resolve({ data: null, error: null });
        },
        update(fila: Fila) { if (tabla === 'suscripciones') updates.push(fila); return this; },
      };
    },
  };
  return { admin: api as never, updates };
}

const sinCreditos: EfectosRenovacion = { seguirCreditos: async () => undefined };
const hoy = hoyEnEstudio();
// Un vencimiento reciente que NO cae a fin de mes.
const vencimiento = terminaEnFinDeMes(masDias(hoy, -1)) ? masDias(hoy, -2) : masDias(hoy, -1);

test('día 1: sin débito, la cuota de aniversario se realinea a fin de mes', async () => {
  const { admin, updates } = fakeAdmin({ sus: { id: 'sus-1', plan_id: 'p', sesiones_restantes: null, fecha_fin: vencimiento, estado: 'ACTIVA' }, conDebito: false });
  const r = await aplicarRenovacionServidor(admin, { studioId: 's', reciboId: 'rec-renov-sus-1-x' }, sinCreditos);
  assert.equal(r.aplicada, true);
  assert.equal(terminaEnFinDeMes(updates[0].fecha_fin as string), true);
});

test('día 1: con débito, la cuota sigue en su aniversario (el día que cobra Mercado Pago)', async () => {
  const { admin, updates } = fakeAdmin({ sus: { id: 'sus-1', plan_id: 'p', sesiones_restantes: null, fecha_fin: vencimiento, estado: 'ACTIVA' }, conDebito: true });
  const r = await aplicarRenovacionServidor(admin, { studioId: 's', reciboId: 'rec-renov-sus-1-x' }, sinCreditos);
  assert.equal(r.aplicada, true);
  const nueva = updates[0].fecha_fin as string;
  assert.equal(nueva.slice(8, 10), vencimiento.slice(8, 10) <= '28' ? vencimiento.slice(8, 10) : nueva.slice(8, 10));
  assert.ok(nueva > vencimiento);
});
