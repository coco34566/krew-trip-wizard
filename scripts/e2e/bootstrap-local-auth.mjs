import { randomBytes } from "node:crypto";
import { appendFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

function parseSupabaseEnv(output) {
  const values = {};
  for (const line of output.split(/\r?\n/)) {
    const match = line.match(/^([A-Z_]+)=(?:"([^"]*)"|'([^']*)'|(.*))$/);
    if (match) values[match[1]] = match[2] ?? match[3] ?? match[4] ?? "";
  }
  return values;
}

const githubEnv = process.env.GITHUB_ENV;
if (!githubEnv) throw new Error("GITHUB_ENV is required; run this script from the isolated GitHub Actions workflow.");

const status = execFileSync("supabase", ["status", "-o", "env"], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
const values = parseSupabaseEnv(status);
const apiUrl = values.API_URL;
const anonKey = values.ANON_KEY;
const serviceRoleKey = values.SERVICE_ROLE_KEY;

if (!apiUrl || !anonKey || !serviceRoleKey) {
  throw new Error("Could not read local Supabase API_URL, ANON_KEY and SERVICE_ROLE_KEY.");
}
const parsedUrl = new URL(apiUrl);
if (parsedUrl.protocol !== "http:" || !["127.0.0.1", "localhost", "::1"].includes(parsedUrl.hostname) || parsedUrl.port !== "54321") {
  throw new Error(`Refusing to provision E2E users against non-local Supabase: ${parsedUrl.origin}`);
}

const runId = (process.env.GITHUB_RUN_ID || "local").replace(/[^a-zA-Z0-9-]/g, "-");
const password = randomBytes(32).toString("base64url");
const organizerEmail = `krew-e2e-organizer-${runId}@example.test`;
const participantEmail = `krew-e2e-participant-${runId}@example.test`;

async function createConfirmedUser(email) {
  const response = await fetch(new URL("/auth/v1/admin/users", apiUrl), {
    method: "POST",
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { full_name: "KREW E2E QA" } }),
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Local Supabase could not create E2E user ${email} (${response.status}): ${body.slice(0, 500)}`);
  }
}

await createConfirmedUser(organizerEmail);
await createConfirmedUser(participantEmail);

console.log(`::add-mask::${serviceRoleKey}`);
console.log(`::add-mask::${password}`);

const entries = {
  KREW_E2E_ISOLATED_BACKEND: "true",
  KREW_E2E_API_MODE: "safe",
  KREW_E2E_BASE_URL: "http://127.0.0.1:3000",
  NEXT_PUBLIC_krewproject_SUPABASE_URL: apiUrl,
  NEXT_PUBLIC_krewproject_SUPABASE_PUBLISHABLE_KEY: anonKey,
  KREW_E2E_LOCAL_SERVICE_ROLE_KEY: serviceRoleKey,
  KREW_E2E_EMAIL: organizerEmail,
  KREW_E2E_PASSWORD: password,
  KREW_E2E_PARTICIPANT_EMAIL: participantEmail,
};
appendFileSync(githubEnv, Object.entries(entries).map(([key, value]) => `${key}=${value}\n`).join(""));
console.log("Created two confirmed QA identities in the ephemeral local Supabase stack.");
console.log("Exported local-only E2E configuration. No remote project or provider API was contacted.");
