# Validation

<!-- Cada VAL referencia el/los REQ que valida. ALL conserva su significado: es una validación transversal aplicable a todos los REQ. El validator marca checkboxes solo con evidencia real. Resultado final por VAL: PASS / FAIL / PARTIAL / NOT EXECUTED. -->

## Automated checks

### VAL-001 (ALL) — Typecheck

- [ ] `pnpm typecheck` pasa

### VAL-002 (ALL) — Tests

- [ ] `pnpm test` pasa (incluye tests de forma/bots de `neon-docks` y `hops-hills` y del fallback `getTrack`/zod)

### VAL-003 (ALL) — Lint y format

- [ ] `pnpm lint` y `pnpm format:check` pasan

### VAL-004 (ALL) — Build

- [ ] `pnpm build` pasa

## Manual checks

### VAL-005 (REQ-001) — Selector de pista del host y propagación a la carrera

- [ ] El formulario de crear sala del lobby muestra el selector con las tres pistas y crea el `rooms` con el `trackId` elegido (visible en PB)
- [ ] Todos los jugadores de la sala ven el nombre de la pista elegida
- [ ] El race record creado al lanzar la carrera lleva el `trackId` de la sala; con un `trackId` desconocido o ausente cae a `grand-circuit` sin romper

### VAL-006 (REQ-002) — `neon-docks` jugable de punta a punta

- [ ] Carrera local con `?track=neon-docks&bots=7`: 3 vueltas, checkpoints y arco cuentan, ramps lanzan y aterrizan, pads de power-up llenan el slot
- [ ] Los bots completan vueltas sin trabarse ni cortar el infield; la grilla de 8 arranca sin solaparse
- [ ] Sin freeze al cargar y frame budget aceptable (desktop y 390×844)

### VAL-007 (REQ-003) — `hops-hills` jugable de punta a punta

- [ ] Carrera local con `?track=hops-hills&bots=7`: 3 vueltas, checkpoints y arco cuentan, ramps lanzan y aterrizan, pads de power-up llenan el slot
- [ ] Los bots completan vueltas sin trabarse ni cortar el infield; la grilla de 8 arranca sin solaparse
- [ ] Sin freeze al cargar y frame budget aceptable (desktop y 390×844)

### VAL-008 (REQ-004) — Contrato, fallback y tema visual por pista

- [ ] `getTrack` resuelve las cuatro pistas y cae al default con id desconocido; `raceSchema`/`roomSchema` no rompen con trackId desconocido o ausente
- [ ] Cada pista muestra su piso y cielo propios (`neon-docks` con estética cyberpunk: neones cian/magenta y skyline); HUD y minimapa muestran el nombre de la pista activa

### VAL-009 (REQ-001, REQ-002, REQ-003) — Carrera online real en cada pista nueva

- [ ] Sala creada desde el lobby con `neon-docks`: carrera con bots completa, `race_states` publica sin errores de validación y se genera `race_results`
- [ ] Sala creada desde el lobby con `hops-hills`: carrera con bots completa, `race_states` publica sin errores de validación y se genera `race_results`

## Results

| VAL     | Resultado    | Evidencia |
| ------- | ------------ | --------- |
| VAL-001 | NOT EXECUTED | -         |
| VAL-002 | NOT EXECUTED | -         |
| VAL-003 | NOT EXECUTED | -         |
| VAL-004 | NOT EXECUTED | -         |
| VAL-005 | NOT EXECUTED | -         |
| VAL-006 | NOT EXECUTED | -         |
| VAL-007 | NOT EXECUTED | -         |
| VAL-008 | NOT EXECUTED | -         |
| VAL-009 | NOT EXECUTED | -         |

## Definition of done

<!-- Condiciones para mergear: todos los VAL PASS, 0 BLOCKING, changelog actualizado, estado validated. -->
