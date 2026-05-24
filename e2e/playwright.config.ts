import { defineConfig } from '@playwright/test';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.test' });

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://localhost:3000', trace: 'on-first-retry' },
  webServer: [
    {
      command: 'npm run dev',
      cwd: '../backend',
      port: 3010,
      reuseExistingServer: !process.env.CI,
      env: { DATABASE_URL: process.env.DATABASE_URL_E2E! },
      timeout: 60_000,
    },
    {
      command: 'npm start',
      cwd: '../frontend',
      port: 3000,
      reuseExistingServer: !process.env.CI,
      env: { BROWSER: 'none', GENERATE_SOURCEMAP: 'false', TSC_COMPILE_ON_ERROR: 'true' },
      timeout: 120_000,
    },
  ],
});
