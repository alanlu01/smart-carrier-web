import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "preview-live-layout.spec.ts",
  workers: 1,
  reporter: "list",
  timeout: 40_000,
  use: {
    baseURL: "http://127.0.0.1:5177",
    browserName: "chromium",
    channel: "msedge",
    viewport: { width: 375, height: 667 },
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: `"${process.execPath}" node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5177 --strictPort`,
      port: 5177,
      env: {
        VITE_API_BASE_URL: "http://127.0.0.1:8766",
        VITE_PREVIEW_ONLY: "false",
        VITE_BASE_PATH: "/",
      },
    },
    {
      command: `"${process.env.MOCK_PYTHON || "python"}" tests/mock_api.py`,
      port: 8766,
      env: { MOCK_API_PORT: "8766" },
    },
  ],
});
