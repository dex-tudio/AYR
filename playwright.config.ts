import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/web',
  timeout: 60000,
  // The first load after a fresh export can take several seconds on a cold machine; wait for it instead of retrying.
  expect: { timeout: 15000 },
  // Payment times show in the phone's local time; the fake ledger is a day in Korea.
  use: { baseURL: 'http://127.0.0.1:4173', browserName: 'chromium', timezoneId: 'Asia/Seoul', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: { command: `${process.platform === 'win32' ? 'python' : 'python3'} scripts/serve-web.py 4173 dist-web`, url: 'http://127.0.0.1:4173', reuseExistingServer: false },
  projects: [
    { name: 'mobile', use: { viewport: { width: 390, height: 844 } } },
    { name: 'narrow-dark', use: { viewport: { width: 320, height: 740 }, colorScheme: 'dark' } },
  ],
});
