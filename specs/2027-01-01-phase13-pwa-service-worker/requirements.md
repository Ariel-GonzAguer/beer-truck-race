# Requirements

## Scope

Fase solicitada por Ariel tras el cierre de Phase 10: convertir la app en PWA instalable con service worker y sistema de versiones al estilo pasaporte-birra-web (`12.1.pasaporte/pasaporte-birra-web`). Incluye: service worker con estrategias de caché por tipo de recurso, fallback offline, manifiesto PWA, registro del SW solo en producción, y un version checker con banner de actualización. NO incluye: push notifications, sincronización offline de datos de juego (PocketBase realtime sigue siendo la vía), ni iconos PNG dedicados para iOS.

## Requirements

### REQ-001 — Service worker con estrategias de caché

El service worker sirve la app de forma resiliente sin romper el realtime ni la frescura de las páginas.

**Acceptance criteria**:

- [ ] `public/sw.js` registrado solo en producción (`ServiceWorkerRegister`, montado en `_root.tsx`); en dev no se registra para no romper HMR.
- [ ] Navegaciones: network-first con fallback a `offline.html` cuando no hay red.
- [ ] `/assets/` (chunks hasheados por Waku): cache-first (inmutables).
- [ ] Estáticos de la raíz (favicon, manifiesto, logo): stale-while-revalidate.
- [ ] `/version.json` NUNCA se cachea (siempre red sin store): es el disparador del aviso de actualización.
- [ ] Peticiones no-GET y dominios externos (PocketBase) pasan a la red sin caché.

### REQ-002 — PWA instalable

La app es instalable como aplicación (A2HS) con identidad propia.

**Acceptance criteria**:

- [ ] `public/manifest.webmanifest` con nombre, short_name, iconos (SVG any + maskable), theme/background de la paleta Brewpub, `display: standalone` y `orientation: landscape`.
- [ ] `_root.tsx` enlaza el manifiesto y declara `theme-color`.

### REQ-003 — Version checker con banner de actualización

Los clientes con bundle cacheado se enteran de un deploy nuevo y pueden actualizarse.

**Acceptance criteria**:

- [ ] Constante `version` en `src/constants/version.ts`; `scripts/write-version.mjs` la estampa en `public/version.json` antes de cada build (script `build` lo encadena).
- [ ] `useVersionChecker` consulta `/version.json` con `cache: no-store` al montar, cada 5 minutos y al volver a la pestaña visible; guarda la versión remota en `use-version-store` (efímero, nunca persistido).
- [ ] `isNewerVersion` compara numéricamente por segmento (sin trampas lexicográficas, tolera valores malformados).
- [ ] `UpdateBanner` fijo muestra "New version available" con botón Update (`window.location.reload()`) solo cuando la remota es estrictamente más nueva; sin localStorage que pueda desincronizar el aviso.

### REQ-005 — Scripts de release (semver) y de seguridad

Comandos npm para subir versión con semver y auditar seguridad, al estilo pasaporte-birra-web (misma interfaz: `version:patch|minor|major|set`).

**Acceptance criteria**:

- [ ] `pnpm version:patch|minor|major` (`scripts/bump-version.mjs`): actualiza la constante `version` de `src/constants/version.ts`, `package.json` y `public/version.json` (via `write-version.mjs`), sin tocar git; verificado con un bump patch de prueba revertido.
- [ ] `pnpm version:set X.Y.Z` fija una versión explícita (semver validado; arg inválido rechaza con error).
- [ ] `pnpm security:audit` (`scripts/security-audit.mjs`): auditoría estática del repo (deps vulnerables, archivos sensibles versionados, secrets hardcodeados, headers pendientes en netlify.toml como warning, cliente PB sin http/credenciales, function SSR sin CORS wildcard, SW excluye /version.json, .gitignore, consistencia de versiones); exit 1 solo con issues críticos.
- [ ] `pnpm security:headers` (`scripts/check-security-headers.mjs`): verifica los headers de seguridad HTTP del sitio desplegado (SITE_URL o default producción); exit 1 si falta alguno requerido.
- [ ] `pnpm security:full` agrega audit + audit estático + headers; `deploy:full` arranca con `pnpm audit && pnpm security:audit`.
- [ ] `.gitignore` cubre `private/` (credenciales SSR de netlify-functions).

### REQ-004 — Evidencia

- [ ] Tests unitarios del comparador de versiones (`version.test.ts`).
- [ ] La batería (`typecheck`, `lint`, `format:check`, `test`, `build`) pasa y el build emite `sw.js`, `offline.html`, `manifest.webmanifest` y `version.json` en la raíz pública.
- [ ] QA manual: registro del SW y banner en producción (post-deploy de Ariel).

## Assumptions

- La versión remota vive en `/version.json` estático del deploy (no en PocketBase): detecta deploys nuevos sin auth ni reglas nuevas de PB (respetando el hardening). Difiere de pasaporte (Firestore onSnapshot) por el backend.
- Iconos del manifiesto en SVG (`favicon.svg` sirve de icono any/maskable): los navegadores Chromium lo aceptan; iconos PNG dedicados para iOS quedan fuera de alcance.
- El SW solo se registra en producción; localhost/dev sigue igual.

## Clarifications

- **Decisión de implementación (inferida del alcance)**: fuente de la versión remota estática en vez de Firestore/PB: el patrón de pasaporte usa Firestore porque ahí vive el backend del proyecto; acá el backend es PocketBase y el hardening vigente desaconseja colecciones/reglas nuevas para algo que un archivo estático resuelve.
- **Sin push notifications**: fuera de alcance; si se quieren, es otra fase.

## Change log

- 2027-01-01: Spec creada por pedido explícito de Ariel ("debemos crear un service worker y manejar versiones como en pasaporte-birra-web"); implementación autorizada por esa instrucción.
