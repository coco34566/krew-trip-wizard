import { assertIsolatedE2EEnvironment } from "./e2e-safety";
import { runE2ETeardownCleanup } from "./e2e-trip-cleanup";

export default async function globalTeardown() {
  assertIsolatedE2EEnvironment();
  await runE2ETeardownCleanup();
}
