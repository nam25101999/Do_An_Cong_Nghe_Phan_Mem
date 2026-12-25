import { defineConfig } from '@playwright/test';

// Test giao diện chạy trên bản build thật, dùng cổng và database riêng nên không đụng dữ liệu đang phát triển.
const API = 4100, WEB = 5183, baseURL = `http://127.0.0.1:${WEB}`, reuseExistingServer = !process.env.CI, cwd = '..';
const ADMIN_PASSWORD = 'mat-khau-chi-de-test';
export default defineConfig({
  testDir: '.', outputDir: 'results', timeout: 60_000, expect: { timeout: 15_000 }, fullyParallel: true, workers: 6, forbidOnly: !!process.env.CI, reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh', channel: process.env.CI ? undefined : 'chrome', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: [
    { command: 'node server.mjs', url: `http://127.0.0.1:${API}/api/health`, timeout: 120_000, reuseExistingServer,
      env: { NODE_ENV: 'production', API_PORT: String(API), WEB_ORIGIN: baseURL, DATABASE_URL: process.env.E2E_DATABASE_URL ?? 'postgresql://app:app@127.0.0.1:5433/brain_arena_test_e2e', REDIS_URL: '', SEED_DEMO_PASSWORD: ADMIN_PASSWORD } },
    { command: `npm run build -w frontend && npm exec -w frontend -- next start -p ${WEB}`, cwd, url: baseURL, timeout: 180_000, reuseExistingServer, env: { API_URL: `http://127.0.0.1:${API}`, NEXT_DIST: '.next/e2e' } },
  ],
});
