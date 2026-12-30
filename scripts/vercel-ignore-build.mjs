import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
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
  "scripts/e2e/",
];

export function isBuildRelevantPath(file) {
  if (NEUTRAL_PATHS.some((prefix) => file === prefix || file.startsWith(prefix))) return false;
  if (/\.(?:md|mdx)$/i.test(file)) return false;
  if (/^src\/.+\/__tests__\//.test(file)) return false;
  if (/^src\/.+\.(?:test|spec)\.[cm]?[jt]sx?$/.test(file)) return false;
  return true;
}

export function getPreviousDeploymentSha(env = process.env) {
  return env.VERCEL_GIT_PREVIOUS_SHA || "";
}

export function getDiffBase(env = process.env) {
  return getPreviousDeploymentSha(env);
}

export function shouldSkipBuild(changedFiles, options = {}) {
  return changedFiles.length === 0 || changedFiles.every((file) => {
    if (file === "package.json" && options.packageJsonRuntimeChanged === false) return true;
    return !isBuildRelevantPath(file);
  });
}

function comparablePackageManifest(manifest) {
  const ignoredScriptNames = new Set(["test", "lint", "format"]);
  const scripts = Object.fromEntries(
    Object.entries(manifest.scripts ?? {}).filter(([name]) =>
      !ignoredScriptNames.has(name) && !name.startsWith("test:"),
    ),
  );
  return { ...manifest, scripts };
}

function packageJsonChangesRuntime(previousSha) {
  try {
    const previous = spawnSync("git", ["show", `${previousSha}:package.json`], { encoding: "utf8" });
    if (previous.status !== 0 || previous.error) return true;
    const before = comparablePackageManifest(JSON.parse(previous.stdout));
    const after = comparablePackageManifest(JSON.parse(readFileSync("package.json", "utf8")));
    return JSON.stringify(before) !== JSON.stringify(after);
  } catch {
    // Fail open: an unreadable or invalid manifest must never suppress a build.
    return true;
  }
}

function main() {
  const previous = getDiffBase();
  const current = process.env.VERCEL_GIT_COMMIT_SHA;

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
  const packageJsonRuntimeChanged = changedFiles.includes("package.json")
    ? packageJsonChangesRuntime(previous)
    : true;
  const relevantFiles = changedFiles.filter((file) =>
    file === "package.json" && !packageJsonRuntimeChanged ? false : isBuildRelevantPath(file),
  );

  if (shouldSkipBuild(changedFiles, { packageJsonRuntimeChanged })) {
    console.log("Vercel ignore-build: no application/runtime files changed; skip this deployment.");
    console.log("Inspected " + changedFiles.length + " changed file(s).");
    process.exit(0);
  }

  console.log("Vercel ignore-build: application/runtime changes detected; build normally.");
  console.log(relevantFiles.join("\n"));
  process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
