import { defineConfig, devices } from '@playwright/test'

// Cyber HQ end to end: the real Worker on this computer (wrangler dev with a local D1, no Cloudflare account needed)
// and a dev server pointed at it. First time: `npm ci`, `npm run gen:keys` and `npm run db:local` in server/api.
// Run: npm run test:e2e:cyber   (creates a guest player on the live Supabase project)
export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: /cyber|control|chat|classes/,
  timeout: 300_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: [['list']],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:5273',
    actionTimeout: 15_000,
    trace: 'retain-on-failure',
    launchOptions: { args: ['--enable-gpu', '--ignore-gpu-blocklist'] },
  },
  webServer: [
    { command: 'npm run dev --prefix server/api', url: 'http://localhost:8790/health', reuseExistingServer: true, timeout: 120_000 },
    { command: 'npx vite --port 5273 --strictPort', url: 'http://localhost:5273', reuseExistingServer: true, env: { VITE_CYBER_API_URL: 'http://localhost:8790' } },
  ],
})
