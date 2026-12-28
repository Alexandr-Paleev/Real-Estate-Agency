import { defineConfig } from '@playwright/test';

const DATABASE_URL =
  process.env.DATABASE_URL ??
  'postgresql://postgres:postgres@localhost:5432/e2e';
// The tests write. Not into the online database, even by mistake.
if (!['localhost', '127.0.0.1'].includes(new URL(DATABASE_URL).hostname)) {
  throw new Error('The browser tests run with a local database only.');
}

const env = {
  DATABASE_URL,
  ADMIN_PASSWORD: 'browser-tests',
  REVALIDATE_SECRET: 'browser-tests',
  CONTACT_WHATSAPP: '+66 00 000 0000',
  // Made up: they turn the search in words on, the test answers for the model.
  CLOUDFLARE_ACCOUNT_ID: 'browser-tests',
  CLOUDFLARE_API_TOKEN: 'browser-tests',
};

// The built applications, as they go online. A server that already runs is not
// reused: it may have another database.
const server = (command: string, url: string) => ({
  command,
  url,
  env,
  cwd: '..',
  reuseExistingServer: false,
});

export default defineConfig({
  forbidOnly: !!process.env.CI,
  workers: 1,
  reporter: 'list',
  outputDir: '../test-results',
  // Chrome is on GitHub's runners: nothing to download.
  use: { channel: 'chrome', baseURL: 'http://localhost:4200' },
  webServer: [
    server('npm run start:api', 'http://localhost:3000/api/properties'),
    server(
      'npm run start -w @real-estate-agency/client-portal',
      'http://localhost:4200',
    ),
    server(
      'npm run preview -w @real-estate-agency/admin-panel',
      'http://localhost:4300',
    ),
  ],
});
