import { defineConfig } from "@playwright/test";

const mockPort = Number(process.env.MOCK_API_PORT ?? 8765);

export default defineConfig({
  testDir: "./tests",
  testMatch: ["venue-ui.spec.ts", "admin-locations.spec.ts"],
  workers: 1,
  reporter: "list",
  use: {
    baseURL: process.env.QA_BASE_URL || "http://127.0.0.1:5173",
    viewport: { width: 375, height: 812 },
    trace: "retain-on-failure",
  },
  webServer: process.env.QA_BASE_URL
    ? undefined
    : [
        {
          command: "node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173 --strictPort",
          port: 5173,
          env: { VITE_API_BASE_URL: `http://127.0.0.1:${mockPort}` },
        },
        { command: `"${process.env.MOCK_PYTHON || "python3"}" tests/mock_api.py`, port: mockPort },
      ],
});
