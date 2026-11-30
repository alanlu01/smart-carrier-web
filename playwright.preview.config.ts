import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "preview-ui.spec.ts",
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 20_000 },
  outputDir: process.env.QA_BASE_URL ? "test-results/hosted" : "test-results/local",
  reporter: "list",
  use: {
    baseURL: process.env.QA_BASE_URL || "http://127.0.0.1:5176",
    browserName: "chromium",
    channel: "msedge",
    viewport: { width: 390, height: 844 },
    trace: "retain-on-failure",
  },
});
