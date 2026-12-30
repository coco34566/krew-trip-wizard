import { describe, expect, it } from "vitest";
import { assertIsolatedE2EEnvironment } from "../../../tests/e2e/e2e-safety";

const localAnonPayload = Buffer.from(JSON.stringify({ role: "anon" })).toString("base64url");
const localServiceRolePayload = Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url");

const safeEnvironment = {
  KREW_E2E_LOCAL_SERVICE_ROLE_KEY: `header.${localServiceRolePayload}.signature`,
  KREW_E2E_ISOLATED_BACKEND: "true",
  KREW_E2E_API_MODE: "safe",
  KREW_E2E_BASE_URL: "http://127.0.0.1:3000",
  NEXT_PUBLIC_krewproject_SUPABASE_URL: "http://127.0.0.1:54321",
  NEXT_PUBLIC_krewproject_SUPABASE_PUBLISHABLE_KEY: `header.${localAnonPayload}.signature`,
};

describe("KREW E2E safety gate", () => {
  it("accepts only the explicitly configured local isolated stack", () => {
    expect(assertIsolatedE2EEnvironment(safeEnvironment)).toEqual({
      supabaseUrl: "http://127.0.0.1:54321",
      appUrl: "http://127.0.0.1:3000",
    });
  });

  it("fails closed when isolation is not explicitly enabled", () => {
    expect(() =>
      assertIsolatedE2EEnvironment({ ...safeEnvironment, KREW_E2E_ISOLATED_BACKEND: "false" }),
    ).toThrow(/ISOLATED_BACKEND=true/);
  });

  it("rejects the production Supabase project", () => {
    expect(() =>
      assertIsolatedE2EEnvironment({
        ...safeEnvironment,
        NEXT_PUBLIC_krewproject_SUPABASE_URL: "https://mhhjljmtkxkbicegjdkw.supabase.co",
      }),
    ).toThrow(/local HTTP endpoint/);
  });

  it("rejects any other remote Supabase project even if its ref is not production", () => {
    expect(() =>
      assertIsolatedE2EEnvironment({
        ...safeEnvironment,
        NEXT_PUBLIC_krewproject_SUPABASE_URL: "https://krew-staging.supabase.co",
      }),
    ).toThrow(/local HTTP endpoint/);
  });

  it("rejects remote Preview and Production application URLs", () => {
    expect(() =>
      assertIsolatedE2EEnvironment({
        ...safeEnvironment,
        KREW_E2E_BASE_URL: "https://krew-preview.vercel.app",
      }),
    ).toThrow(/application must run locally/);
  });

  it("rejects live and unspecified provider modes in the isolated suite", () => {
    expect(() =>
      assertIsolatedE2EEnvironment({ ...safeEnvironment, KREW_E2E_API_MODE: "real" }),
    ).toThrow(/API_MODE=safe is required/);
    const { KREW_E2E_API_MODE: _omittedMode, ...withoutMode } = safeEnvironment;
    expect(() => assertIsolatedE2EEnvironment(withoutMode)).toThrow(/API_MODE=safe is required/);
  });

  it("rejects service-role and secret keys in the browser", () => {
    expect(() =>
      assertIsolatedE2EEnvironment({
        ...safeEnvironment,
        NEXT_PUBLIC_krewproject_SUPABASE_PUBLISHABLE_KEY: "sb_secret_do_not_use",
      }),
    ).toThrow(/service-role\/secret keys are forbidden/);
  });

  it("rejects a privileged JWT used as the browser publishable key", () => {
    expect(() =>
      assertIsolatedE2EEnvironment({
        ...safeEnvironment,
        NEXT_PUBLIC_krewproject_SUPABASE_PUBLISHABLE_KEY: `header.${localServiceRolePayload}.signature`,
      }),
    ).toThrow(/browser Supabase JWT must have role=anon/);
  });

  it("requires a local service-role key for server-only operations", () => {
    const { KREW_E2E_LOCAL_SERVICE_ROLE_KEY: _omittedKey, ...withoutServiceRole } = safeEnvironment;
    expect(() => assertIsolatedE2EEnvironment(withoutServiceRole)).toThrow(/local Supabase service-role JWT is required/);
  });

  it("rejects a service-role JWT even when it has no readable key prefix", () => {
    const payload = Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url");
    expect(() =>
      assertIsolatedE2EEnvironment({
        ...safeEnvironment,
        NEXT_PUBLIC_krewproject_SUPABASE_PUBLISHABLE_KEY: `header.${payload}.signature`,
      }),
    ).toThrow(/service-role\/secret keys are forbidden/);
  });

  it("rejects a missing Supabase URL", () => {
    expect(() =>
      assertIsolatedE2EEnvironment({
        ...safeEnvironment,
        NEXT_PUBLIC_krewproject_SUPABASE_URL: "",
      }),
    ).toThrow(/is required/);
  });
});
