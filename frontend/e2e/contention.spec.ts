import { test, expect, BrowserContext } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs/promises';
async function authenticate(context: BrowserContext, base: string, name: string) {
  const csrf = await context.request.get(base + '/api/v1/auth/csrf');
  const r = await context.request.post(base + '/api/v1/auth/login', {
    headers: { 'X-XSRF-TOKEN': (await csrf.json()).token, Origin: base },
    data: { email: name + '@example.invalid', password: process.env['DF_DEMO_PASSWORD'] },
  });
  expect(r.status()).toBe(200);
}
test(
  'Dos navegadores confirman la misma franja',
  { tag: '@race' },
  async ({ browser, baseURL }) => {
    const capture = process.env['DF_CAPTURE_DIR'];
    const contexts = await Promise.all(
      [1, 2].map(() =>
        browser.newContext({
          ignoreHTTPSErrors: true,
          viewport: { width: 1200, height: 800 },
          ...(capture ? { recordVideo: { dir: capture, size: { width: 960, height: 640 } } } : {}),
        }),
      ),
    );
    try {
      const pages = await Promise.all(
        contexts.map(async (c, i) => {
          await authenticate(c, baseURL!, 'alumno-' + (i + 8));
          const p = await c.newPage();
          await p.goto(baseURL + '/alumno/reservar');
          await p.getByLabel('Transmisión').selectOption('AUTOMATIC');
          await expect(
            p
              .locator('.cards article')
              .filter({ has: p.getByRole('button', { name: 'Elegir horario' }) })
              .first(),
          ).toContainText('Automático');
          await p.getByRole('button', { name: 'Elegir horario' }).first().click();
          return p;
        }),
      );
      const replies = pages.map((p) =>
        p.waitForResponse(
          (r) => r.url().endsWith('/api/v1/bookings') && r.request().method() === 'POST',
        ),
      );
      await Promise.all(
        pages.map((p) => p.getByRole('button', { name: 'Confirmar reserva' }).click()),
      );
      const results = await Promise.all(replies);
      expect(results.map((r) => r.status()).sort()).toEqual([201, 409]);
      const winner = pages[results.findIndex((r) => r.status() === 201)],
        loser = pages.find((p) => p !== winner)!;
      await expect(winner.getByRole('status')).toContainText('confirmada');
      await expect(loser.getByRole('status')).toContainText('disponible');
      await expect(loser.getByRole('button', { name: 'Elegir horario' }).first()).toBeVisible();
      if (capture) {
        await expect(winner.getByRole('status')).toBeInViewport();
      await expect(loser.getByRole('status')).toBeInViewport();
      await winner.screenshot({ path: path.join(capture, 'reserva-confirmada.png') });
        await loser.screenshot({ path: path.join(capture, 'franja-ocupada.png') });
      }
      if (capture) {
        const video = winner.video()!;
        await winner.close();
        await video.saveAs(path.join(capture, 'primera-reserva.webm'));
      }
    } finally {
      await Promise.all(contexts.map((c) => c.close()));
    }
  },
);
test('Capturas de los tres perfiles', { tag: '@capture' }, async ({ browser, baseURL }, info) => {
  const dir = process.env['DF_CAPTURE_DIR'] ?? info.outputDir;
  await fs.mkdir(dir, { recursive: true });
  for (const [name, route] of [
    ['alumno-1', 'alumno/inicio'],
    ['docente-1', 'instructor/agenda'],
    ['admin', 'admin/indicadores'],
  ]) {
    const c = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: info.project.use.viewport!,
    });
    try {
      await authenticate(c, baseURL!, name);
      const p = await c.newPage();
      await p.goto(baseURL + '/' + route);
      await expect(p.locator('.panel h2').first()).toBeVisible();
      await expect(p.locator('article').first()).toBeVisible();
      await expect(p.getByRole('button', { name: 'Salir' })).toBeEnabled();
      await p.screenshot({ path: path.join(dir, name + '-' + info.project.name + '.png') });
    } finally {
      await c.close();
    }
  }
});
