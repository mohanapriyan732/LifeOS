import { defineConfig, devices } from '@playwright/test';

// LifeOS is a local-first app, so end-to-end tests run against the real dev
// server and its SQLite database. Most tests only read data; workflow tests
// create a uniquely named record and delete it again when they finish.
// SQLite allows a single writer, so the suite runs in one worker: parallel
// browser workers would queue writes behind each other and make read requests
// that refresh the same pages appear to hang.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [['list']],
  expect: { timeout: 10_000 },
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
    // Windows ships with Edge, so the suite can run without downloading a
    // second browser. Set PLAYWRIGHT_CHANNEL to override (for example chrome).
    channel: process.env.PLAYWRIGHT_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined),
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'] },
      // Write workflows run on desktop only; see e2e/workflows.spec.js.
      testIgnore: /workflows\.spec\.js/,
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
