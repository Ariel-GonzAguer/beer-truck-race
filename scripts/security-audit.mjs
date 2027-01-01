#!/usr/bin/env node
/**
 * Security audit de Beer Truck Race (adaptado de pasaporte-birra-web).
 *
 * Verificaciones estáticas sobre el repo: dependencias vulnerables, archivos
 * sensibles versionados, secrets hardcodeados, headers de seguridad en
 * netlify.toml, configuración del cliente PocketBase, reglas del service
 * worker, .gitignore y consistencia de versiones. Los checks que dependen del
 * sitio desplegado viven en check-security-headers.mjs.
 *
 * Exit 0 sin issues críticos; exit 1 si hay issues (los warnings no bloquean).
 *
 * @example
 *   node scripts/security-audit.mjs
 *   // o: pnpm security:audit
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const RED = "\x1b[31m";
const GREEN = "\x1b[32m";
const YELLOW = "\x1b[33m";
const BLUE = "\x1b[34m";
const NC = "\x1b[0m";

let issues = 0;

const issue = (msg) => {
  console.log(`${RED}ISSUE:${NC} ${msg}`);
  issues += 1;
};
const warn = (msg) => console.log(`${YELLOW}WARNING:${NC} ${msg}`);
const pass = (msg) => console.log(`${GREEN}PASS:${NC} ${msg}`);
const info = (msg) => console.log(`${BLUE}INFO:${NC} ${msg}`);
const title = (n, msg) => console.log(`\n${n} ${msg}\n${"─".repeat(44)}`);

console.log("Beer Truck Race - Security Audit");
console.log("=".repeat(44));

// 1) Dependencias vulnerables -------------------------------------------------
title("1/8", "Dependencias vulnerables");
if (existsSync("node_modules")) {
  const audit = spawnSync("pnpm", ["audit", "--json"], {
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  const output = audit.stdout ?? "";
  const counts = [...output.matchAll(/"(info|low|moderate|high|critical)":\s*(\d+)/g)];
  const total = counts.reduce((sum, m) => sum + Number(m[2]), 0);
  if (total === 0) pass("Sin vulnerabilidades en dependencias");
  else issue(`${total} vulnerabilidades en dependencias. Corré 'pnpm audit' para el detalle.`);
} else {
  warn("node_modules no existe, saltando pnpm audit (corré pnpm install)");
}

// 2) Archivos sensibles versionados ------------------------------------------
title("2/8", "Archivos sensibles versionados");
const tracked = spawnSync("git", ["ls-files"], {
  encoding: "utf8",
  shell: process.platform === "win32",
});
const sensitivePattern =
  /(^|\/)(\.env(\.local|\.production|\.development)?|serviceAccountKey.*\.json|[^/]+\.(pem|key))$/i;
const sensitiveFiles = (tracked.stdout ?? "")
  .split(/\r?\n/)
  .filter((f) => f && sensitivePattern.test(f) && !f.endsWith(".env.example"));
if (sensitiveFiles.length === 0) pass("Sin archivos sensibles versionados");
else for (const f of sensitiveFiles) issue(`Archivo sensible versionado: ${f}`);

// 3) Secrets hardcodeados -----------------------------------------------------
title("3/8", "Secrets en el código");
const secretPatterns = [
  /password\s*=\s*["'][^"']{8,}/i,
  /api[_-]?key\s*=\s*["'][^"']{20,}/i,
  /secret\s*=\s*["'][^"']{20,}/i,
  /token\s*=\s*["'][^"']{20,}/i,
  /private[_-]?key\s*=\s*["'][^"']{20,}/i,
];
const codeFiles = spawnSync("git", ["ls-files", "src", "netlify-functions", "scripts"], {
  encoding: "utf8",
  shell: process.platform === "win32",
});
const candidates = (codeFiles.stdout ?? "")
  .split(/\r?\n/)
  .filter((f) => f && !/\.(test|spec)\.[jt]sx?$/.test(f) && !f.endsWith(".md"));
let secretHits = 0;
for (const file of candidates) {
  let content;
  try {
    content = readFileSync(file, "utf8");
  } catch {
    continue;
  }
  for (const pattern of secretPatterns) {
    for (const line of content.split(/\r?\n/)) {
      if (!pattern.test(line)) continue;
      if (/process\.env|import\.meta\.env|\/\//.test(line)) continue;
      console.log(`  ${YELLOW}posible secret${NC} en ${file}: ${line.trim().slice(0, 90)}`);
      secretHits += 1;
    }
  }
}
if (secretHits === 0) pass("Sin secrets hardcodeados");
else warn(`${secretHits} posibles secrets (revisá falsos positivos manualmente)`);

// 4) Headers de seguridad (netlify.toml [[headers]] o public/_headers) -------
title("4/8", "Headers de seguridad (netlify.toml / public/_headers)");
const REQUIRED_HEADERS = [
  "X-Frame-Options",
  "X-Content-Type-Options",
  "Referrer-Policy",
  "Permissions-Policy",
  "Strict-Transport-Security",
  "Cross-Origin-Opener-Policy",
  "Content-Security-Policy",
];
const headerSources = ["netlify.toml", "public/_headers"].filter(existsSync);
if (headerSources.length === 0) {
  issue("Ni netlify.toml ni public/_headers encontrados");
} else {
  const headerText = headerSources.map((f) => readFileSync(f, "utf8")).join("\n");
  info(`Fuente de headers: ${headerSources.join(" + ")}`);
  for (const header of REQUIRED_HEADERS) {
    if (headerText.includes(header)) pass(`${header} configurado`);
    else warn(`${header} NO está (pendiente de hardening; agregar [[headers]] o _headers)`);
  }
}

// 5) Cliente PocketBase --------------------------------------------------------
title("5/8", "Cliente PocketBase (src/lib/pb.ts)");
const pbSource = existsSync("src/lib/pb.ts") ? readFileSync("src/lib/pb.ts", "utf8") : "";
if (!pbSource) issue("src/lib/pb.ts no encontrado");
else {
  if (/new PocketBase\(\s*["']http:\/\//.test(pbSource) && !/localhost|127\.0\.0\.1/.test(pbSource))
    issue("El cliente PocketBase apunta a http:// inseguro");
  else pass("Cliente PocketBase sin URL http insegura hardcodeada");
  if (
    /adminCredential|adminToken|superuser.*["'][^"']{10,}["']/.test(pbSource) &&
    !/process\.env|import\.meta\.env/.test(pbSource)
  )
    warn("Posible credencial de admin en pb.ts (revisar manualmente)");
  else pass("Sin credenciales de superuser en el cliente");
  if (pbSource.includes("autoCancellation(false)"))
    info("autoCancellation off (publishes a 12 Hz, intencional)");
}

// 6) Netlify function y service worker ---------------------------------------
title("6/8", "Function de SSR y service worker");
if (existsSync("netlify-functions/serve.js")) {
  const serve = readFileSync("netlify-functions/serve.js", "utf8");
  if (/Access-Control-Allow-Origin.*\*/.test(serve))
    issue("CORS wildcard en netlify-functions/serve.js");
  else pass("Sin CORS wildcard en la function de SSR");
  if (/["'][A-Za-z0-9+/=]{40,}["']/.test(serve))
    warn("Posible secret embebido en serve.js (revisar)");
} else info("netlify-functions/serve.js no encontrado (deploy sin SSR por function?)");

if (existsSync("public/sw.js")) {
  const sw = readFileSync("public/sw.js", "utf8");
  if (sw.includes("/version.json"))
    pass("El SW excluye /version.json de la caché (detección de versiones)");
  else issue("El SW no excluye /version.json: el aviso de actualización se rompería");
  if (/CACHE_NAME\s*=\s*["'][^"']+["']/.test(sw)) pass("CACHE_NAME versionado");
} else info("public/sw.js no encontrado (PWA no implementada todavía)");

// 7) .gitignore ----------------------------------------------------------------
title("7/8", ".gitignore");
if (existsSync(".gitignore")) {
  const gitignore = readFileSync(".gitignore", "utf8");
  for (const pattern of [".env", "private"]) {
    if (gitignore.includes(pattern)) pass(`Patrón '${pattern}' presente`);
    else warn(`Patrón '${pattern}' no está en .gitignore`);
  }
} else issue(".gitignore no encontrado");

// 8) Consistencia de versiones --------------------------------------------------
title("8/8", "Consistencia de versiones");
const readVersion = (file, regex) => {
  try {
    return regex.exec(readFileSync(file, "utf8"))?.[1] ?? null;
  } catch {
    return null;
  }
};
const constantVersion = readVersion("src/constants/version.ts", /export const version = "([^"]+)"/);
const pkgVersion = readVersion("package.json", /"version":\s*"([^"]+)"/);
let fileVersion = null;
if (existsSync("public/version.json")) {
  try {
    fileVersion = JSON.parse(readFileSync("public/version.json", "utf8")).version ?? null;
  } catch {
    fileVersion = null;
  }
}
const versions = {
  "constants/version.ts": constantVersion,
  "package.json": pkgVersion,
  "public/version.json": fileVersion,
};
const unique = new Set(Object.values(versions).filter(Boolean));
if (unique.size <= 1) pass(`Versiones consistentes: ${[...unique][0] ?? "sin definir"}`);
else
  issue(
    `Versiones desincronizadas: ${JSON.stringify(versions)}. Corré 'pnpm release:patch' (o minor/major) para alinearlas.`,
  );

// Resumen ------------------------------------------------------------------------
console.log(`\n${"=".repeat(44)}\nResumen\n${"=".repeat(44)}\n`);
if (issues === 0) {
  console.log(`${GREEN}Auditoría completada sin issues críticos.${NC}`);
  console.log(
    `${BLUE}Recordá 'pnpm security:headers' contra el sitio desplegado para verificar headers HTTP.${NC}`,
  );
} else {
  console.log(`${RED}Se encontraron ${issues} issues críticos.${NC}`);
  console.log(`${YELLOW}Corregí los issues de arriba y volvé a correr 'pnpm security:audit'.${NC}`);
  process.exit(1);
}
