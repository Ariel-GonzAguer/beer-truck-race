#!/usr/bin/env node
/**
 * Stamps the public version manifest for the update checker.
 *
 * Reads the `version` constant from src/constants/version.ts and writes
 * public/version.json. Runs before every build (see package.json "build") so
 * each deploy publishes its own /version.json: cached clients fetch it
 * network-first (see public/sw.js) and learn that a newer deploy exists.
 *
 * @example
 *   node scripts/write-version.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";

const constant = readFileSync("src/constants/version.ts", "utf8");
const match = /export const version = "([^"]+)"/.exec(constant);
if (!match) {
  console.error("write-version: no `version` constant found in src/constants/version.ts");
  process.exit(1);
}

const manifest = JSON.stringify({ version: match[1] });
writeFileSync("public/version.json", `${manifest}\n`);
console.log(`write-version: public/version.json -> ${manifest}`);
