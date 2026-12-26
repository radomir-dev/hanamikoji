import { defineConfig } from "@playwright/test";

const host = "127.0.0.1";
const port = Number(process.env.CLS_PORT ?? "8792");
const baseURL = `http://${host}:${port}`;

export default defineConfig({
  testDir: "./web/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["./web/e2e/cls-reporter.ts"]],
  use: {
    baseURL,
    viewport: { width: 1280, height: 800 },
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
  webServer: {
    command: `python3 -m studio --host ${host} --port ${port} --logs-dir .slim/cls-logs`,
    url: `${baseURL}/debugger`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
