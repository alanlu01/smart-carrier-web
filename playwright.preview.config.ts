import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "preview-ui.spec.ts",
  workers: 1,
  timeout: 30_000,
  reporter: "list",
  use: {
    baseURL: process.env.QA_BASE_URL || "http://127.0.0.1:5176",
    browserName: "chromium",
    channel: "msedge",
    viewport: { width: 390, height: 844 },
    trace: "retain-on-failure",
  },
});
