# Validation

<!-- Cada VAL referencia el/los REQ que valida. ALL conserva su significado: es una validación transversal aplicable a todos los REQ. El validator marca checkboxes solo con evidencia real. Resultado final por VAL: PASS / FAIL / PARTIAL / NOT EXECUTED. -->

## Automated checks

### VAL-001 (ALL) — Typecheck

- [x] `pnpm typecheck` pasa

### VAL-002 (ALL) — Tests

- [x] `pnpm test` pasa (incluye tests de forma/bots de `neon-docks` y `hops-hills` y del fallback `getTrack`/zod)

### VAL-003 (ALL) — Lint y format

- [x] `pnpm lint` y `pnpm format:check` pasan

### VAL-004 (ALL) — Build

- [x] `pnpm build` pasa

## Manual checks

### VAL-005 (REQ-001) — Selector de pista del host y propagación a la carrera

- [x] El formulario de crear sala del lobby muestra el selector con las tres pistas y crea el `rooms` con el `trackId` elegido (visible en PB)
- [x] Todos los jugadores de la sala ven el nombre de la pista elegida
- [x] El race record creado al lanzar la carrera lleva el `trackId` de la sala; con un `trackId` desconocido o ausente cae a `grand-circuit` sin romper

### VAL-006 (REQ-002) — `neon-docks` jugable de punta a punta

- [x] Carrera local con `?track=neon-docks&bots=7`: 3 vueltas, checkpoints y arco cuentan, ramps lanzan y aterrizan, pads de power-up llenan el slot
- [x] Los bots completan vueltas sin trabarse ni cortar el infield; la grilla de 8 arranca sin solaparse
- [x] Sin freeze al cargar y frame budget aceptable (desktop y 390×844)

### VAL-007 (REQ-003) — `hops-hills` jugable de punta a punta

- [x] Carrera local con `?track=hops-hills&bots=7`: 3 vueltas, checkpoints y arco cuentan, ramps lanzan y aterrizan, pads de power-up llenan el slot
- [x] Los bots completan vueltas sin trabarse ni cortar el infield; la grilla de 8 arranca sin solaparse
- [x] Sin freeze al cargar y frame budget aceptable (desktop y 390×844)

### VAL-008 (REQ-004) — Contrato, fallback y tema visual por pista

- [x] `getTrack` resuelve las cuatro pistas y cae al default con id desconocido; `raceSchema`/`roomSchema` no rompen con trackId desconocido o ausente
- [x] Cada pista muestra su piso y cielo propios (`neon-docks` con estética cyberpunk: neones cian/magenta y skyline); HUD y minimapa muestran el nombre de la pista activa

### VAL-009 (REQ-001, REQ-002, REQ-003) — Carrera online real en cada pista nueva

- [x] Sala creada desde el lobby con `neon-docks`: carrera con bots completa, `race_states` publica sin errores de validación y se genera `race_results`
- [x] Sala creada desde el lobby con `hops-hills`: carrera con bots completa, `race_states` publica sin errores de validación y se genera `race_results`

### VAL-010 (REQ-003) — Hileras de lúpulo medio-sólidas (change log 2027-01-01 v2)

- [x] Las hileras 3D de `hops-hills` están en el infield, fuera del asfalto, y el camión las atraviesa pero con fuerte freno (velocidad de crucero dentro de la hilera muy baja, puede salir)
- [x] El freno no afecta bots (siguen la route) ni el resto de la física

### VAL-011 (REQ-004) — Líneas de borde continuas en todas las pistas (change log 2027-01-01 v2)

- [x] Las líneas que marcan los bordes del asfalto son continuas (sin cortes en las juntas de strips) y claramente visibles en las cuatro pistas

### VAL-012 (ALL) — Logo de Gato Rojo Lab en el conteo (change log v3)

- [x] Al iniciar cualquier carrera, el overlay del conteo muestra el logo de Gato Rojo Lab cubriendo toda la pantalla y los números del conteo en negro

### VAL-013 (ALL) — Sin flashes de estado (change log v4)

- [x] El overlay del conteo cubre el hueco de carga (sin flash de pista antes del logo)
- [x] Las secciones protegidas muestran loader mientras la sesión se resuelve, sin flash de "Log in" para usuarios ya autenticados

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                                                                                                                          |
| ------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| VAL-001 | PASS      | `.impeccable/validation/phase10-battery-log.md`: typecheck exit 0 (validador independiente, ronda 1)                                                                                                                                                               |
| VAL-002 | PASS      | Battery log: 122/122 tests (ronda 1) y 125/125 (ronda 2); tests de forma + bots en `track.test.ts` y `bot-driver.test.ts`                                                                                                                                          |
| VAL-003 | PASS      | Battery log: lint (oxlint) y format:check (oxfmt) exit 0 en ambas rondas                                                                                                                                                                                           |
| VAL-004 | PASS      | Battery log: build exit 0 (warning de chunk size, deuda Phase 9 documentada)                                                                                                                                                                                       |
| VAL-005 | PASS      | `.impeccable/validation/phase10-online-qa.md`: salas con trackId persistido, labels en sala, races con el trackId de la sala; código `lobby-page.tsx` / `room-page.tsx`                                                                                            |
| VAL-006 | PASS      | Battery log QA manual + screenshots `qa-phase10-neon-docks-desktop.png`; bots >85% on-road; geometría en `track.ts`                                                                                                                                                |
| VAL-007 | PASS      | Screenshots `qa-phase10-hops-hills-desktop.png` / `-mobile.png` + tests de bots; horquilla amplia + curva en S                                                                                                                                                     |
| VAL-008 | PASS      | Contrato `TRACK_IDS`/`getTrack`/`trackIdSchema` con fallback + temas propios por pista; `race-hud.tsx` hud-track-name                                                                                                                                              |
| VAL-009 | PASS      | Races `basj6mrhtebj6mg` (neon-docks, pos 1, 255.35s) y `afo0z9k9n30s31x` (hops-hills, pos 8, 178.49s) con race_results y race_states sin errores de validación                                                                                                     |
| VAL-010 | PASS      | `truck-physics.test.ts` "rows slow the truck to a crawl but let it through" (equilibrio ~2.1 u/s con acelerador, coast ~0, airborne sin drag, fuera sin drag) + invariantes de filas fuera del asfalto en `track.test.ts`; QA visual `qa-phase10-hops-rows-v4.png` |
| VAL-011 | PASS      | `track.test.ts` "derives continuous edge lines inside the bounds" para las 4 pistas; render desde `TrackData.edgeLines` (sin cortes en juntas); QA visual `qa-phase10-hops-rows-v4.png` y `qa-phase10-neon-docks-desktop.png`                                      |
| VAL-012 | PASS      | Screenshot `.impeccable/qa-phase10-countdown-logo-full2.png`: overlay del conteo con logo full-screen y número negro; código en `race-hud.tsx` CountdownOverlay                                                                                                    |
| VAL-013 | PASS      | Código: `countdownLive()` en `countdown.ts` + overlay cubre el hueco de carga; `authReady` en `use-auth-store.ts` con loaders en profile/room/lobby y placeholder en header; check del DOM en `/profile` autenticado sin tarjeta de login; batería verde (ronda 2) |

## Definition of done

<!-- Condiciones para mergear: todos los VAL PASS, 0 BLOCKING, changelog actualizado, estado validated. -->
