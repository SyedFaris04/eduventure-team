import { defineConfig, devices } from '@playwright/test'

// E2E runs against the live Supabase project in .env.local (creates a few guest users per run).
// A second dev server on 5174 points at an unreachable backend to test the offline path.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  workers: 1, // one shared project + guest sign-in rate limits
  reporter: [['list']],
  use: { trace: 'retain-on-failure' },
  projects: [
    {
      name: 'online',
      // academy.spec.ts and hall.spec.ts are left out: this game hides those lessons (decision #84). Cyber HQ has its
      // own config (playwright.cyber.config.ts), because it needs the local Worker.
      testMatch: ['first-run.spec.ts', 'world.spec.ts', 'islands.spec.ts', 'pet.spec.ts', 'parents.spec.ts', 'harvest.spec.ts', 'board.spec.ts', 'landscape.spec.ts', 'island.spec.ts', 'phone-fit.spec.ts', 'story.spec.ts', 'visits.spec.ts', 'a11y.spec.ts', 'treasure.spec.ts'],
      // Software WebGL so the 3D world renders in headless runs.
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:5173', launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader'] } },
    },
    // Device-pass screenshots (a tool; skipped unless DEVICE_SHOTS is set).
    { name: 'devices', testMatch: ['device-shots.spec.ts', 'site-shots.spec.ts'], use: { baseURL: 'http://localhost:5173', launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader'] } } },
    { name: 'offline', testMatch: 'offline.spec.ts', use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:5174' } },
    // The website (site/), on its own dev server. No sign-in.
    { name: 'site', testMatch: 'site.spec.ts', use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:5175', launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader'] } } },
  ],
  webServer: [
    // No Worker answers at this address: the tests that need one stand in for it (phone-fit.spec.ts, friend chat).
    { command: 'npx vite --port 5173 --strictPort', url: 'http://localhost:5173', reuseExistingServer: true, env: { VITE_CYBER_API_URL: 'http://localhost:8790' } },
    { command: 'npx vite -c vite.site.config.ts --port 5175 --strictPort', url: 'http://localhost:5175/eduventure-team/', reuseExistingServer: true },
    {
      command: 'npx vite --port 5174 --strictPort',
      url: 'http://localhost:5174',
      reuseExistingServer: false,
      env: { VITE_SUPABASE_URL: 'http://127.0.0.1:9' }, // process env beats .env.local in Vite
    },
  ],
})
