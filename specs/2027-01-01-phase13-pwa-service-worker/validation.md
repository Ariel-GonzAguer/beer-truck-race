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

## Results

| VAL     | Resultado    | Evidencia                                                                                   |
| ------- | ------------ | ------------------------------------------------------------------------------------------- |
| VAL-001 | PASS         | Batería ejecutada en el working tree: typecheck/lint/format/test/build exit 0               |
| VAL-002 | PASS         | Inspección de `dist/public/` post-build (archivos presentes + HTML con /assets/ y manifest) |
| VAL-003 | PASS         | `pnpm test` verde con `src/lib/version.test.ts` (5 casos)                                   |
| VAL-004 | NOT EXECUTED | Requiere deploy productivo (Ariel)                                                          |
| VAL-005 | NOT EXECUTED | Requiere deploy + un deploy posterior con versión bumped                                    |

## Definition of done

<!-- Condiciones para mergear: todos los VAL PASS, 0 BLOCKING, changelog actualizado, estado validated. VAL-004/005 dependen del deploy: marcar PARTIAL y cerrarlos post-deploy. -->
