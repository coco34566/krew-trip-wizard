import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const NEUTRAL_PATHS = [
  ".github/",
  "docs/",
  "tests/",
  "supabase/",
  "playwright.config.ts",
  "vitest.config.ts",
  "scripts/vercel-ignore-build.mjs",
  "scripts/vercel-ignore-build.test.mjs",
];

export function isBuildRelevantPath(file) {
  if (NEUTRAL_PATHS.some((prefix) => file === prefix || file.startsWith(prefix))) return false;
  if (/\.(?:md|mdx)$/i.test(file)) return false;
  if (/^src\/.+\/__tests__\//.test(file)) return false;
  if (/^src\/.+\.(?:test|spec)\.[cm]?[jt]sx?$/.test(file)) return false;
  return true;
}

export function getPreviousDeploymentSha(env = process.env) {
  return env.VERCEL_GIT_PREVIOUS_SHA || env.VERCEL_GIT_PREVIOUS_COMMIT_SHA || "";
}

export function getDiffBase(env = process.env) {
  return getPreviousDeploymentSha(env) || "HEAD^";
}

export function shouldSkipBuild(changedFiles) {
  return changedFiles.length === 0 || changedFiles.every((file) => !isBuildRelevantPath(file));
}

function main() {
  const previous = getDiffBase();
  const current = process.env.VERCEL_GIT_COMMIT_SHA || "HEAD";

  // Fail open: missing commit metadata must never suppress an application build.
  if (!previous || !current) {
    console.log("Vercel ignore-build: commit range unavailable; continue with build.");
    process.exit(1);
  }

  const diff = spawnSync("git", ["diff", "--name-only", previous + "..." + current], {
    encoding: "utf8",
  });

  if (diff.status !== 0 || diff.error) {
    console.log("Vercel ignore-build: git diff unavailable; continue with build.");
    process.exit(1);
  }

  const changedFiles = diff.stdout.split(/\r?\n/).map((file) => file.trim()).filter(Boolean);
  const relevantFiles = changedFiles.filter(isBuildRelevantPath);

  if (shouldSkipBuild(changedFiles)) {
    console.log("Vercel ignore-build: no application/runtime files changed; skip this deployment.");
    console.log("Inspected " + changedFiles.length + " changed file(s).");
    process.exit(0);
  }

  console.log("Vercel ignore-build: application/runtime changes detected; build normally.");
  console.log(relevantFiles.join("\n"));
  process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
