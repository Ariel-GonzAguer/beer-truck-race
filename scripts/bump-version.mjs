#!/usr/bin/env node
/**
 * Bumps the app version with semver: patch | minor | major.
 *
 * Updates the three places where the version lives, in this order:
 *   1. `src/constants/version.ts` (the constant the update banner compares).
 *   2. `package.json` (`version` field).
 *   3. `public/version.json` (the published manifest, via write-version.mjs).
 *
 * Git is intentionally untouched: the resulting bump is a normal working-tree
 * change to commit with the release (conventional commit, e.g.
 * `chore(release): v1.0.1`).
 *
 * @example
 *   node scripts/bump-version.mjs patch   // 1.0.0 -> 1.0.1
 *   node scripts/bump-version.mjs minor   // 1.0.1 -> 1.1.0
 *   node scripts/bump-version.mjs major   // 1.1.0 -> 2.0.0
 */
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const kind = process.argv[2] ?? "patch";
if (!["patch", "minor", "major"].includes(kind)) {
  console.error(`bump-version: unknown kind "${kind}". Use patch, minor or major.`);
  process.exit(1);
}

const constantPath = "src/constants/version.ts";
const constant = readFileSync(constantPath, "utf8");
const match = /export const version = "([^"]+)"/.exec(constant);
if (!match) {
  console.error("bump-version: no `version` constant found in src/constants/version.ts");
  process.exit(1);
}
const current = match[1];
const [major, minor, patch] = current.split(".").map((n) => Number.parseInt(n, 10) || 0);

const next =
  kind === "major"
    ? `${major + 1}.0.0`
    : kind === "minor"
      ? `${major}.${minor + 1}.0`
      : `${major}.${minor}.${patch + 1}`;

// 1) The constant the update banner compares against.
writeFileSync(
  constantPath,
  constant.replace(/export const version = "[^"]+"/, `export const version = "${next}"`),
);

// 2) package.json.
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
pkg.version = next;
writeFileSync("package.json", `${JSON.stringify(pkg, null, 2)}\n`);

// 3) The published manifest for the next build.
const stamp = spawnSync("node", ["scripts/write-version.mjs"], { stdio: "inherit" });
if (stamp.status !== 0) process.exit(stamp.status ?? 1);

console.log(`bump-version: ${current} -> ${next} (${kind})`);
