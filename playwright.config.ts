import { defineConfig, devices } from "@playwright/test";
import { assertIsolatedE2EEnvironment } from "./tests/e2e/e2e-safety";

// This config is intentionally unusable against a Preview or Production URL.
// The guard runs at config load, before global setup, browser login or cleanup.
assertIsolatedE2EEnvironment();

const baseURL = process.env.KREW_E2E_BASE_URL ?? "http://127.0.0.1:3000";
const localServiceRoleKey = process.env.KREW_E2E_LOCAL_SERVICE_ROLE_KEY!;
const localServerEnv: Record<string, string> = { ...process.env } as Record<string, string>;
delete localServerEnv.KREW_E2E_LOCAL_SERVICE_ROLE_KEY;
delete localServerEnv.KREW_E2E_EMAIL;
delete localServerEnv.KREW_E2E_PASSWORD;
delete localServerEnv.KREW_E2E_PARTICIPANT_EMAIL;
localServerEnv.krewproject_SUPABASE_URL = process.env.NEXT_PUBLIC_krewproject_SUPABASE_URL!;
localServerEnv.krewproject_SUPABASE_SERVICE_ROLE_KEY = localServiceRoleKey;
localServerEnv.SUPABASE_URL = process.env.NEXT_PUBLIC_krewproject_SUPABASE_URL!;
localServerEnv.SUPABASE_SERVICE_ROLE_KEY = localServiceRoleKey;
// Do not expose the privileged key to Playwright test workers or browser contexts.
delete process.env.KREW_E2E_LOCAL_SERVICE_ROLE_KEY;

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  globalTeardown: "./tests/e2e/global-teardown.ts",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  // Golden-path tests can call metered external providers. Never retry them automatically.
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 3000 --strictPort",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: localServerEnv,
  },
  projects: [
    { name: "mobile-safari", use: { ...devices["iPhone 14"] } },
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
  ],
});
