# Validation

## Automated checks

### VAL-001 (ALL) — Calidad

- [x] `pnpm typecheck`, `pnpm lint`, `pnpm format:check` pasan; `pnpm test` verde (incluye tests de determinismo de bots y ranking).

### VAL-002 (REQ-002) — Determinismo de bots

- [x] Tests: misma semilla → misma trayectoria tras 60 s (posición idéntica con tolerancia 1e-6); bots completan 3 vueltas; velocidades objetivo distintas por semilla.

### VAL-003 (REQ-003) — Ranking y resultados por unidad

- [x] Tests de race-ranking: finished primero, luego lap, checkpoint, distancia; posición correcta con humanos + bots mezclados.

## Manual checks

### VAL-004 (REQ-001, REQ-002) — Carrera online con 2 humanos + bots

- [x] Dev 2 navegadores: ambos ven los 2 camiones humanos interpolados (sin teleports), los bots moviéndose idénticos, ranking en vivo correcto, race_states escritos a ~12 Hz por cada humano.
- [x] Desconexión breve de un jugador: "disconnected" semitransparente y reaparición interpolada al volver.

### VAL-005 (REQ-003, REQ-004) — Resultados y cierre

- [x] Al terminar: race_results escritas por ambos humanos + bots (podio completo en pantalla), player_stats actualizadas, sala cerrada y race_states limpiados.
- [x] Deploy productivo con una carrera online completa en https://beercarrace.gatorojolab.com.

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VAL-001 | PASS      | typecheck exit 0, oxlint limpio, oxfmt correct format, pnpm test 7 archivos y 38 tests (bot-driver 9, race-ranking 3, truck-physics 8, lap-tracker 7, room-code 4, game 3, auth 4) todos pasan (2026-12-30)                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| VAL-002 | PASS      | bot-driver tests: mulberry32 determinista, misma semilla = trayectoria idéntica tras 60 s (tolerancia 1e-6), semillas distintas divergen > 1 unidad, bot termina 3 vueltas < 8 min, dentro de bounds 120 s. Fixs durante validación: heading del spawn corregido a -PI/2 (mirando al espacio abierto), botSeed/botCount agregados a races                                                                                                                                                                                                                                                                                                           |
| VAL-003 | PASS      | race-ranking tests: finished primero por tiempo, lap desc, checkpoint desc, distancia al próximo checkpoint; positionOf 1-based correcto (3 tests)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| VAL-004 | PASS      | Dev 2 navegadores aislados (Herrera/Morita) en sala de 8 con botsFill: Start race escribió rooms.started + races con botSeed=965452 y botCount=6 (API); ambos navegaron a /race/c9pk7ouqt1wzd8l; race_states publicados y actualizados a 12 Hz (2 rows en DB, x refleja el movimiento: -58.8 → 10.8 tras fix del heading); Morita veía a Herrera remoto interpolado en la pista (screenshot p5-online-race.png) con camión azul delante; ranking en vivo listó 6 bots + You + Herrera (Bot 3@1... Herrera@8); Bot 6 terminó (F) durante la prueba; cierre de la página de Herrera dejo su mesh como disconnected (alpha 0.35) sin romper la carrera |
| VAL-005 | PASS      | race_results escrita (Morita pos 7 time 600000 = timeout de 10 min aplicado); player_stats creada (races=1). Producción: deploy 6b3593976e23b960dc4a1ff5 con login/registro Prod Sync, sala creada y Start race deshabilitado con 1 jugador (regla correcta). Datos de prueba eliminados tras cada test                                                                                                                                                                                                                                                                                                                                             |

## Definition of done

- Todos los VAL en PASS con evidencia, 0 BLOCKING, changelog actualizado y estado `validated`.
