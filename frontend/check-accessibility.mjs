// Dedicated CI database only. Never log field values.
import { fileURLToPath } from 'node:url';
import { chromium, firefox, expect } from '@playwright/test';
const baseURL = process.env.DF_ORIGIN;
expect(baseURL).toBe('https://localhost:18445');
const axePath = fileURLToPath(
  new URL('../infra/a11y/node_modules/axe-core/axe.min.js', import.meta.url),
);
const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];
const issues = [];
let current;
async function survey(page, name) {
  const stats = await page.evaluate(() => {
    const rgb = (value) => value.match(/[0-9.]+/g)?.map(Number) ?? [];
    const luminance = (channels) =>
      channels
        .slice(0, 3)
        .map((v) => v / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
        .reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i], 0);
    let measured = 0,
      minimum = Infinity;
    const failures = [];
    const nodes = document.querySelectorAll('body *');
    for (const node of nodes) {
      if (node.getClientRects().length === 0 || node.matches(':disabled,option')) continue;
      if (
        node.matches('input,select,textarea') &&
        !node.labels?.length &&
        !node.getAttribute('aria-label')
      )
        failures.push(node.tagName + ' label');
      if (
        !Array.from(node.childNodes).some((c) => c.nodeType === 3 && c.textContent.trim()) &&
        !node.matches('input,select,textarea')
      )
        continue;
      const style = getComputedStyle(node);
      let bg,
        parent = node;
      while (parent) {
        bg = rgb(getComputedStyle(parent).backgroundColor);
        if (bg.length === 3) break;
        parent = parent.parentElement;
      }
      const a = luminance(rgb(style.color)),
        b = luminance(bg.length === 3 ? bg : [255, 255, 255]);
      const contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      minimum = Math.min(minimum, contrast);
      measured++;
      if (contrast < 4.5)
        failures.push(node.tagName + ' ' + node.className + ' ' + contrast.toFixed(2));
    }
    return {
      measured,
      minimum: minimum.toFixed(2),
      failures,
      overflow: document.documentElement.scrollWidth > innerWidth,
    };
  });
  const scan = await page.evaluate(async (tags) => {
    const result = await window.axe.run({ runOnly: { type: 'tag', values: tags } });
    return {
      passes: result.passes.length,
      incomplete: result.incomplete.map(
        (r) => r.id + ' ' + JSON.stringify(r.nodes.slice(0, 3).map((n) => n.target)),
      ),
      violations: result.violations.map((r) => [r.id, r.nodes.map((n) => n.target).slice(0, 4)]),
    };
  }, wcag);
  console.log(current, name, JSON.stringify({ ...stats, ...scan }));
  if (scan.violations.length) issues.push([current, name, scan.violations]);
  expect(stats.failures).toHaveLength(0);
  expect(stats.overflow).toBe(false);
}
async function tabTo(page, locator) {
  await expect(locator).toBeVisible();
  for (let i = 0; i < 120; i++) {
    if (await locator.evaluate((el) => el === document.activeElement)) {
      expect(
        await locator.evaluate((el) => parseFloat(getComputedStyle(el).outlineWidth)),
      ).toBeGreaterThanOrEqual(2);
      return;
    }
    await page.keyboard.press('Tab');
  }
  throw Error('Sin acceso al control desde teclado');
}
async function verify(browser, width) {
  for (const [profile, path] of [
    ['alumno-1', '/alumno/inicio'],
    ['docente-2', '/instructor/agenda'],
    ['admin', '/admin/agenda'],
  ]) {
    const page = await browser.newPage({
      baseURL,
      locale: 'es-CO',
      ignoreHTTPSErrors: true,
      viewport: { width, height: 850 },
    });
    await page.addInitScript({ path: axePath });
    const key = (k) => page.keyboard.press(k);
    const button = (name) => page.getByRole('button', { name, exact: true });
    await page.goto('/acceso');
    await expect(page.getByRole('button', { name: /Entrar/ })).toBeEnabled();
    if (profile === 'alumno-1') await survey(page, 'login');
    await tabTo(page, page.getByLabel('Correo electrónico'));
    await page.keyboard.insertText(profile + '@example.invalid');
    await key('Tab');
    await page.keyboard.insertText(process.env.DF_DEMO_PASSWORD);
    await key('Tab');
    await key('Enter');
    await expect(page).toHaveURL(baseURL + path);
    await expect(button('Salir')).toBeEnabled();
    await survey(page, path);
    if (profile === 'alumno-1') {
      await tabTo(page, page.getByRole('link', { name: 'Reservar', exact: true }));
      await key('Enter');
      const choose = button('Elegir horario').first();
      await tabTo(page, choose);
      await survey(page, 'horarios');
      await key('Enter');
      await expect(button('Confirmar reserva')).toBeFocused();
      await survey(page, 'revisar');
      await key('Tab');
      await expect(button('Volver')).toBeFocused();
      await key('Enter');
    } else if (profile === 'docente-2') {
      await tabTo(page, page.getByRole('link', { name: 'Asistencia' }).first());
      await key('Enter');
      const attendance = page.getByLabel('Asistencia').first();
      await tabTo(page, attendance);
      await key('ArrowDown');
      await key('Enter');
      await expect(page.getByRole('textbox', { name: 'Observación' })).toBeVisible();
      await tabTo(page, page.getByRole('textbox', { name: 'Observación' }));
      await page.keyboard.insertText('Comprobación de un texto largo. '.repeat(24));
      await tabTo(page, button('Cerrar clase'));
      await key('Enter');
      await expect(page.getByRole('alert')).toContainText('cinco notas');
      await survey(page, 'asistencia');
    } else {
      await tabTo(page, page.getByRole('link', { name: 'Indicadores' }));
      await key('Enter');
      await expect(page.getByRole('heading', { name: 'Ocupación' })).toBeVisible();
      await survey(page, 'indicadores');
      await tabTo(page, page.getByRole('link', { name: 'Catálogos' }));
      await key('Enter');
      await page.getByLabel('Sección').selectOption('blocks');
      const form = page.locator('df-catalog');
      const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' }).format(
        new Date(Date.now() + 2 * 86400000),
      );
      await form.getByRole('combobox', { name: 'Instructor' }).selectOption({ label: 'docente 1' });
      await form.getByLabel('Inicio').fill(date + 'T10:00');
      await form.getByLabel('Fin').fill(date + 'T11:00');
      await form.getByLabel('Motivo').fill('Comprobación de cruce');
      await tabTo(page, button('Guardar'));
      const pending = page.waitForResponse(
        (r) => r.url().endsWith('/api/v1/blocks') && r.request().method() === 'POST',
      );
      await key('Enter');
      expect((await pending).status()).toBe(409);
      const feedback = form.getByRole('status');
      await expect(feedback).toContainText(/Teoría del .*10:00.*11:00/);
      await expect(form.getByLabel('Motivo')).toHaveValue('Comprobación de cruce');
      await survey(page, 'cruce');
      if (process.env.DF_CAPTURE_DIR && current === 'chromium-360') {
        await form.screenshot({ path: process.env.DF_CAPTURE_DIR + '/cruce.png' });
      }
    }
    await button('Salir').click();
    await expect(page).toHaveURL(baseURL + '/acceso');
    await page.close();
  }
}
for (const engine of [chromium, firefox]) {
  const browser = await engine.launch();
  try {
    for (const width of [360, 768, 1440]) {
      current = engine.name() + '-' + width;
      await verify(browser, width);
    }
  } finally {
    await browser.close();
  }
}
expect(issues).toEqual([]);
console.log(
  '54 estados en 6 configuraciones. Teclado, formularios, contraste y axe-core sin infracciones automáticas.',
);
