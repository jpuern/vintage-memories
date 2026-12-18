import { defineConfig, devices } from "@playwright/test";

const localURL = new URL(
  process.env.VINTAGE_BASE || "/",
  "http://127.0.0.1:4173",
).href;
const publishedURL = process.env.PLAYWRIGHT_BASE_URL;

export default defineConfig({
  testDir: "./tests/e2e",
  forbidOnly: true,
  use: {
    ...devices["Desktop Chrome"],
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    baseURL: publishedURL || localURL,
    trace: "retain-on-failure",
  },
  webServer: publishedURL
    ? undefined
    : {
        command:
          "node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173 --strictPort",
        url: localURL,
      },
});
