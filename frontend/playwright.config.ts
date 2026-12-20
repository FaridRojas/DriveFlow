import { defineConfig } from '@playwright/test';
function excludedTests(browser: string, width: number) {
  if (browser !== 'chromium' || width === 768) return /@race|@capture/;
  if (width === 360) return /@race/;
  return undefined;
}
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  retries: 0,
  timeout: 60000,
  reporter: 'list',
  use: {
    baseURL: process.env['DF_ORIGIN'] || 'https://localhost:18443',
    ignoreHTTPSErrors: true,
    trace: 'off',
    video: 'off',
  },
  projects: (['chromium', 'firefox'] as const).flatMap((browserName) =>
    [360, 768, 1440].map((width) => ({
      name: browserName + '-' + width,
      // Desktop exercises the two isolated sessions. Capture the narrow and wide layouts.
      grepInvert: excludedTests(browserName, width),
      use: { browserName, viewport: { width, height: 900 } },
    })),
  ),
});
