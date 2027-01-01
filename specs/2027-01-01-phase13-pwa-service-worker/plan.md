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
