# Handoff

## Metadata

- Updated (UTC): 2026-12-30 23:35
- Author: sdd-dl orchestrator (OpenCode), sesión con Ariel
- Project directory: C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\beer-truck-race
- Git branch / HEAD: main / a9fc01d (pusheado a origin)
- Status: COMPLETE (fases 1-5 merged) — próxima: Phase 6

## Original objective

Juego de carreras multijugador estilo Mario Kart con temática cervecera (camiones repartidores, power-ups de lúpulo/malta), **en 3D**, con Phaser + Zustand + Waku + oxlint/oxfmt, backend PocketBase en la VPS propia (agente vps-windows), frontend en Netlify, mobile + desktop, imágenes con nano banana, flujo SDD completo.

## Current state

Flujo SDD. Constitución en `specs/constitution/` con roadmap de 7 fases. **5 fases merged.**

- **Phase 1 — Scaffold**: `merged`. Waku + TS + pnpm; demo 3D; oxlint/oxfmt; Vitest; deploy Netlify.
- **Phase 2 — PocketBase**: `merged` (7/7 VAL). Instancia pb-beer-race (VPS, :8094), 6 colecciones con reglas, auth persistente, realtime (267 ms).
- **Phase 3 — Lobby**: `merged` (5/5 VAL). Lobby realtime, códigos de 6 chars, join por código, sala de espera con seats/ready, Start race, `player_names` pública.
- **Phase 4 — Carrera core 3D**: `merged` (5/5 VAL, 26 tests). RaceScene World3D con física testeable, vueltas anti-cheat, HUD 10 Hz, flujo sala→carrera→resultados→sala cerrada.
- **Phase 5 — Sync online + bots**: `merged` (5/5 VAL, 38 tests). `race_states` (12 Hz self-write, índice único race+user), interpolación 100 ms + snap, desconexiones con fade, bots deterministas client-side (misma truck-physics + IA checkpoints con semilla `races.botSeed`), ranking real en vivo, race_results reales, player_stats, podio completo, timeout 10 min. Carrera 2 humanos + 6 bots verificada end-to-end.
- **Phase 6 — Power-ups + records**: SIGUIENTE. Sin spec. (Lúpulo turbo, Malta escudo, Agua spray, Levadura aplasta; arte con nano banana; results/stats ya tienen base de Phase 5.)
- **Phase 7** polish (impeccable + nano banana).

Producción: https://beercarrace.gatorojolab.com (deploy 6b3593976e23b960dc4a1ff5) · API https://pb-beer-race.gatorojolab.com · Repo: https://github.com/Ariel-GonzAguer/beer-truck-race (main pusheado).

## Decisions and constraints

- El juego es **3D** (World3D de Phaser 4, WebGL). CORS de PB: solo beercarrace.gatorojolab.com + localhost:3000.
- Instancia PB: **pb-beer-race**. Frontend: **beercarrace.gatorojolab.com**.
- Auth email+password obligatoria. Multiplayer best-effort no autoritativo; **bots deterministas client-side** (decisión de Ariel, cero escritura de bots).
- **Phase 7** de polish con skill `impeccable` + arte nano banana (NO exigir polish en fases intermedias).
- Deploys: `pnpm deploy:netlify`. Requiere `.env` con `NETLIFY_SITE_ID` y `VITE_POCKETBASE_URL` (gitignored; el sandbox bloquea editarlo con write).
- Commits convencionales sin atribución IA. pnpm solo. `bash` = WSL sin node. Subagentes con shell a veces denegado (usar `cmd /c`).
- **Gotcha crítico PB**: campos number required tratan 0 como blank (race_states: x/z/heading/speed/checkpointIndex no-required). **autoCancellation(false)** en el SDK (publish 12 Hz). Ids de records max 15 chars (no usar ids compuestos).
- Reglas PB vigentes: rooms (owner write, cerrar started ok), room_players (self, unique room+user), races (owner), race_results (self, unique race+user), player_stats (self), player_names (lectura pública, self write), race_states (list/view auth, create/update/delete self).

## Changes made (Phase 5)

### Files

- `src/game/bot-driver.ts` (+ tests): IA determinista de bots (mulberry32, seguimiento de checkpoints con steer proporcional + offset de carril, throttle según velocidad objetivo).
- `src/game/remote-truck.ts`: buffer de samples con interpolación (100 ms), snap anti-teleport (> 3 u), detección de desconexión (5 s).
- `src/game/race-ranking.ts` (+ tests): ranking real (finished/lap/checkpoint/distancia).
- `src/game/race-session.ts`: puente React → Phaser (setRaceSession/takeRaceSession).
- `src/game/race-scene.ts`: modo online completo (publish 12 Hz con upsert, subscribe con zod, meshes remotos azules, bots deterministas, ranking integrado, finish con resultados/stats, closeRace).
- `src/stores/use-race-store.ts`: + ranking (RaceRankView[]).
- `src/components/race-hud.tsx`: podio completo en resultados (humanos + bots, DNF).
- `src/components/race-body.tsx`/`race-canvas.tsx`: cargan raceId/botSeed/botCount y siembran la sesión.
- `src/components/room-page.tsx`: Start race escribe botSeed + botCount (relleno hasta maxPlayers con botsFill).
- VPS: colección `race_states` creada (índice único race+user), `races` +botSeed +botCount.
- CHANGELOG, roadmap (Phase 5 completa), specs cerradas con evidencia.

