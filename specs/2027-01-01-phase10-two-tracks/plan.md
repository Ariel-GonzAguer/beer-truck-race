# Plan

<!-- Cada TASK referencia el/los REQ que implementa. Marcar las sub-tareas a medida que se completan: status.js deriva el progreso de estos checkboxes. -->

## TASK-001 (REQ-004) — Contrato de pistas y schema con fallback

- [ ] 1.1. Exportar `TRACK_IDS` (todas las pistas válidas) y un helper `isTrackId`; `getTrack(id)` resuelve las cuatro pistas y cae al default con ids desconocidos o vacíos.
- [ ] 1.2. Agregar `trackIdSchema` en `src/lib/pb.ts` (enum de `TRACK_IDS` con `.catch(DEFAULT_TRACK)`) y usarlo en `raceSchema.trackId` y `roomSchema.trackId`.
- [ ] 1.3. Tests del contrato: `getTrack` para cada id + unknown/undefined; parseo zod de un race con trackId desconocido cae al default; un room sin trackId sigue parseando.

## TASK-002 (REQ-001) — `rooms.trackId` en PocketBase y selector en el lobby

- [ ] 2.1. PATCH caliente a la colección `rooms` en la VPS (campo `trackId` texto opcional, default `grand-circuit`) + migración versionada en `/var/lib/pocketbase/pb-beer-race/pb_migrations/`; verificar con un GET de la colección.
- [ ] 2.2. `use-lobby-store.ts`: `createRoom` acepta `trackId` y lo persiste en el registro `rooms`.
- [ ] 2.3. `lobby-page.tsx`: selector de pista en el formulario de crear sala (tres pistas, `grand-circuit` preseleccionada), con label accesible y `data-testid` nuevo.
- [ ] 2.4. `room-page.tsx`: mostrar el nombre de la pista de la sala a todos los jugadores; `onStartRace` crea la race con `room.trackId` (fallback al default).

## TASK-003 (REQ-002) — Geometría de `neon-docks`

- [ ] 3.1. Definir `NEON_DOCKS` en `src/game/track.ts`: bounds, road strips (recta de salida + curvas), `route` cerrada con waypoints densos en curvas, muros como cadenas de AABBs, obstáculos/barriles fuera del asfalto.
- [ ] 3.2. Spawn + 8 `botSpawns` detrás del arco en recta, checkpoints >= 3 con gates, ramps y pickups sobre tramos rectos, chevrons.
- [ ] 3.3. Verificar con script local que la `route` recorre todas las pistas de asfalto y que ninguna pared ni obstáculo invade el asfalto.

## TASK-004 (REQ-003) — Geometría de `hops-hills`

- [ ] 4.1. Definir `HOPS_HILLS` en `src/game/track.ts` con trazado distinto a las otras tres pistas (horquilla amplia + curva en S), misma completitud que `NEON_DOCKS`.
- [ ] 4.2. Spawn + 8 `botSpawns` en recta, checkpoints >= 3 con gates, ramps y pickups sobre tramos rectos, chevrons.
- [ ] 4.3. Verificar con script local que la `route` recorre todo el asfalto de las tres pistas y que no hay invasión al asfalto.

## TASK-005 (REQ-004) — Tema visual por pista

- [ ] 5.1. Agregar `theme` a `TrackData` (clave de textura de piso, clave de textura de cielo, acento de color) y asignarlo a las cuatro pistas.
- [ ] 5.2. Generar las texturas de piso y cielo de `neon-docks` (asfalto húmedo con reflejos neón, skyline cyberpunk) y `hops-hills` en `public/sprites/` (JPG, livianos) y precargarlas en la escena.
- [ ] 5.3. `race-scene.ts`, `race-hud.tsx`: piso, cielo y acento salen del `theme` del track activo; HUD y minimapa muestran el nombre legible de la pista.

## TASK-006 (REQ-002, REQ-003) — Tests de bots y vueltas en las pistas nuevas

- [ ] 6.1. Tests de forma para `neon-docks` y `hops-hills`: checkpoints, 8 botSpawns, route cerrada, spawn en recta.
- [ ] 6.2. Tests de simulación: en cada pista nueva 7 bots completan 3 vueltas mayormente sobre el asfalto (>85% on-road) y los 8 slots terminan sin trabarse.
- [ ] 6.3. `pnpm test` verde con los tests nuevos.

## TASK-007 (REQ-001, REQ-002, REQ-003, REQ-004) — QA local y online

- [ ] 7.1. QA local `?track=neon-docks` y `?track=hops-hills` con `?bots=7`: 3 vueltas, ramps y power-ups, vueltas/checkpoints contadas, sin freeze al cargar.
- [ ] 7.2. QA online: crear sala desde el lobby con pista `neon-docks` y con `hops-hills`; verificar label en la sala, race record con el `trackId` correcto, `race_states` publicando sin errores de validación y resultado con podio.
- [ ] 7.3. Registrar la evidencia (screenshots + log de la batería) en `.impeccable/`.
