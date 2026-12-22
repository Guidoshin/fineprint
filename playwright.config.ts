import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e', testMatch: '**/*.e2e.ts',
  use: {
    baseURL: 'http://localhost:4173', locale: 'en-US', viewport: { width: 1440, height: 900 },
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  webServer: { command: 'npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: true },
});
