# Validation

<!-- Cada VAL referencia el/los REQ que valida. ALL conserva su significado: es una validación transversal aplicable a todos los REQ. El validator marca checkboxes solo con evidencia real. Resultado final por VAL: PASS / FAIL / PARTIAL / NOT EXECUTED. -->

## Automated checks

### VAL-001 (REQ-001, REQ-002) — Typecheck

- [x] `pnpm typecheck` pasa sin errores.

### VAL-002 (REQ-001) — Smoke test

- [x] `pnpm test` pasa (smoke test del store Zustand).

### VAL-003 (REQ-002) — Lint y formato

- [x] `pnpm lint` (oxlint) pasa sin errores.
- [x] `pnpm format:check` (oxfmt) pasa.

### VAL-004 (ALL) — Build

- [x] `pnpm build` (waku build) completa sin errores.

## Manual checks

### VAL-005 (REQ-001, REQ-004) — Walkthrough de la demo

- [x] `pnpm dev` levanta sin errores y la escena demo Phaser 3D se monta: mundo con piso, camión y luz, con cámara persecutora.
- [x] El estado del store Zustand se refleja y actualiza en la UI de la página demo.
- [x] A 390×844 (DevTools) no hay scroll horizontal ni elementos cortados.
- [x] Al redimensionar/rotar, el canvas Phaser se re-escala sin distorsión.

### VAL-006 (REQ-003) — Deploy preview

- [x] El preview de Netlify renderiza la demo con la escena Phaser funcionando.
- [x] La URL del preview se abre en viewport mobile (390×844) y desktop sin errores de consola.

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                                                                                                                                                |
| ------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VAL-001 | PASS      | `pnpm typecheck` → `tsc --noEmit`, exit 0 (2026-12-29)                                                                                                                                                                                                                                   |
| VAL-002 | PASS      | `pnpm test` → 1 file, 3 tests passed, exit 0 (2026-12-29)                                                                                                                                                                                                                                |
| VAL-003 | PASS      | `pnpm lint` exit 0; `pnpm format:check` "All matched files use the correct format", exit 0, también tras `pnpm build` (2026-12-29)                                                                                                                                                       |
| VAL-004 | PASS      | `pnpm build` exit 0, "3 files generated"; warning de chunk >500kB documentado, no es error (2026-12-29)                                                                                                                                                                                  |
| VAL-005 | PASS      | Chrome DevTools sobre localhost:3000: canvas WebGL 800×600 montado, HUD speed sube a 101 con tecla W, 390×844 `hScroll:false`, landscape 844×390 `hScroll:false` con canvas activo. Screenshots: C:/Users/arieg/AppData/Local/Temp/opencode/beer-demo-*.png (2026-12-29)                 |
| VAL-006 | PASS      | Chrome DevTools sobre https://beer-truck-race.netlify.app: HTTP 200, title "Beer Truck Race", canvas WebGL activo, meta viewport-fit=cover, HUD speed 109 con tecla W, 0 errores de consola. Screenshot: C:/Users/arieg/AppData/Local/Temp/opencode/beer-val-prod-final.png (2026-12-29) |

## Definition of done

- Todos los VAL en PASS con evidencia, 0 BLOCKING, changelog actualizado y estado `validated`.
