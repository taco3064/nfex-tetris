const { defineConfig, devices } = require('@playwright/test');

const port = Number(process.env.E2E_PORT) || 4173;

module.exports = defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${port}` },
  webServer: {
    command: 'node e2e/server.js',
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: !process.env.CI,
    env: { E2E_PORT: String(port) },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    // The game detects mobile from "iPhone" in the user agent; CI installs only Chromium.
    { name: 'mobile', use: { ...devices['iPhone 15'], browserName: 'chromium' } },
  ],
});
