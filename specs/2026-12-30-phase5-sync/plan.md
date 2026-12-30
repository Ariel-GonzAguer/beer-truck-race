# Plan

## TASK-001 (REQ-001) — Colección race_states y publicación

- [x] 1.1. Crear colección `race_states` en la VPS (id compuesto, campos race/user/x/z/heading/speed/lap/checkpointIndex/position/finished; create self con id = `${raceId}_${userId}`, update self, list/view auth).
- [x] 1.2. zod schema en `src/lib/pb.ts` + tipo RaceState.
- [x] 1.3. Publicador en RaceScene: throttle 12 Hz, escribe x/z/heading/speed/lap/checkpointIndex/position/finished solo en carrera online activa.

## TASK-002 (REQ-002) — IA determinista de bots

- [x] 2.1. `src/game/bot-driver.ts`: IA determinista (seguir checkpoint con steer proporcional al error angular, throttle según velocidad objetivo derivada de semilla, offset lateral por índice) usando la misma truck-physics.
- [x] 2.2. Semilla compartida: `races.botSeed` (campo int en la colección); PRNG mulberry32 para velocidades objetivo.
- [x] 2.3. Tests de determinismo: 2 simulaciones con misma semilla → misma trayectoria tras 60 s; bots terminan la carrera (3 vueltas) en tiempo razonable.

## TASK-003 (REQ-001) — Interpolación y reconciliación

- [x] 3.1. `src/game/remote-truck.ts`: buffer por userId con interpolación a 100 ms y snap si desviación > 3 unidades; aplica al mesh remoto en update.
- [x] 3.2. Subscribe a race_states por raceId en RaceScene (crea meshes remotos on-the-fly con colores distintos).
- [x] 3.3. Desconexión > 5 s: mesh semitransparente "disconnected"; reaparición interpolada al volver.

## TASK-004 (REQ-003) — Ranking y resultados

- [x] 4.1. `src/game/race-ranking.ts` (puro): ranking por finished/lap/checkpoint/distancia; integrado al HUD (posición real, no estimada).
- [x] 4.2. Escritura de race_results al terminar (self) + persistencia de resultados de bots por el host (idempotente).
- [x] 4.3. Actualización de player_stats (races/wins/podiums/bestTimeMs) al terminar.
- [x] 4.4. Pantalla de resultados con podio completo (humanos + bots, ordenados, esperando a que todos terminen o timeout).

## TASK-005 (REQ-004) — Integración sala → carrera online

- [x] 5.1. `races.botSeed` (campo) escrito por Start race; relleno de parrilla hasta maxPlayers con bots si botsFill.
- [ ] 5.2. RaceScene online mode: usa raceId/raceStates/botSeed desde la página; el finish espera a todos (o timeout 10 min) y el host cierra la sala + limpia race_states.
- [x] 5.3. `waku router typegen` + typecheck + build verdes.
