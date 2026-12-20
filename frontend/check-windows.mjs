// Run only on a disposable Compose fixture after the main browser suite.
import { chromium, expect } from '@playwright/test';
import { login, origin } from '../infra/api-test-client.mjs';
expect(origin).toBe('https://localhost:18445');
expect(process.env.COMPOSE_PROJECT_NAME).toMatch(/^driveflow-ci-[0-9]+$/);
const admin = await login('admin');
const name = 'turnos-' + crypto.randomUUID().slice(0, 8);
const account = await admin.json('users', 'POST', {
  email: name + '@example.invalid',
  displayName: 'Instructora de prueba',
  role: 'INSTRUCTOR',
  password: process.env.DF_DEMO_PASSWORD,
});
await admin.auth('logout');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    baseURL: origin,
    locale: 'es-CO',
    ignoreHTTPSErrors: true,
    viewport: { width: 1440, height: 950 },
  });
  await page.goto('/acceso');
  await page.getByLabel('Correo electrónico').fill(account.email);
  await page.getByLabel('Contraseña').fill(process.env.DF_DEMO_PASSWORD);
  await page.getByRole('button', { name: /Entrar/ }).click();
  const panel = page.locator('df-catalog');
  await expect(panel.getByRole('heading', { name: 'Disponibilidad' })).toBeVisible();
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' }).format(
    new Date(Date.now() + 9 * 86400000),
  );
  async function add(start, end, code, count) {
    await panel.getByLabel('Inicio').fill(date + 'T' + start);
    await panel.getByLabel('Fin').fill(date + 'T' + end);
    await panel.getByLabel('Semanas').fill('2');
    const response = page.waitForResponse(
      (r) => r.url().endsWith('/api/v1/windows') && r.request().method() === 'POST',
    );
    await panel.getByRole('button', { name: 'Guardar' }).click();
    expect((await response).status()).toBe(code);
    await expect(panel.locator('article')).toHaveCount(count);
  }
  await add('08:00', '10:00', 200, 2);
  await add('10:00', '12:00', 200, 4);
  await add('09:59', '11:00', 409, 4);
  await expect(panel.getByRole('status')).toContainText(/Jornada del .*08:00.*10:00/);
  const items = panel.locator('article');
  for (const [i, start] of ['8:00', '10:00', '8:00', '10:00'].entries()) {
    await expect(items.nth(i)).toContainText(start);
    await expect(items.nth(i)).toContainText('Instructora de prueba');
  }
  await panel.screenshot({ path: process.env.DF_CAPTURE_DIR + '/jornadas.png' });
  await page.reload();
  await expect(items).toHaveCount(4);
  await page.getByRole('button', { name: 'Salir' }).click();
  await expect(page).toHaveURL(origin + '/acceso');
  console.log(
    'Jornadas en Chromium. Dos semanas con jornadas contiguas 08-10 y 10-12, rechazo 09:59, cuatro tarjetas tras recargar.',
  );
} finally {
  await browser.close();
}
