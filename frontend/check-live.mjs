// Two sessions for the same synthetic learner, one using the browser and one using HTTPS.
import { chromium, expect } from '@playwright/test';
import { login, origin, headers } from '../infra/api-test-client.mjs';
const learner = 'alumno-11';
const api = await login(learner);
const enrollment = (await api.json('me/enrollments')).find((e) => e.status === 'ACTIVE');
const from = Date.now() + 5 * 86400000;
const query = new URLSearchParams({
  from: new Date(from).toISOString(),
  to: new Date(from + 86400000).toISOString(),
  enrollmentId: enrollment.id,
  kind: 'PRACTICE',
});
const [slot] = await api.json('availability?' + query);
const body = {
  kind: 'PRACTICE',
  startsAt: slot.startsAt,
  instructorId: slot.instructorId,
  vehicleId: slot.vehicleId,
  enrollmentId: enrollment.id,
};
const browser = await chromium.launch();
let active;
async function book() {
  active = await api.json('bookings', 'POST', body, headers());
}
async function cancel() {
  await api.json(
    'bookings/' + active.id + '/cancel',
    'POST',
    { reason: 'Ensayo canal' },
    headers(active.version),
  );
  active = null;
}
try {
  const page = await browser.newPage({ ignoreHTTPSErrors: true });
  const next = page.locator('.next h3');
  const empty = page.getByText('No tienes clases próximas.');
  await page.goto(origin + '/acceso');
  const mail = page.getByLabel('Correo electrónico');
  await mail.focus();
  await page.keyboard.type(learner + '@example.invalid');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Contraseña')).toBeFocused();
  await page.keyboard.insertText(process.env.DF_DEMO_PASSWORD);
  const enter = page.getByRole('button', { name: /Entrar/ });
  await expect(enter).toBeEnabled();
  await page.keyboard.press('Tab');
  await expect(enter).toBeFocused();
  const ready = page
    .waitForEvent('websocket')
    .then((socket) =>
      socket.waitForEvent('framereceived', {
        predicate: (frame) => frame.payload === 'ready',
        timeout: 5000,
      }),
    );
  await page.keyboard.press('Enter');
  await ready;
  await expect(page.getByRole('button', { name: 'Salir' })).toBeEnabled();
  await expect(empty).toBeVisible();
  const start = performance.now();
  await book();
  await expect(next).toBeVisible({ timeout: 3000 });
  const elapsed = performance.now() - start;
  expect(elapsed).toBeLessThan(3000);
  console.log('Sincronización del navegador en ms', Math.round(elapsed));
  await cancel();
  await expect(empty).toBeVisible({ timeout: 3000 });
  let attempts = 0;
  await page.route('**/api/v1/ws-ticket', (route) => {
    attempts++;
    return route.fulfill({ status: 503, body: '{}' });
  });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Salir' })).toBeEnabled();
  await expect(empty).toBeVisible();
  const fallback = performance.now();
  await book();
  await expect(next).toBeVisible({ timeout: 33500 });
  expect(attempts).toBeGreaterThan(1);
  console.log(
    'Respaldo HTTP en ms',
    Math.round(performance.now() - fallback),
    'intentos',
    attempts,
  );
  const online = page
    .waitForEvent('websocket', { timeout: 35000 })
    .then((socket) =>
      socket.waitForEvent('framereceived', {
        predicate: (frame) => frame.payload === 'ready',
        timeout: 5000,
      }),
    );
  await page.unroute('**/api/v1/ws-ticket');
  await online;
  await expect(page.getByRole('button', { name: 'Salir' })).toBeEnabled();
  await cancel();
  await expect(empty).toBeVisible({ timeout: 3000 });
  await page.getByRole('button', { name: 'Salir' }).click();
  await expect(enter).toBeVisible();
  console.log('Teclado, reconexión y cierre verificados.');
} finally {
  await browser.close();
  if (active) await cancel();
  await api.auth('logout');
}
