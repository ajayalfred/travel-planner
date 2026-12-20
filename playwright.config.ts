import { defineConfig } from "@playwright/test";
const url = process.env.PLANNER_TEST_URL ?? "http://127.0.0.1:3078";
export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: true,
  workers: 3,
  reporter: "list",
  use: {
    baseURL: url,
    viewport: { width: 1440, height: 1000 },
    channel: process.env.PLAYWRIGHT_CHANNEL,
    trace: "retain-on-failure",
  },
  webServer: process.env.PLANNER_TEST_URL
    ? undefined
    : {
        command: "npm run start -- --hostname 127.0.0.1 --port 3078",
        url,
        reuseExistingServer: false,
      },
});
