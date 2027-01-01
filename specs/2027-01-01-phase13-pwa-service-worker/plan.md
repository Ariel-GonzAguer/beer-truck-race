# Plan

<!-- Cada TASK referencia el/los REQ que implementa. Marcar las sub-tareas a medida que se completan: status.js deriva el progreso de estos checkboxes. -->

## TASK-001 (REQ-001) — Service worker y offline

- [x] 1.1. `public/sw.js`: cache `beer-truck-race-v1`, precache de `/`, `/offline.html`, `/manifest.webmanifest`, `/favicon.svg`; navegaciones network-first con fallback offline; `/assets/` cache-first; raíz stale-while-revalidate; bypass de `/version.json` (red sin store) y de no-GET/cross-origin.
- [x] 1.2. `public/offline.html` con estilo Brewpub (dark, español no: copy en inglés según convención de UI).
- [x] 1.3. `src/components/service-worker-register.tsx`: registro de `/sw.js` solo en `import.meta.env.PROD`, montado en `_root.tsx`.

## TASK-002 (REQ-002) — Manifiesto PWA

- [x] 2.1. `public/manifest.webmanifest` (name/short_name/description/lang/start_url/scope/display/orientation/background/theme/icons SVG any+maskable).
- [x] 2.2. `_root.tsx`: `<link rel="manifest">` + `<meta name="theme-color" content="#1a1410">`.

## TASK-003 (REQ-003) — Version checker y banner

- [x] 3.1. `src/constants/version.ts` (1.0.0) + `scripts/write-version.mjs` encadenado a `pnpm build` (estampa `public/version.json`).
- [x] 3.2. `src/lib/version.ts` (`isNewerVersion` numérico y tolerante) + `src/lib/version.test.ts`.
- [x] 3.3. `src/stores/use-version-store.ts` (efímero) y `src/hooks/useVersionChecker.ts` (poll al montar, cada 5 min y al volver visible; fetch con `cache: no-store`).
- [x] 3.4. `src/components/update-banner.tsx` (banner fijo con Update → reload, `data-testid="update-banner"`) montado en `_root.tsx`.

## TASK-004 (REQ-004) — Batería y build

- [x] 4.1. `pnpm build` emite `sw.js`, `offline.html`, `manifest.webmanifest`, `version.json` en la raíz pública del build y las páginas referencian `/assets/` hasheados.
- [x] 4.2. Batería verde (typecheck, lint, format:check, test, build).

## TASK-005 (REQ-005) — Scripts de release semver

- [x] 5.1. `scripts/bump-version.mjs` (patch|minor|major|<X.Y.Z>): actualiza `src/constants/version.ts`, `package.json` y `public/version.json` (via `write-version.mjs`); git intacto.
- [x] 5.2. Scripts npm `version:patch|minor|major|set` (misma interfaz que pasaporte-birra-web); verificado con bump patch de prueba (1.0.0 → 1.0.1 en los tres lugares), `version:set 1.0.0` de vuelta y rechazo de arg inválido.

## TASK-006 (REQ-005) — Scripts de seguridad

- [x] 6.1. `scripts/security-audit.mjs` (8 bloques: deps, archivos sensibles, secrets, headers netlify.toml/_headers como warning, cliente PB, function SSR + SW, .gitignore, consistencia de versiones) + `pnpm security:audit`.
- [x] 6.2. `scripts/check-security-headers.mjs` contra el sitio desplegado (SITE_URL o default prod) + `pnpm security:headers`; `pnpm security:full` agrega audit + audit estático + headers.
- [x] 6.3. `.gitignore` con `private/`; `deploy:full` arranca con `pnpm audit && pnpm security:audit`.

## TASK-007 (REQ-001) — Headers de seguridad (change log v2)

- [x] 7.1. `public/_headers` (patrón adnroseus): X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, COOP, CORP, HSTS y CSP (connect-src pb-beer-race, script-src 'unsafe-inline' por el flight data inline de Waku, img blob: para texturas Phaser, worker-src para el SW); CORP/nosniff extra en /sprites/* y /assets/*. El audit lee netlify.toml + public/_headers.
