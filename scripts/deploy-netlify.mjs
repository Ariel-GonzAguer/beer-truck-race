#!/usr/bin/env node
/**
 * Deploy productivo de beer-truck-race a Netlify.
 *
 * Requiere en .env (o .env.local):
 *   NETLIFY_SITE_ID=<site id de Netlify>
 *   VITE_POCKETBASE_URL=<url de la instancia PocketBase>
 *
 * Corre: pnpm audit (informativo), test, lint, format:check, typecheck,
 * NETLIFY=1 pnpm build y netlify deploy --prod --site <id>.
 *
 * @example
 *   node scripts/deploy-netlify.mjs
 *   // o: pnpm deploy:netlify
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

function loadEnv(file) {
  if (!existsSync(file)) return;
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const match = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line.trim());
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2];
    }
  }
}

loadEnv(".env");
loadEnv(".env.local");

if (!process.env.NETLIFY_SITE_ID) {
  console.error("Error: NETLIFY_SITE_ID no esta definido (revisar .env).");
  process.exit(1);
}
if (!process.env.VITE_POCKETBASE_URL) {
  console.error("Error: VITE_POCKETBASE_URL no esta definido (revisar .env).");
  process.exit(1);
}

/**
 * Runs a command, inheriting stdio; exits the process on failure.
 *
 * @param {string} cmd
 * @param {string[]} args
 * @param {NodeJS.ProcessEnv} [env]
 * @param {boolean} [allowFailure]
 */
function run(cmd, args, env, allowFailure = false) {
  console.log(`\n== ${cmd} ${args.join(" ")} ==`);
  const r = spawnSync(cmd, args, {
    stdio: "inherit",
    shell: true,
    env: env ? { ...process.env, ...env } : process.env,
  });
  if (r.status !== 0 && !allowFailure) {
    console.error(`Error: ${cmd} fallo con exit ${r.status}.`);
    process.exit(r.status ?? 1);
  }
}

run("pnpm", ["audit"], undefined, true);
run("pnpm", ["test"]);
run("pnpm", ["lint"]);
run("pnpm", ["format:check"]);
run("pnpm", ["typecheck"]);
run("pnpm", ["build"], { NETLIFY: "1" });
run("netlify", ["deploy", "--prod", "--site", process.env.NETLIFY_SITE_ID]);
