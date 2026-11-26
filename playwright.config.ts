import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://127.0.0.1:4378' },
  webServer: { command: 'node scripts/serve.mjs 4378', url: 'http://127.0.0.1:4378', env: { DIST: process.env.DIST ?? 'dist-e2e' }, reuseExistingServer: false },
});
