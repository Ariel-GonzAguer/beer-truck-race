# Validation

<!-- Cada VAL referencia el/los REQ que valida. El validator marca checkboxes solo con evidencia real. Resultado final por VAL: PASS / FAIL / PARTIAL / NOT EXECUTED. -->

## Automated checks

### VAL-001 (ALL) — Batería

- [x] `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test` y `pnpm build` pasan (build incluye el stamp de `/version.json`)

### VAL-002 (REQ-001, REQ-002) — Build emite los artefactos PWA

- [x] `dist/public/` contiene `sw.js`, `offline.html`, `manifest.webmanifest`, `version.json` ({"version":"1.0.0"}) y `favicon.svg`; el HTML referencia `/assets/` hasheados y el manifiesto

### VAL-003 (REQ-003) — Version checker

- [x] `version.test.ts` cubre: más nueva, igual/vieja, comparación numérica (1.0.10 > 1.0.2), segmentos faltantes como cero, valores malformados sin romper

## Manual checks

### VAL-004 (REQ-001, REQ-002) — SW y PWA en producción

- [ ] Tras el deploy de Ariel: en https://beercarrace.gatorojolab.com el SW está registrado (DevTools > Application), offline.html sirve sin red, la app es instalable (A2HS) y los publishes de PocketBase no se cachean

### VAL-005 (REQ-003) — Banner en producción

- [ ] Tras un deploy posterior con la versión bumped: un cliente con el bundle cacheado ve el banner "New version available" y al pulsar Update recarga al bundle nuevo

### VAL-006 (REQ-005) — Scripts de release semver

- [x] `pnpm version:patch` verificado: 1.0.0 → 1.0.1 en `src/constants/version.ts`, `package.json` y `public/version.json`; `pnpm version:set 1.0.0` de vuelta; arg inválido rechazado

### VAL-007 (REQ-005) — Auditoría de seguridad estática

- [x] `pnpm security:audit` exit 0: 0 issues críticos; headers de seguridad configurados via `public/_headers` (change log v2, patrón adnroseus)
- [ ] `pnpm security:headers` contra producción: se cierra post-deploy (verifica que Netlify sirva los headers también en las respuestas de la function SSR)

## Results

| VAL     | Resultado      | Evidencia                                                                                                                                   |
| ------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| VAL-001 | PASS           | Batería ejecutada en el working tree: typecheck/lint/format/test/build exit 0                                                               |
| VAL-002 | PASS           | Inspección de `dist/public/` post-build (archivos presentes + HTML con /assets/ y manifest)                                                 |
| VAL-003 | PASS           | `pnpm test` verde con `src/lib/version.test.ts` (5 casos)                                                                                   |
| VAL-004 | NOT EXECUTED   | Requiere deploy productivo (Ariel)                                                                                                          |
| VAL-005 | NOT EXECUTED   | Requiere deploy + un deploy posterior con versión bumped                                                                                    |
| VAL-006 | PASS           | Bump patch de prueba verificado en los tres archivos y revertido; `pnpm release:patch` exit 0                                               |
| VAL-007 | PASS (partial) | `pnpm security:audit` exit 0 con los 7 headers configurados (public/_headers); verificación HTTP en producción NOT EXECUTED hasta el deploy |

## Definition of done

<!-- Condiciones para mergear: todos los VAL PASS, 0 BLOCKING, changelog actualizado, estado validated. VAL-004/005/007(b) dependen del deploy: quedan NOT EXECUTED y se cierran post-deploy. -->
