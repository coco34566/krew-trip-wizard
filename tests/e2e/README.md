# KREW E2E data convention

Playwright tests that create trips must use one of the reserved prefixes exported by `test-trip-constants.ts`:

- `E2E-KREW-`
- `E2E-FULL-`
- `VISUAL-AUDIT-`
- `JOIN-VISUAL-AUDIT-`

Use `testTripName(prefix)` (or the existing `disposableTripName` wrapper) instead of writing a prefix inline.

## Mandatory isolation

The main Playwright config is fail-closed. It refuses to load unless all of the following are true:

- `KREW_E2E_ISOLATED_BACKEND=true`;
- `KREW_E2E_API_MODE=safe`;
- Supabase URL is local HTTP on `127.0.0.1:54321` or `localhost:54321`;
- the application URL is local HTTP on port `3000`;
- the browser key is a local anon/publishable key, never a service-role or secret key.

Remote Supabase projects (including Production and staging), Vercel Preview URLs and live provider mode are rejected before Playwright global setup, browser login, cleanup or test execution. Do not weaken this gate by setting a repository variable.

## Manual isolated smoke workflow

Run the GitHub Actions workflow **KREW Isolated E2E Smoke** using `workflow_dispatch`.

It:
1. starts a fresh local Supabase stack and replays the repository migrations;
2. creates two confirmed QA identities in that ephemeral stack using its local service-role key;
3. exports only the local API URL and anon key to the application/test process;
4. starts the KREW Vite app locally through Playwright `webServer`;
5. runs the mobile Safari smoke journey and cleanup-prefix checks;
6. uploads Playwright reports, screenshots, videos and traces;
7. stops the ephemeral Supabase stack.

No remote Supabase project, Vercel Preview, external travel API, Gemini or Tavily is used by this workflow. The service-role key is used only by the bootstrap script to create users in the verified local endpoint; it is never exported to the browser or test process.

## Cleanup guarantees

The global setup and teardown re-check the isolation guard. The cleanup helper captures only requests to the configured local Supabase origin, and uses the authenticated QA user's access token and anon key. It never uses a service-role key for row cleanup. Every delete is additionally constrained by trip id, exact owner id and exact trip name.

The local stack is ephemeral, so the workflow does not need to purge stale data from a shared QA account. Cleanup failures are attached to the report; they must not be interpreted as a successful cleanup.

## Current limitations

- The current isolated workflow runs the short golden smoke path (sign-in, trip creation, invite page, reload and dashboard persistence), not the full product journey.
- The full journey spec still has provider-dependent steps and is not yet migrated to deterministic provider fixtures. Its legacy remote/live workflow is disabled.
- Multi-role provisioning is now available in the local bootstrap, but the complete participant/co-organizer/Star journey still needs deterministic orchestration and assertions.
- Visual audit specs and supplier-live tests are separate from this smoke workflow.

Do not describe the complete KREW experience as E2E-validated until those remaining suites have been implemented and manually executed.
