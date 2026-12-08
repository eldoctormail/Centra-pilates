import { test, expect, type Page, type Route } from '@playwright/test';
import { montar, ir } from './panel-sembrado';

// Asistencia con lector de huellas (/calendario/huella): marcaciones del día,
// el modo de prueba, vincular un ID y el «no» del servidor. Red mockeada.
//
// ⚠️ Cada camino lleva contador de peticiones (.claude/tentare-os.md): un
// «no mintió» sin intentos es un test hueco.

function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

const ESTADO = {
  activa: true,
  puedeConfigurar: true,
  equipos: [{ id: 'zk-1', studioId: 's', numeroSerie: 'CN3K123456', nombre: 'Lector de la entrada', activo: true, creadoEn: '2026-12-01T10:00:00Z', ultimoContactoEn: null, conToken: false }],
  vinculos: [{ pin: '7', socioId: 'soc-1', nombre: 'María García', creadoEn: '2026-12-01T10:00:00Z' }],
  sinVincular: [{ pin: '23', ultimaVez: '2026-12-08T12:58:00Z', veces: 2 }],
  marcaciones: [
    { id: 1, pin: '7', fuente: 'zk-1', marcadaEn: '2026-12-08T12:58:00Z', alumna: { id: 'soc-1', nombre: 'María García' }, resultado: 'PERMITIDO', motivo: 'RESERVA_CONFIRMADA', asistenciaMarcada: true, clase: { nombre: 'Reformer', inicio: '2026-12-08T13:00:00Z', sala: 'Sala 2' } },
    { id: 2, pin: '23', fuente: 'zk-1', marcadaEn: '2026-12-08T12:59:00Z', alumna: null, resultado: 'DENEGADO', motivo: 'HUELLA_NO_VINCULADA', asistenciaMarcada: false, clase: null },
  ],
};

async function montarHuella(page: Page, vincular: { status: number; body: unknown }) {
  const contador = { config: 0, simular: [] as Record<string, unknown>[], vincular: [] as Record<string, unknown>[] };
  await montar(page);
  await page.route((u) => u.pathname === '/api/huella/config', (route) => {
    contador.config++;
    return json(route, ESTADO);
  });
  await page.route((u) => u.pathname === '/api/huella/simular', (route) => {
    contador.simular.push(JSON.parse(route.request().postData() || '{}'));
    return json(route, {
      estado: 'procesada', resultado: 'DENEGADO', motivo: 'SIN_RESERVA', asistenciaMarcada: false,
      alumna: { id: 'soc-1', nombre: 'María García' }, clase: null, errorAsistencia: null,
    });
  });
  await page.route((u) => u.pathname === '/api/huella/vinculos', (route) => {
    contador.vincular.push(JSON.parse(route.request().postData() || '{}'));
    return json(route, vincular.body, vincular.status);
  });
  return contador;
}

test.describe('Asistencia con huella en el panel', () => {
  test.describe.configure({ timeout: 120_000 });

  test('enseña las marcaciones del día, con quién es y qué pasó', async ({ page }) => {
    const contador = await montarHuella(page, { status: 200, body: { ok: true } });
    await ir(page, 'calendario/huella');
    const lista = page.getByTestId('marcaciones-huella');
    await expect(lista).toContainText('María García', { timeout: 30_000 });
    await expect(lista).toContainText('Reserva confirmada');
    await expect(lista).toContainText('asistencia marcada');
    await expect(lista).toContainText('ID 23 sin vincular');
    await expect(page.getByRole('switch')).toHaveCount(2);
    if (process.env.HUELLA_CAPTURA) await page.screenshot({ path: process.env.HUELLA_CAPTURA, fullPage: true });
    expect(contador.config).toBeGreaterThan(0);
  });

  test('el modo de prueba manda el ID al servidor y cuenta lo que contestó', async ({ page }) => {
    const contador = await montarHuella(page, { status: 200, body: { ok: true } });
    await ir(page, 'calendario/huella');
    const prueba = page.getByRole('region', { name: 'Probar sin lector' });
    await prueba.getByLabel('ID en el lector').fill('7', { timeout: 30_000 });
    await expect(prueba).toContainText('Es de María García');
    await prueba.getByRole('button', { name: 'Simular marcación' }).click();
    await expect(prueba.getByRole('status')).toContainText('Sin reserva');
    expect(contador.simular.length).toBeGreaterThan(0);
    expect(contador.simular[0]).toMatchObject({ pin: '7' });
  });

  test('vincular: si el servidor dice que el ID ya es de otro, se ve el motivo y no se da por hecho', async ({ page }) => {
    const contador = await montarHuella(page, { status: 409, body: { error: 'El ID 23 ya es de otro cliente. Desvinculalo primero.' } });
    await ir(page, 'calendario/huella');
    const seccion = page.getByRole('region', { name: 'Clientes vinculados' });
    await seccion.getByRole('button', { name: /ID 23/ }).click({ timeout: 30_000 });
    await expect(seccion.getByLabel('ID en el lector')).toHaveValue('23');
    await seccion.getByRole('combobox').fill('Ma');
    const opcion = seccion.getByRole('option').first();
    await opcion.getByRole('button').click();
    await seccion.getByRole('button', { name: 'Vincular', exact: true }).click();
    await expect(seccion.getByRole('alert')).toContainText('ya es de otro cliente');
    expect(contador.vincular.length).toBeGreaterThan(0);
    expect(contador.vincular[0]).toMatchObject({ pin: '23' });
  });
});
