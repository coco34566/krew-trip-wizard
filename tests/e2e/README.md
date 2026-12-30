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
5. runs the mobile Safari organizer creation, second-account invitation/join smoke journey and cleanup-prefix checks;
6. uploads Playwright reports, screenshots, videos and traces;
7. stops the ephemeral Supabase stack.

No remote Supabase project, Vercel Preview, external travel API, Gemini or Tavily is used by this workflow. The service-role key is used only for user provisioning against the verified local endpoint and by the local app server for its existing server-only admin operations. Playwright config strips the key and QA credentials from test-worker environment, then passes the service-role key only to the local app server process. It is never exposed to browser JavaScript.

## Cleanup guarantees

Global setup and teardown re-check the isolation guard and do not authenticate or run broad cleanup queries. Each trip-creating scenario uses its own afterEach cleanup through the normal application UI. The workflow then destroys the entire local Supabase stack, including any residual test rows, even if a test failed. No shared QA account or persistent backend is involved.

## Current limitations

- The current isolated workflow runs the golden path (sign-in, trip creation, invite page, reload and dashboard persistence) plus a second-account invitation/join path through the participant questionnaire entry point, not the full product journey.
- The full journey spec still has provider-dependent steps and is not yet migrated to deterministic provider fixtures. Its legacy remote/live workflow is disabled.
- Multi-role provisioning is now available in the local bootstrap, but the complete participant/co-organizer/Star journey still needs deterministic orchestration and assertions.
- Visual audit specs and supplier-live tests are separate from this smoke workflow.

Do not describe the complete KREW experience as E2E-validated until those remaining suites have been implemented and manually executed.
