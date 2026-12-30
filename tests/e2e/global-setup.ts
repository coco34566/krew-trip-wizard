import { assertIsolatedE2EEnvironment } from "./e2e-safety";
import { runE2EStartupCleanup } from "./e2e-trip-cleanup";

export default async function globalSetup() {
  assertIsolatedE2EEnvironment();
  await runE2EStartupCleanup();
}
