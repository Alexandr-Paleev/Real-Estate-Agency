import { defineConfig } from '@playwright/test';

// For live.check.ts, which `npm run e2e` leaves out by its name.
export default defineConfig({
  testMatch: 'live.check.ts',
  retries: 1, // one failure may be the network's
  timeout: 180_000,
  reporter: 'list',
  outputDir: '../test-results',
  use: { channel: 'chrome', baseURL: 'https://rea-site-tau.vercel.app' },
});
