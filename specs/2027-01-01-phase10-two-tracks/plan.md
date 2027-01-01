# Plan

<!-- Cada TASK referencia el/los REQ que implementa. Marcar las sub-tareas a medida que se completan: status.js deriva el progreso de estos checkboxes. -->

## TASK-001 (REQ-004) — Contrato de pistas y schema con fallback

- [x] 1.1. Exportar `TRACK_IDS` (todas las pistas válidas) y un helper `isTrackId`; `getTrack(id)` resuelve las cuatro pistas y cae al default con ids desconocidos o vacíos.
- [x] 1.2. Agregar `trackIdSchema` en `src/lib/pb.ts` (enum de `TRACK_IDS` con `.catch(DEFAULT_TRACK)`) y usarlo en `raceSchema.trackId` y `roomSchema.trackId`.
- [x] 1.3. Tests del contrato: `getTrack` para cada id + unknown/undefined; parseo zod de un race con trackId desconocido cae al default; un room sin trackId sigue parseando. (src/game/track.test.ts + src/lib/pb.test.ts)

## TASK-002 (REQ-001) — `rooms.trackId` en PocketBase y selector en el lobby

- [x] 2.1. PATCH caliente a la colección `rooms` en la VPS (campo `trackId` texto opcional) + migración versionada en `/var/lib/pocketbase/pb-beer-race/pb_migrations/` (`1798833400_updated_rooms.js`); campo verificado (`text1636234320`, opcional, max 32).
- [x] 2.2. `use-lobby-store.ts`: `createRoom` acepta `trackId` y lo persiste en el registro `rooms`.
- [x] 2.3. `lobby-page.tsx`: selector de pista en el formulario de crear sala (tres pistas, `grand-circuit` preseleccionada), con label accesible y `data-testid` nuevo (`track-select`).
- [x] 2.4. `room-page.tsx`: mostrar el nombre de la pista de la sala a todos los jugadores (`room-track`); `onStartRace` crea la race con `room.trackId` (fallback al default).

## TASK-003 (REQ-002) — Geometría de `neon-docks`

- [x] 3.1. Definir `NEON_DOCKS` en `src/game/track.ts`: bounds, road strips (recta de salida + curvas), `route` cerrada con waypoints densos en curvas, obstáculos/barriles fuera del asfalto.
- [x] 3.2. Spawn + 8 `botSpawns` detrás del arco en recta, checkpoints 4 con gates, ramps y pickups sobre tramos rectos, chevrons.
- [x] 3.3. Verificar con script local que la `route` recorre todas las pistas de asfalto y que ninguna pared ni obstáculo invade el asfalto. (tests de invariantes en track.test.ts)

## TASK-004 (REQ-003) — Geometría de `hops-hills`

- [x] 4.1. Definir `HOPS_HILLS` en `src/game/track.ts` con trazado distinto a las otras tres pistas (horquilla amplia + curva en S), misma completitud que `NEON_DOCKS`.
- [x] 4.2. Spawn + 8 `botSpawns` en recta, checkpoints 4 con gates, ramps y pickups sobre tramos rectos, chevrons.
- [x] 4.3. Verificar con script local que la `route` recorre todo el asfalto de las tres pistas y que no hay invasión al asfalto. (tests de invariantes + no-invasión en track.test.ts)

## TASK-005 (REQ-004) — Tema visual por pista

- [x] 5.1. Agregar `theme` a `TrackData` (texturas de piso/cielo, luces, acento) y asignarlo a las cuatro pistas.
- [x] 5.2. Generar las texturas de piso y cielo de `neon-docks` (asfalto húmedo con reflejos neón, skyline cyberpunk) y `hops-hills` en `public/sprites/` (JPG, livianos) y precargarlas en la escena.
- [x] 5.3. `race-scene.ts`, `race-hud.tsx`: piso, cielo y acento salen del `theme` del track activo; HUD y minimapa muestran el nombre legible de la pista (`hud-track-name`).

## TASK-006 (REQ-002, REQ-003) — Tests de bots y vueltas en las pistas nuevas

- [x] 6.1. Tests de forma para `neon-docks` y `hops-hills`: checkpoints, 8 botSpawns, route cerrada, spawn en recta.
- [x] 6.2. Tests de simulación: en cada pista nueva 7 bots completan 3 vueltas mayormente sobre el asfalto (>85% on-road) y los 8 slots terminan sin trabarse.
- [x] 6.3. `pnpm test` verde con los tests nuevos. (122/122)

## TASK-007 (REQ-001, REQ-002, REQ-003, REQ-004) — QA local y online

- [x] 7.1. QA local `?track=neon-docks` y `?track=hops-hills` con `?bots=7`: 3 vueltas (los bots terminan en simulación), ramps y power-ups presentes, vueltas/checkpoints contadas, sin freeze ni errores de consola al cargar. (screenshots en .impeccable/qa-phase10-*.png)
- [ ] 7.2. QA online: crear sala desde el lobby con pista `neon-docks` y con `hops-hills`; verificar label en la sala, race record con el `trackId` correcto, `race_states` publicando sin errores de validación y resultado con podio. (bloqueado por TASK-002.1; además el hardening de CORS ya no permite localhost contra PB, correr sobre producción tras deploy)
- [ ] 7.3. Registrar la evidencia (screenshots + log de la batería) en `.impeccable/`. (parcial: screenshots y rooms-list; falta log completo de la batería)
