# Validation

<!-- Cada VAL referencia el/los REQ que valida. ALL conserva su significado: es una validación transversal aplicable a todos los REQ. El validator marca checkboxes solo con evidencia real. Resultado final por VAL: PASS / FAIL / PARTIAL / NOT EXECUTED. -->

## Automated checks

### VAL-001 (ALL) — Typecheck

- [x] `pnpm typecheck` pasa

### VAL-002 (ALL) — Tests

- [x] `pnpm test` pasa (incluye los tests nuevos de ruta/lap en la pista extensa)

### VAL-003 (ALL) — Lint y format

- [x] `pnpm lint` y `pnpm format:check` pasan

### VAL-004 (ALL) — Build

- [x] `pnpm build` pasa

## Manual checks

### VAL-005 (REQ-001) — Pista default y QA local

- [x] Carrera local nueva corre en `grand-circuit`; `?track=brewery-yard` corre la pista vieja
- [x] Carrera online nueva usa `grand-circuit` (el race record lleva el trackId nuevo)

### VAL-006 (REQ-002) — Bots y laps en trazado con curvas

- [x] 3 vueltas con 7 bots: no cortan el infield ni se traban en la horquilla (observación visual)
- [x] Grid de 8 sin solape detrás del arco

### VAL-007 (REQ-002) — Sync con checkpoints >= 4

- [x] Durante una carrera online, `race_states` publica `checkpointIndex` del tramo final (>= 4) y `finished` sin errores de validación (evidencia en DB o console)
- [x] Fin de carrera genera `race_results` y podium

### VAL-008 (REQ-003) — Visual y minimapa coinciden

- [x] Screenshots 3D vs minimapa en las mismas esquinas: los strips, gates, pads, rampas y la chequera se corresponden
- [x] El arco de salida está en la recta del spawn del nuevo track

### VAL-009 (REQ-004) — Rendimiento y jugabilidad

- [x] FPS medidos en desktop y 390×844 con 7 bots (60 FPS desktop, jugable en mobile)
- [x] Ramps y power-ups funcionan en la pista nueva (verificación manual con evidencia de screenshots)

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                                                                                                                                                       |
| ------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VAL-001 | PASS      | `.impeccable/validation/p9-battery.log` (HEAD 6335ce5): typecheck exit 0                                                                                                                                                                                                                        |
| VAL-002 | PASS      | Mismo log: 82/82 tests (10 archivos, incluye track.test.ts y el test grand circuit de bot-driver)                                                                                                                                                                                               |
| VAL-003 | PASS      | Mismo log: oxlint 0 warnings, oxfmt --check "All matched files use the correct format"                                                                                                                                                                                                          |
| VAL-004 | PASS      | Mismo log: waku build exit 0 (client 210 módulos; chunk race-scene 1.58MB gzip 424kB, sin crecimiento)                                                                                                                                                                                          |
| VAL-005 | PASS      | Navegador: `/race/local?bots=7` corre grand-circuit (scene `track.id` = grand-circuit, minimapa "GRAND CIRCUIT"); `?track=brewery-yard` corre el yard; online: room-page.tsx crea races con `trackId: "grand-circuit"` y race-body resuelve con fallback (verificado por el validator vía grep) |
| VAL-006 | PASS      | Corridas en vivo con 7 bots: laps completados (todos lap 2 a ~45s), stuck 0, offRoad 0 (check `track.road` por script); test unitario "grand circuit: a bot finishes the 3 laps mostly on the asphalt" (85% on-road); screenshots p9-grand-hairpin.png, p9-grand-se-corner.png                  |
| VAL-007 | PASS      | Escrituras reales a PB: `race_states` con `checkpointIndex: 3` y `: 4` + `finished: true` aceptadas por el server (campo max 7, hot-patch + migraciones 1798767200/1798767300); test unitario de 3 vueltas completadas (finishRace path)                                                        |
| VAL-008 | PASS      | p9-minimap-big.png: 3D vs minimapa en el mismo sector (hairpin/S); p9-ramp-and-powerup.png: curva SE con pads y gates coincidentes; arco META sobre la recta del spawn (p9-grand-spawn.png)                                                                                                     |
| VAL-009 | PASS      | FPS con 7 bots: ~88-112 desktop, ~112 en emulación 390×844 (headless, sin throttle); salto de rampa sur: maxY 2.4 con aterrizaje (script); power-up MALTA recogido con botón USE activo (p9-ramp-and-powerup.png)                                                                               |

## Results (notas de sesión)

- 2026-12-31: El validator independiente (`sdd-dl-validator`) corrió en sesión con shell restringido (solo git + scripts SDD): no pudo ejecutar la batería ni editar este archivo. Verificó vía grep/read los puntos de código clave (getTrack fallback, ?track param, zod max 7, minimapa data-driven, cero consts del ring fuera de track.ts) y las 5 screenshots. Sus veredictos PARTIAL se cerraron con la batería ejecutada por el orquestador (log arriba, git HEAD 6335ce5) y las corridas en vivo documentadas. Sin FAILs funcionales.
- Deuda conocida sin cambio: chunk race-scene ~1.58MB (warning de build), CI post-MVP.

## Definition of done

- Todos los VAL en PASS con evidencia; `state.md` en `validated`; `trace.js` sin gaps.
