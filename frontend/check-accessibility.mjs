// Local, non-mutating keyboard and computed-style checks. Never log field values.
import { chromium, expect } from '@playwright/test';
const baseURL = 'https://127.0.0.1:18446';
const browser = await chromium.launch();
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
  console.log(name, JSON.stringify(stats));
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
try {
  for (const [profile, path] of [
    ['alumno-1', '/alumno/inicio'],
    ['docente-2', '/instructor/agenda'],
    ['admin', '/admin/agenda'],
  ]) {
    const page = await browser.newPage({
      baseURL,
      ignoreHTTPSErrors: true,
      viewport: { width: 360, height: 850 },
    });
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
      await expect(page.getByRole('textbox', { name: 'Observación' })).toBeVisible();
      await survey(page, 'asistencia');
    } else {
      await tabTo(page, page.getByRole('link', { name: 'Indicadores' }));
      await key('Enter');
      await expect(page.getByRole('heading', { name: 'Ocupación' })).toBeVisible();
      await survey(page, 'indicadores');
    }
    await button('Salir').click();
    await expect(page).toHaveURL(baseURL + '/acceso');
    await page.close();
  }
} finally {
  await browser.close();
}
