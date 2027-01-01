#!/usr/bin/env node
/**
 * Verifica los headers de seguridad HTTP del sitio desplegado.
 *
 * Se corre contra producción (no contra dev): los headers se configuran en
 * netlify.toml ([[headers]]) y Netlify los sirve con cada respuesta. Exit 1
 * si falta alguno de los requeridos, así puede usarse como gate post-deploy.
 *
 * Requiere: SITE_URL (default: https://beercarrace.gatorojolab.com).
 *
 * @example
 *   node scripts/check-security-headers.mjs
 *   // o: pnpm security:headers
 *   SITE_URL=https://deploy-preview-1--site.netlify.app pnpm security:headers
 */
const url = process.env.SITE_URL ?? "https://beercarrace.gatorojolab.com";

const REQUIRED = [
  "x-frame-options",
  "x-content-type-options",
  "referrer-policy",
  "permissions-policy",
  "strict-transport-security",
  "cross-origin-opener-policy",
];

const OPTIONAL = ["content-security-policy", "cross-origin-resource-policy"];

console.log(`Checking security headers on ${url}\n`);

try {
  const response = await fetch(url, { method: "GET", redirect: "manual" });
  const headers = response.headers;

  let missing = 0;

  for (const header of REQUIRED) {
    const value = headers.get(header);
    if (value) {
      console.log(`PASS ${header}: ${value.slice(0, 90)}`);
    } else {
      console.log(`MISSING ${header} (agregar [[headers]] en netlify.toml)`);
      missing += 1;
    }
  }

  for (const header of OPTIONAL) {
    const value = headers.get(header);
    console.log(
      value ? `INFO  ${header}: ${value.slice(0, 90)}` : `INFO  ${header}: no presente (opcional)`,
    );
  }

  console.log(
    missing === 0
      ? `\nTodos los headers requeridos están presentes.`
      : `\nFaltan ${missing} headers requeridos. Agregá [[headers]] en netlify.toml y redeploy.`,
  );
  process.exit(missing === 0 ? 0 : 1);
} catch (error) {
  console.error(`No se pudo acceder a ${url}: ${error?.message ?? error}`);
  console.error("Verificá la conexión o definí SITE_URL.");
  process.exit(1);
}
