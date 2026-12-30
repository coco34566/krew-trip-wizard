import { assertIsolatedE2EEnvironment } from "./e2e-safety";

export default async function globalSetup() {
  // The Supabase stack is fresh for every manual workflow run. No startup cleanup
  // or QA login is needed before the browser journey begins.
  assertIsolatedE2EEnvironment(process.env, { requireServerRoleKey: false });
}
