import { defineConfig } from '@playwright/test';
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
      use: { browserName, viewport: { width, height: 900 } },
    })),
  ),
});
