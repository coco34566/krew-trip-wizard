const LOCAL_SUPABASE_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);
const LOCAL_APP_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

export type E2ESafetyEnvironment = {
  KREW_E2E_ISOLATED_BACKEND?: string;
  KREW_E2E_API_MODE?: string;
  KREW_E2E_BASE_URL?: string;
  NEXT_PUBLIC_krewproject_SUPABASE_URL?: string;
  NEXT_PUBLIC_krewproject_SUPABASE_PUBLISHABLE_KEY?: string;
  KREW_E2E_LOCAL_SERVICE_ROLE_KEY?: string;
};

function parseUrl(value: string | undefined, label: string) {
  if (!value) throw new Error(`KREW E2E SAFETY: ${label} is required; refusing to run.`);
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`KREW E2E SAFETY: ${label} is not a valid URL; refusing to run.`);
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error(`KREW E2E SAFETY: ${label} contains unsupported URL components; refusing to run.`);
  }
  return parsed;
}

/**
 * Fail closed before any browser login, API request, cleanup or data mutation.
 * Automated E2E currently supports only a local Supabase stack and local app.
 * A remote project requires a separately reviewed implementation and is not
 * accepted through an environment variable or repository flag.
 */
export function assertIsolatedE2EEnvironment(
  env: E2ESafetyEnvironment = process.env,
  options: { requireServerRoleKey?: boolean } = {},
) {
  if (env.KREW_E2E_ISOLATED_BACKEND !== "true") {
    throw new Error("KREW E2E SAFETY: set KREW_E2E_ISOLATED_BACKEND=true only for the local ephemeral Supabase workflow.");
  }

  if (env.KREW_E2E_API_MODE !== "safe") {
    throw new Error("KREW E2E SAFETY: KREW_E2E_API_MODE=safe is required; live/unspecified provider modes are forbidden.");
  }

  const supabaseUrl = parseUrl(
    env.NEXT_PUBLIC_krewproject_SUPABASE_URL,
    "NEXT_PUBLIC_krewproject_SUPABASE_URL",
  );
  if (supabaseUrl.protocol !== "http:" || !LOCAL_SUPABASE_HOSTS.has(supabaseUrl.hostname)) {
    throw new Error("KREW E2E SAFETY: Supabase must be a local HTTP endpoint (localhost/127.0.0.1); remote projects are forbidden.");
  }
  if (supabaseUrl.port !== "54321") {
    throw new Error("KREW E2E SAFETY: local Supabase must use the isolated default API port 54321.");
  }
  const publishableKey = env.NEXT_PUBLIC_krewproject_SUPABASE_PUBLISHABLE_KEY?.trim();
  const localServiceRoleKey = env.KREW_E2E_LOCAL_SERVICE_ROLE_KEY?.trim();
  const jwtRole = (key: string | undefined) => {
    if (!key) return null;
    const parts = key.split(".");
    if (parts.length !== 3) return null;
    try {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
      return typeof payload.role === "string" ? payload.role : null;
    } catch {
      return null;
    }
  };

  if (!publishableKey || /service[_-]?role|sb_secret_/i.test(publishableKey)) {
    throw new Error("KREW E2E SAFETY: a local anon/publishable key is required; service-role/secret keys are forbidden in the browser.");
  }
  const browserKeyRole = jwtRole(publishableKey);
  if (publishableKey.split(".").length === 3 && browserKeyRole !== "anon") {
    throw new Error("KREW E2E SAFETY: the browser Supabase JWT must have role=anon.");
  }
  if (options.requireServerRoleKey !== false && (!localServiceRoleKey || jwtRole(localServiceRoleKey) !== "service_role")) {
    throw new Error("KREW E2E SAFETY: a verified local Supabase service-role JWT is required for server-only admin operations.");
  }

  const appUrl = parseUrl(env.KREW_E2E_BASE_URL ?? "http://127.0.0.1:3000", "KREW_E2E_BASE_URL");
  if (appUrl.protocol !== "http:" || !LOCAL_APP_HOSTS.has(appUrl.hostname) || appUrl.port !== "3000") {
    throw new Error("KREW E2E SAFETY: the application must run locally on port 3000; remote previews/production are forbidden.");
  }

  return { supabaseUrl: supabaseUrl.origin, appUrl: appUrl.origin };
}
