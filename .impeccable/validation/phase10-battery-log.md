# Batería Phase 10 — 2027-01-01 (sesión implementación)

Ambiente: Windows local, pnpm, Node. Rama `main` (sin commits; trabajo en working tree).

## Comandos y resultados reales

| Comando                     | Resultado                                     | Salida clave                                                           |
| --------------------------- | --------------------------------------------- | ---------------------------------------------------------------------- |
| `pnpm typecheck`            | PASS (exit 0)                                 | tsc --noEmit sin errores                                               |
| `pnpm lint` (oxlint)        | PASS (exit 0)                                 | sin warnings ni errores                                                |
| `pnpm format:check` (oxfmt) | PASS (exit 0)                                 | 113 files, formato correcto                                            |
| `pnpm test` (vitest run)    | PASS (exit 0)                                 | 11 test files, 122 tests, ~9s                                          |
| `pnpm build` (waku build)   | PASS (exit 0; warning conocido de chunk size) | race-scene chunk 7,958.58 kB gzip 1,422.09 kB (deuda conocida Phase 9) |

## Cobertura de tests nueva (Phase 10)

- `src/game/track.test.ts`: invariantes de geometría para `NEON_DOCKS` y `HOPS_HILLS` (route cerrada, gates sobre la línea, asfalto cubre la route, spawns/pickups/ramps sobre asfalto, props fuera del asfalto), grilla de 8, checkpoints ordenados, temas con texturas propias, contrato `TRACK_IDS`/`getTrack`/`isTrackId`/`SELECTABLE_TRACK_IDS`.
- `src/lib/pb.test.ts`: `trackIdSchema` acepta los 4 ids y cae a `grand-circuit` con unknown/undefined/""; `roomSchema` parsea con trackId elegido, sin trackId (legacy) y con trackId desconocido; `raceSchema` ídem.
- `src/game/bot-driver.test.ts`: en `neon-docks` y `hops-hills` un bot completa 3 vueltas con >85% del recorrido sobre asfalto y los 8 slots de la grilla terminan sin trabarse.

## QA manual con Chrome DevTools (screenshots en .impeccable/)

- `/race/local?track=neon-docks&bots=7` (desktop 1440x900): carga sin freeze, sin errores de consola (solo logs de vite/Phaser), HUD `Neon Docks` con acento magenta, piso con reflejos neón cian/magenta y skyline nocturno, arco META y grilla de 8. Screenshot: `qa-phase10-neon-docks-desktop.png`.
- `/race/local?track=hops-hills&bots=7` (desktop): HUD `Hops Hills` con acento verde, piso de lúpulo y cielo atardecer. Sin errores de consola. Screenshot: `qa-phase10-hops-hills-desktop.png`.
- Móvil 390x844 (`hops-hills`): HUD compacto correcto, sin freeze. Screenshot: `qa-phase10-hops-hills-mobile.png`.
- `pnpm build` genera los chunks esperados (ver arriba).

## QA online (parcial, previo a la migración `rooms.trackId`)

- Usuario de prueba `qa-phase10@beertruckrace.dev` creado y verificado vía email (link obtenido del log de envío de Nightmail, `getEmailContent`).
- Lobby autenticado muestra el selector con las 3 pistas (`grand-circuit`, `neon-docks`, `hops-hills`) y crea salas con `POST /rooms` 200 incluyendo `trackId` en el body (`QA Neon` → neon-docks, `QA Hops` → hops-hills; reqid 2632).
- PB aún no tiene el campo: los GET de rooms no devuelven `trackId` y la sala cae al fallback `Grand Circuit` (esperado hasta la migración TASK-002.1).
- Carrera online arrancada con bots (race `5a366985iaczz55`): `race_states` publica con PATCH 200 continuo; los 400 intermitentes son `player_names` duplicado (registro ya existente, no relacionado con esta fase).
- Salas de prueba cerradas (`status: closed` vía PATCH 200).

## Notas de entorno

- El hardening de PB (otro agente) dejó CORS con origen único `https://beercarrace.gatorojolab.com`: `localhost:3000` ya no puede llamar a PB. El QA online restante (TASK-007.2) debe correr sobre producción tras `pnpm deploy:full` de Ariel.
- Dev server local se dejó corriendo (pnpm dev, puerto 3000) durante la sesión.
