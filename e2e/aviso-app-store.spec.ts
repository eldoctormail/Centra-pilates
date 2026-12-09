import { test, expect } from '@playwright/test';
import { montar, ir } from './panel-sembrado';

// El aviso «Descargá Centra en Google Play para tus clientes»: sale a la propietaria, lleva a la ficha de la app
// y, al cerrarlo, no vuelve en ese navegador.

test('sale, lleva a Google Play y al cerrarlo no vuelve', async ({ page }) => {
  await montar(page, { avisoAppStore: true });
  // El panel nuevo es el que ven los estudios: se enciende como en producción.
  await page.route((u) => u.pathname === '/api/estudio/interruptores', (r) => r.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ panelNuevo: true, shellNuevo: true, miWebNueva: true, miWebShopify: true }),
  }));
  await ir(page, 'dashboard');
  const aviso = page.getByTestId('aviso-app-store');
  await expect(aviso).toBeVisible({ timeout: 30_000 });
  await expect(aviso).toContainText('Descargá Centra en Google Play para tus clientes');
  const enlace = aviso.getByRole('link', { name: 'Ver en Google Play' });
  await expect(enlace).toHaveAttribute('href', /^https:\/\/play\.google\.com\/store\/apps\/details\?id=/);
  await expect(enlace).toHaveAttribute('rel', /noopener/);

  await aviso.getByRole('button', { name: 'Cerrar aviso' }).click();
  await expect(aviso).toHaveCount(0);
  await page.reload();
  await expect(page.locator('a[href="/calendario"]:visible').first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('aviso-app-store')).toHaveCount(0);
});
