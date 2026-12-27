import { defineConfig, devices } from "@playwright/test";

// CI installs every engine. Locally, set ALL_BROWSERS=1 after `npx playwright install webkit firefox`.
const allBrowsers = Boolean(process.env.CI || process.env.ALL_BROWSERS);

export default defineConfig({
  testDir: "./e2e",
  outputDir: "test-results",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { NEXT_TELEMETRY_DISABLED: "1" },
  },
  projects: [
    {
      name: "desktop-chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 7"] },
    },
    ...(allBrowsers
      ? [
          { name: "iphone-safari", testMatch: "browsers.spec.ts", use: { ...devices["iPhone 15"] } },
          { name: "ipad-safari", testMatch: "browsers.spec.ts", use: { ...devices["iPad Pro 11 landscape"] } },
          { name: "desktop-safari", testMatch: "browsers.spec.ts", use: { ...devices["Desktop Safari"] } },
          { name: "desktop-firefox", testMatch: "browsers.spec.ts", use: { ...devices["Desktop Firefox"] } },
        ]
      : []),
  ],
});
