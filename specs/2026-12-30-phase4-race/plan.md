# Plan

## TASK-001 (REQ-001) — Módulos puros de física y track

- [x] 1.1. `src/game/track.ts`: datos declarativos de brewery-yard (muros AABB, obstáculos, checkpoints, spawns) + helpers (isInsideTrack, nextCheckpoint).
- [x] 1.2. `src/game/truck-physics.ts`: estado del camión (pos, heading, speed) con step(dt, input, world): aceleración, fricción, frenado, reversa, giro dependiente de velocidad, colisiones círculo-AABB (paredes y obstáculos) con respuesta de empuje y damp.
- [x] 1.3. Tests de truck-physics: acelera hasta max, frena, reversa, gira solo en movimiento, colisión reduce velocidad y no atraviesa, anti-atasco (empuje fuera).

## TASK-002 (REQ-001) — Builder del camión y RaceScene

- [x] 2.1. `src/game/truck-builder.ts`: crea el camión 3D (chasis+cab+barril+ruedas) en un World3D; extraído de demo-scene.
- [x] 2.2. `src/game/race-scene.ts`: construye mundo (piso, muros, obstáculos, checkpoints visuales), spawns del jugador + 3 bots placeholder, aplica truck-physics en update, actualiza ruedas, cámara persecutora con lerp y clamp.
- [x] 2.3. Controles: teclado (keys) + touch (hold=throttle, drag=steer) según input del pointer; unificación en el mismo input state.
- [x] 2.4. `src/components/race-canvas.tsx`: wrapper client-only con import dinámico (patrón de la demo) y cleanup correcto.

## TASK-003 (REQ-002) — Vueltas y checkpoints

- [x] 3.1. Lógica de checkpoints en `src/game/lap-tracker.ts` (puro): orden obligatorio, vuelta al completar 3, fin a las 3 vueltas; integrada en RaceScene.
- [x] 3.2. Pantalla de resultados local (componente React) con tiempo total, mejor vuelta y posición estimada; botón Back to lobby (cierra sala).

## TASK-004 (REQ-003) — HUD

- [x] 4.1. `src/components/race-hud.tsx`: vuelta (1/3), tiempo, posición estimada, slot de power-up, minimap canvas 2D (pista + puntos) — throttle 10 Hz vía store.
- [x] 4.2. `src/stores/use-race-store.ts`: estado del HUD (lap, timeMs, position, checkpoint, truck x/z para minimap) con setters baratos.

## TASK-005 (REQ-004) — Ruta y navegación desde sala

- [x] 5.1. Página `/race/[raceId]` (dynamic) que lee el raceId, monta RaceCanvas + HUD, y obtiene trackId de la carrera (o default brewery-yard).
- [x] 5.2. En room-page: al ver `races` create para su room (subscribe ya existente a rooms; agregar subscribe a races) navegar a /race/[raceId].
- [x] 5.3. Back to lobby desde resultados: DELETE room status=closed (ya vigente por reglas) + navegar.
- [x] 5.4. `waku router typegen` + typecheck + build verdes.
