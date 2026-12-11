import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results',
  fullyParallel: false,
  workers: 1,
  globalSetup: './tests/e2e/global-setup.ts',
  use: { baseURL: 'http://localhost:3100', trace: 'on-first-retry' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'pnpm build && PORT=3100 node .output/server/index.mjs',
    url: 'http://localhost:3100/api/waktu',
    timeout: 120_000,
    reuseExistingServer: false,
    env: {
      DATABASE_URL:
        process.env.DATABASE_URL ??
        'postgres://postgres:postgres@127.0.0.1:5433/postgres',
      BETTER_AUTH_SECRET:
        process.env.BETTER_AUTH_SECRET ??
        'simasjid-e2e-secret-minimal-32-karakter',
      BETTER_AUTH_URL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3100',
      CRON_SECRET: process.env.CRON_SECRET ?? 'simasjid-e2e-cron-secret',
    },
  },
})
