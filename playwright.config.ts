import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: "list",
  use: {
    baseURL: "http://localhost:3000",
    headless: true,
    viewport: { width: 1280, height: 720 },
    launchOptions: {
      // Phaser's 3D scene needs WebGL in headless Chromium too.
      args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "pnpm dev --port 3000",
    url: "http://localhost:3000",
    env: { VITE_POCKETBASE_URL: "https://pb.e2e.test" },
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
