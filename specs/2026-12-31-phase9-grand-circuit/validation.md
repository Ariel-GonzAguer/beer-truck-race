# Validation

<!-- Cada VAL referencia el/los REQ que valida. ALL conserva su significado: es una validación transversal aplicable a todos los REQ. El validator marca checkboxes solo con evidencia real. Resultado final por VAL: PASS / FAIL / PARTIAL / NOT EXECUTED. -->

## Automated checks

### VAL-001 (ALL) — Typecheck

- [ ] `pnpm typecheck` pasa

### VAL-002 (ALL) — Tests

- [ ] `pnpm test` pasa (incluye los tests nuevos de ruta/lap en la pista extensa)

### VAL-003 (ALL) — Lint y format

- [ ] `pnpm lint` y `pnpm format:check` pasan

### VAL-004 (ALL) — Build

- [ ] `pnpm build` pasa

## Manual checks

### VAL-005 (REQ-001) — Pista default y QA local

- [ ] Carrera local nueva corre en `grand-circuit`; `?track=brewery-yard` corre la pista vieja
- [ ] Carrera online nueva usa `grand-circuit` (el race record lleva el trackId nuevo)

### VAL-006 (REQ-002) — Bots y laps en trazado con curvas

- [ ] 3 vueltas con 7 bots: no cortan el infield ni se traban en la horquilla (observación visual)
- [ ] Grid de 8 sin solape detrás del arco

### VAL-007 (REQ-002) — Sync con checkpoints >= 4

- [ ] Durante una carrera online, `race_states` publica `checkpointIndex` del tramo final (>= 4) y `finished` sin errores de validación (evidencia en DB o console)
- [ ] Fin de carrera genera `race_results` y podium

### VAL-008 (REQ-003) — Visual y minimapa coinciden

- [ ] Screenshots 3D vs minimapa en las mismas esquinas: los strips, gates, pads, rampas y la chequera se corresponden
- [ ] El arco de salida está en la recta del spawn del nuevo track

### VAL-009 (REQ-004) — Rendimiento y jugabilidad

- [ ] FPS medidos en desktop y 390×844 con 7 bots (60 FPS desktop, jugable en mobile)
- [ ] Ramps y power-ups funcionan en la pista nueva (verificación manual con evidencia de screenshots)

## Results

| VAL | Resultado | Evidencia |
| --- | --- | --- |
| VAL-001 | NOT EXECUTED | - |
| VAL-002 | NOT EXECUTED | - |
| VAL-003 | NOT EXECUTED | - |
| VAL-004 | NOT EXECUTED | - |
| VAL-005 | NOT EXECUTED | - |
| VAL-006 | NOT EXECUTED | - |
| VAL-007 | NOT EXECUTED | - |
| VAL-008 | NOT EXECUTED | - |
| VAL-009 | NOT EXECUTED | - |

## Definition of done

- Todos los VAL en PASS con evidencia; `state.md` en `validated`; `trace.js` sin gaps.
