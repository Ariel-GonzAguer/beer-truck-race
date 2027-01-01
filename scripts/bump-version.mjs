#!/usr/bin/env node
/**
 * Bumps or sets the app version (semver), same interface as pasaporte-birra-web.
 *
 * Usage:
 *   node scripts/bump-version.mjs patch | minor | major   // relative bump
 *   node scripts/bump-version.mjs 1.2.3                   // set explicitly
 *
 * Updates the three places where the version lives, in this order:
 *   1. `src/constants/version.ts` (the constant the update banner compares).
 *   2. `package.json` (`version` field).
 *   3. `public/version.json` (the published manifest, via write-version.mjs).
 *
 * Git is intentionally untouched: the resulting bump is a normal working-tree
 * change to commit with the release (conventional commit, e.g.
 * `chore(release): v1.2.3`).
 *
 * @example
 *   pnpm version:patch          // 1.0.0 -> 1.0.1
 *   pnpm version:minor          // 1.0.1 -> 1.1.0
 *   pnpm version:major          // 1.1.0 -> 2.0.0
 *   pnpm version:set 1.2.3      // -> 1.2.3
 */
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const SEMVER = /^\d+\.\d+\.\d+$/;
const arg = process.argv[2];

let next;
if (SEMVER.test(arg ?? "")) {
  next = arg;
} else if (["patch", "minor", "major"].includes(arg ?? "")) {
  const constantPath = "src/constants/version.ts";
  const constant = readFileSync(constantPath, "utf8");
  const match = /export const version = "([^"]+)"/.exec(constant);
  if (!match) {
    console.error("bump-version: no `version` constant found in src/constants/version.ts");
    process.exit(1);
  }
  const [major, minor, patch] = match[1].split(".").map((n) => Number.parseInt(n, 10) || 0);
  next =
    arg === "major"
      ? `${major + 1}.0.0`
      : arg === "minor"
        ? `${major}.${minor + 1}.0`
        : `${major}.${minor}.${patch + 1}`;
} else {
  console.error(
    `bump-version: expected patch | minor | major | <X.Y.Z>, got "${arg ?? ""}". Example: pnpm version:patch`,
  );
  process.exit(1);
}

// 1) The constant the update banner compares against.
const constantPath = "src/constants/version.ts";
const constant = readFileSync(constantPath, "utf8");
writeFileSync(
  constantPath,
  constant.replace(/export const version = "[^"]+"/, `export const version = "${next}"`),
);

// 2) package.json.
const pkgPath = "package.json";
const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
const current = pkg.version ?? "(unset)";
pkg.version = next;
writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);

// 3) The published manifest for the next build.
const stamp = spawnSync("node", ["scripts/write-version.mjs"], { stdio: "inherit" });
if (stamp.status !== 0) process.exit(stamp.status ?? 1);

console.log(`bump-version: ${current} -> ${next}`);
