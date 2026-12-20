// Read-only tour of the local demo. Creates and closes test sessions only.
import { chromium, expect } from '@playwright/test';
const baseURL = process.env.DF_ORIGIN || 'https://127.0.0.1:18446';
const url = new URL(baseURL);
if (!['127.0.0.1', 'localhost'].includes(url.hostname) || url.protocol !== 'https:')
  throw Error('Se requiere HTTPS local');
const browser = await chromium.launch();
try {
  for (const [account, route] of [
    ['alumno-1', '/alumno/inicio'],
    ['docente-2', '/instructor/agenda'],
    ['admin', '/admin/agenda'],
  ]) {
    const context = await browser.newContext({
      baseURL,
      ignoreHTTPSErrors: true,
      viewport: { width: 360, height: 800 },
    });
    const page = await context.newPage();
    await page.goto('/acceso');
    await page.getByLabel('Correo electrónico').fill(account + '@example.invalid');
    await page.getByLabel('Contraseña').fill(process.env.DF_DEMO_PASSWORD);
    await page.getByRole('button', { name: /Entrar/ }).click();
    await expect(page).toHaveURL(baseURL + route);
    await expect(page.getByRole('button', { name: 'Salir' })).toBeEnabled();
    if (account === 'alumno-1') {
      await expect(page.locator('.balance progress')).toHaveCount(2);
      await page.goto('/admin/indicadores');
      await expect(page).toHaveURL(baseURL + route);
      await page.getByRole('link', { name: 'Reservar', exact: true }).click();
      await page.getByLabel('Transmisión').selectOption('AUTOMATIC');
      await expect(page.getByRole('button', { name: 'Elegir horario' }).first()).toBeVisible();
    } else if (account === 'docente-2') {
      await page.getByLabel('Estado').selectOption('BOOKED');
      await page.reload();
      await expect(page.getByLabel('Estado')).toHaveValue('BOOKED');
      await expect(page.getByRole('heading', { name: 'Clases programadas' })).toBeVisible();
    } else {
      await page.getByRole('link', { name: 'Indicadores' }).click();
      await expect(page.getByRole('heading', { name: 'Ocupación' })).toBeVisible();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    const second = await context.newPage();
    await second.goto(route);
    await expect(second.getByRole('button', { name: 'Salir' })).toBeEnabled();
    await page.getByRole('button', { name: 'Salir' }).click();
    await expect(page).toHaveURL(baseURL + '/acceso');
    await second.reload();
    await expect(second).toHaveURL(baseURL + '/acceso');
    await context.close();
    console.log(account, route, 'OK');
  }
} finally {
  await browser.close();
}
