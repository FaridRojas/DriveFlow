import { test, expect, Page } from '@playwright/test';
const password = process.env['DF_DEMO_PASSWORD'];
async function enter(page: Page, name: string) {
  await page.goto('/acceso');
  await page.getByLabel('Correo electrónico').fill(name + '@example.invalid');
  await page.getByLabel('Contraseña').fill(password!);
  await page.getByRole('button', { name: /Entrar/ }).click();
}
test('Perfil estudiante, reserva y cancelación', async ({ page }) => {
  await enter(page, 'alumno-4');
  await expect(page).toHaveURL(/alumno\/inicio$/);
  await page.getByRole('link', { name: 'Reservar', exact: true }).click();
  const tomorrow = new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10);
  await page.getByLabel('Desde').fill(tomorrow);
  await page.getByLabel('Desde').blur();
  await page.getByLabel('Transmisión').selectOption('AUTOMATIC');
  await expect(page.getByRole('button', { name: 'Elegir horario' }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Transmisión')).toHaveValue('AUTOMATIC');
  await expect(page.getByLabel('Desde')).toHaveValue(tomorrow);
  await page.getByRole('button', { name: 'Elegir horario' }).first().click();
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();
  await expect(page.getByRole('status')).toContainText('Reserva confirmada');
  await page.getByRole('link', { name: 'Mi agenda' }).click();
  const card = page
    .locator('article')
    .filter({ has: page.getByRole('button', { name: 'Cancelar', exact: true }) })
    .first();
  await card.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await page.getByLabel('Motivo').fill('Ensayo de interfaz');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('status')).toContainText('Reserva cancelada');
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Mi agenda', exact: true })).toBeVisible();
});
test('Docente y administración', async ({ page }) => {
  await enter(page, 'docente-1');
  await expect(page).toHaveURL(/instructor\/agenda$/);
  await expect(page.getByRole('heading', { name: 'Clases programadas' })).toBeVisible();
  await page.getByRole('button', { name: 'Salir' }).click();
  await expect(page).toHaveURL(/acceso$/);
  await enter(page, 'admin');
  const car = page.getByRole('combobox', { name: 'Vehículo', exact: true });
  await expect(page.getByRole('button', { name: 'Salir' })).toBeEnabled();
  const [vehicle] = await car.selectOption({ index: 1 });
  await expect(page.getByRole('button', { name: 'Salir' })).toBeEnabled();
  await page.reload();
  await expect(car).toHaveValue(vehicle);
  await car.selectOption('');
  await page.getByRole('link', { name: 'Indicadores' }).click();
  await expect(page.getByRole('heading', { name: 'Clases dictadas' })).toBeVisible();
  await page.getByRole('link', { name: 'Catálogos' }).click();
  await expect(page.getByLabel('Sección')).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
});
