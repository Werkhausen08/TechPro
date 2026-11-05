import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/browser",
  fullyParallel: false,
  use: {
    baseURL: "http://127.0.0.1:3100",
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
      args: ["--no-sandbox"],
    },
  },
  webServer: [
    {
      command: "PORT=3100 DATA_PATH=.data/e2e.sqlite npm run start",
      url: "http://127.0.0.1:3100",
      reuseExistingServer: false,
    },
    {
      command: "PORT=3101 DATA_PATH=.data/e2e-dev.sqlite npm run dev",
      url: "http://127.0.0.1:3101",
      reuseExistingServer: false,
    },
  ],
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 1000 } } },
    {
      name: "mobile",
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
});