### Environment or external systems

- Netlify deploy 6b3593976e23b960dc4a1ff5 (pipeline verde).
- VPS: race_states + campos nuevos en races. Datos de prueba de TODAS las fases borrados (users/rooms/races/states/results/stats en 0).
- GitHub: origin configurado, main pusheado (a9fc01d).

## Verification

| Check                                       | Result | Evidence                                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| pnpm typecheck / lint / format:check / test | PASS   | 38 tests (bot-driver 9, race-ranking 3, truck-physics 8, lap-tracker 7, room-code 4, game 3, auth 4); pipeline corrió en deploy:netlify                                                                                                                                                                                              |
| Determinismo de bots                        | PASS   | Misma semilla → trayectoria idéntica tras 60 s (1e-6); terminan 3 vueltas < 8 min; dentro de bounds; mulberry32 determinista                                                                                                                                                                                                         |
| Ranking por unidad                          | PASS   | finished/lap/checkpoint/distancia + positionOf (3 tests)                                                                                                                                                                                                                                                                             |
| Carrera online 2H+6B                        | PASS   | rooms.started + races(botSeed=965452, botCount=6) por API; ambos navegadores en /race/c9pk7ouqt1wzd8l; race_states publicados (2 rows, x refleja movimiento); Morita veía el camión azul de Herrera interpolado (screenshot p5-online-race.png); ranking en vivo con 6 bots + You + Herrera; Bot 6 terminó (F); desconexión con fade |
| Resultados y cierre                         | PASS   | race_results (Morita pos 7, time 600000 = timeout), player_stats (races=1); prod: registro + sala + Start deshabilitado con 1 jugador                                                                                                                                                                                                |
| Deploy prod                                 | PASS   | beercarrace.gatorojolab.com con la app completa (deploy 6b3593976e23b960dc4a1ff5)                                                                                                                                                                                                                                                    |
| status.js / trace.js                        | PASS   | Phase 5 merged, 5/5 VAL PASS, 16/16 tasks, 7/7 checks, trace sin gaps                                                                                                                                                                                                                                                                |

## Next steps

1. **Phase 6 — Power-ups cerveceros y records**: spec en `specs/YYYY-MM-DD-phase6-powerups/`. Power-ups: Lúpulo (turbo), Malta (escudo), Agua (spray frena rivales), Levadura (crece y aplasta) — sprites con nano banana. La base de results/stats ya existe (Phase 5). Pantalla de perfil con stats.
2. Generar los sprites de power-ups con la tool `generate_image` (nano banana) y guardarlos en `public/sprites/`.
3. Slot de power-up del HUD ya existe (Phase 4): solo conectar la lógica de pickup/efecto.
4. Deuda menor: favicon 404, chunk Phaser 1.4 MB gzip, sin CI, debug logs `[race-input]`/`[race-publish]` en race-scene (quitar en Phase 7).

## Risks and blockers

- Ninguno bloqueante. Gotchas: PB number required trata 0 como blank; autoCancellation(false) obligatorio para publishes de alta frecuencia; ids PB max 15 chars; World3D FollowControl roba pointer input; eventos sintéticos solo responden a MouseEvent; segment routes exigen render dynamic + typegen; PowerShell rompe corchetes (usar [System.IO.File]/-LiteralPath); Set-Content UTF8 agrega BOM que rompe el frontmatter de state.md.

## Resume checklist

1. Leer este handoff y `specs/constitution/roadmap.md` (Phase 6 pendiente).
2. `git status --porcelain` + `node C:/Users/arieg/.config/opencode/sdd-dl/scripts/status.js`.
3. Generar sprites con nano banana, escribir spec de Phase 6, clarification gate, aprobación, implementar.

## References

- Specs cerradas: `specs/2026-12-29-phase{1,2,3}-*/`, `specs/2026-12-30-phase{4,5}-*/` (validation.md con evidencia)
- Constitución: `specs/constitution/`
- Skills Phaser 4 (.agents/skills del proyecto): phaser4-core, world3d, sprites-and-images, loading-assets
- Admin PB: `ssh gatorojo-vps "sudo pb-admin-vps pb-beer-race <METHOD> <PATH> [JSON|@file]"`
- Deploy: `pnpm deploy:netlify` · Dev: `pnpm dev` · Typegen: `pnpm exec waku router typegen`
