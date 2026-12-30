import { assertIsolatedE2EEnvironment } from "./e2e-safety";

export default async function globalTeardown() {
  // All test data belongs to the ephemeral stack, which is destroyed by the workflow.
  assertIsolatedE2EEnvironment(process.env, { requireServerRoleKey: false });
}
