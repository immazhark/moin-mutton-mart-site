import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://127.0.0.1:4377' },
  webServer: { command: 'node scripts/serve.mjs 4377', url: 'http://127.0.0.1:4377', reuseExistingServer: true },
});
