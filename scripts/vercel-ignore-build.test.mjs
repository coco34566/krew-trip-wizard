import test from "node:test";
import assert from "node:assert/strict";
import { isBuildRelevantPath, shouldSkipBuild } from "./vercel-ignore-build.mjs";

test("skips Vercel builds for test, documentation, migration and workflow-only changes", () => {
  const changedFiles = [
    ".github/workflows/pr-build.yml",
    "tests/e2e/golden-trip-flow.spec.ts",
    "docs/testing/coverage-matrix.md",
    "supabase/migrations/20261230100945_restrict_questionnaire_feedback_reads.sql",
    "src/lib/__tests__/questionnaire-feedback-rls.test.ts",
    "playwright.config.ts",
    "vitest.config.ts",
  ];
  assert.equal(shouldSkipBuild(changedFiles), true);
});

test("does not skip when application code or runtime dependencies change", () => {
  for (const file of [
    "src/routes/index.tsx",
    "src/lib/trips/recap.functions.ts",
    "package.json",
    "package-lock.json",
    "vite.config.ts",
    "src/integrations/supabase/client.ts",
  ]) {
    assert.equal(isBuildRelevantPath(file), true, file);
  }
  assert.equal(shouldSkipBuild(["tests/e2e/example.spec.ts", "src/routes/index.tsx"]), false);
});

test("an empty diff contains no application changes", () => {
  assert.equal(shouldSkipBuild([]), true);
});
