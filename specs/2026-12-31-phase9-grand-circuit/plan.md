# Plan

<!-- Cada TASK referencia el/los REQ que implementa. Marcar las sub-tareas a medida que se completan: status.js deriva el progreso de estos checkboxes. -->

## TASK-001 (REQ-001) — TrackData v2: geometría como datos

- [x] 1.1. Extender `TrackData` con `road: RoadStrip[]`, `route: Vec2[]`, `pickups: Vec2[]` (y mover `edgeLines` si aplica); `RoadStrip = { x, z, w, d, angle? }`.
- [x] 1.2. Migrar `brewery-yard` al nuevo shape: sus 4 strips actuales como datos, `BOT_ROUTE` -> `route`, `PICKUP_SPOTS` -> `pickups`; consts del ring (`ROAD_CENTER_X/Z`, `START_LINE_*`, `POST_GAP_HALF`) pasan a vivir dentro de la data de cada pista o como helpers de pista.
- [x] 1.3. `getTrack(id)` por id con fallback a `grand-circuit`; exportar `TRACK_IDS` para zod y UI.
- [x] 1.4. Actualizar consumidores de los consts eliminados (`race-scene.ts`, `race-hud.tsx`) para leer del track activo.

## TASK-002 (REQ-001) — Diseño del trazado grand-circuit

- [x] 2.1. Definir bounds ~2x y el trazado (rectas largas, 2 curvas en S, 1 horquilla, al menos 4 curvas en total) como `road` strips.
- [x] 2.2. Derivar paredes: rectas con AABBs largos, curvas con cadenas de AABBs cortos solapados siguiendo el borde (hairpin: cadena exterior; interior abierto para no trabar bots).
- [x] 2.3. Colocar obstáculos/solids (pilas de cajas/barriles del tema), 4 ramps en rectas con `dir` correcto, 4+ gates con posts, pads de power-up en asfalto, spawn + arco en una recta larga y 8 botSpawns en fila.
- [x] 2.4. Generar `route` con waypoints <= ~6 unidades en curvas y checkpoints alineados a gates.
- [x] 2.5. Test unitario: el trazado es un loop cerrado consistente (route conecta de vuelta, los strips cubren la ruta, los gates están sobre la ruta).

## TASK-003 (REQ-002) — Bots y laps en el nuevo trazado

- [x] 3.1. `bot-driver.ts`: `botWaypoint` lee `track.route` (fuera el const de módulo); mismo controlador.
- [x] 3.2. Verificar spawning: 8 slots detrás del arco sin solape en la recta larga.
- [x] 3.3. Tests: seguimiento de ruta en una curva (el bot no sale del asfalto en la horquilla), lap completion con 4 checkpoints.

## TASK-004 (REQ-002) — Schema y PB para checkpoints ampliables

- [x] 4.1. `raceStateSchema.checkpointIndex` -> `max(7)` en `src/lib/pb.ts`.
- [x] 4.2. Campo PB `race_states.checkpointIndex` -> `max: 7` (PATCH caliente + migración nueva, mismo patrón de `1798767200`).
- [x] 4.3. Verificar con escritura real (user QA efímero) que `checkpointIndex = checkpoints.length` (>= 4) publica OK.

## TASK-005 (REQ-003) — Render 3D y minimapa data-driven

- [x] 5.1. Escena: pintar asfalto iterando `track.road` (strips rotados con `rotationY`), líneas de borde por strip, repeats de textura por strip.
- [x] 5.2. Escena: arco/meta, chevrons y rampas desde los datos del track (los builders ya existen; quitar coords fijas del ring).
- [x] 5.3. Minimapa: dibujar strips (rotados en canvas), rampas, obstáculos, pads de `track.pickups`, gates y chequera; marcador de jugador sobre la pista real.
- [x] 5.4. Local QA: `?track=` param en `race-body.tsx` para correr `brewery-yard` y `grand-circuit`.

## TASK-006 (REQ-004) — Rendimiento

- [x] 6.1. Medir FPS en desktop y 390×844 con 7 bots en la pista nueva; ajustar repeats de textura, fog y shadow si hace falta.
- [x] 6.2. Verificar tamaño de chunk de race-scene (no crecer más del necesario; sin assets nuevos pesados).

## TASK-007 (REQ-004) — Jugabilidad punta a punta

- [x] 7.1. Carrera offline completa (3 vueltas, 7 bots) en `grand-circuit`: ramps lanzan/aterrizan, pads llenan slots, power-ups aplican, arco cierra vueltas.
- [x] 7.2. Carrera online en `grand-circuit`: race_states correctos toda la vuelta (sin rechazos de validación) y fin de carrera con podium.
