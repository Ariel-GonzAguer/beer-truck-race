# Validation

<!-- Cada VAL referencia el/los REQ que valida. ALL conserva su significado: es una validación transversal aplicable a todos los REQ. El validator marca checkboxes solo con evidencia real. Resultado final por VAL: PASS / FAIL / PARTIAL / NOT EXECUTED. -->

## Automated checks

### VAL-001 (REQ-001, REQ-002) — Typecheck

- [ ] `pnpm typecheck` pasa sin errores.

### VAL-002 (REQ-001) — Smoke test

- [ ] `pnpm test` pasa (smoke test del store Zustand).

### VAL-003 (REQ-002) — Lint y formato

- [ ] `pnpm lint` (oxlint) pasa sin errores.
- [ ] `pnpm format:check` (oxfmt) pasa.

### VAL-004 (ALL) — Build

- [ ] `pnpm build` (waku build) completa sin errores.

## Manual checks

### VAL-005 (REQ-001, REQ-004) — Walkthrough de la demo

- [ ] `pnpm dev` levanta sin errores y la escena demo Phaser 3D se monta: mundo con piso, camión y luz, con cámara persecutora.
- [ ] El estado del store Zustand se refleja y actualiza en la UI de la página demo.
- [ ] A 390×844 (DevTools) no hay scroll horizontal ni elementos cortados.
- [ ] Al redimensionar/rotar, el canvas Phaser se re-escala sin distorsión.

### VAL-006 (REQ-003) — Deploy preview

- [ ] El preview de Netlify renderiza la demo con la escena Phaser funcionando.
- [ ] La URL del preview se abre en viewport mobile (390×844) y desktop sin errores de consola.

## Results

| VAL     | Resultado    | Evidencia |
| ------- | ------------ | --------- |
| VAL-001 | NOT EXECUTED | -         |
| VAL-002 | NOT EXECUTED | -         |
| VAL-003 | NOT EXECUTED | -         |
| VAL-004 | NOT EXECUTED | -         |
| VAL-005 | NOT EXECUTED | -         |
| VAL-006 | NOT EXECUTED | -         |

## Definition of done

- Todos los VAL en PASS con evidencia, 0 BLOCKING, changelog actualizado y estado `validated`.
