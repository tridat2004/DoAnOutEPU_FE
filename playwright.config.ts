import { defineConfig } from '@playwright/test'

/**
 * Browser tests against the real API on a disposable database (see e2e/global-setup.ts).
 * The app keeps its normal addresses; Chrome sends localhost:5173 and localhost:3000 to the test servers,
 * so a development frontend and backend can stay open meanwhile.
 */
export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/global-setup.ts',
  workers: 3,
  fullyParallel: true,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  outputDir: 'node_modules/.e2e/results',
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    locale: 'en-US',
    timezoneId: 'Asia/Ho_Chi_Minh',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    launchOptions: { args: ['--host-resolver-rules=MAP localhost:3000 127.0.0.1:3100, MAP localhost:5173 127.0.0.1:4173'] },
  },
  webServer: {
    command: 'npx vite build --outDir node_modules/.e2e/site --emptyOutDir --logLevel error && npx vite preview --outDir node_modules/.e2e/site --host 127.0.0.1 --port 4173 --strictPort',
    env: { VITE_API_BASE_URL: 'http://localhost:3000/api/v1' },
    url: 'http://127.0.0.1:4173',
    timeout: 90_000,
  },
})
