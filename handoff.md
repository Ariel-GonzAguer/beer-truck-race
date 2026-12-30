# Handoff

## Metadata

- Updated (UTC): 2026-12-30 22:35
- Author: sdd-dl orchestrator (OpenCode), sesión con Ariel
- Project directory: C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\beer-truck-race
- Git branch / HEAD: main / b2ee58c (+ commit docs pendiente del cierre)
- Status: COMPLETE (fases 1-4 merged) — próxima: Phase 5

## Original objective

Juego de carreras multijugador estilo Mario Kart con temática cervecera (camiones repartidores, power-ups de lúpulo/malta), **en 3D**, con Phaser + Zustand + Waku + oxlint/oxfmt, backend PocketBase en la VPS propia (agente vps-windows), frontend en Netlify, mobile + desktop, imágenes con nano banana, flujo SDD completo.

## Current state

Flujo SDD. Constitución en `specs/constitution/` con roadmap de 7 fases.

- **Phase 1 — Scaffold**: `merged`. Waku + TS + pnpm; demo 3D; oxlint/oxfmt; Vitest; deploy Netlify.
- **Phase 2 — PocketBase**: `merged` (7/7 VAL). Instancia pb-beer-race (VPS, :8094), 6 colecciones con reglas, auth persistente, realtime (267 ms).
- **Phase 3 — Lobby**: `merged` (5/5 VAL). Lobby realtime, códigos de 6 chars, join por código, sala de espera con seats/ready, Start race, `player_names` pública.
- **Phase 4 — Carrera core 3D**: `merged` (5/5 VAL, 26/26 tests). RaceScene World3D: circuito brewery-yard (muros, obstáculos, checkpoints cónicos), camión con física propia testeable, 3 bots placeholder en parrilla, cámara persecutora manual (lerp), 3 vueltas con anti-cheat, HUD a 10 Hz (vuelta/tiempo/pos/minimap/slot power-up), resultados locales, flujo sala→carrera→resultados→sala cerrada. Deploy prod verificado (el camión acelera en beercarrace.gatorojolab.com).
- **Phase 5 — Sync online + bots autoritativos**: SIGUIENTE. Sin spec.
- **Phase 6** power-ups + records, **Phase 7** polish (impeccable + nano banana).

Producción: https://beercarrace.gatorojolab.com (deploy 6b3583c36fb2e064ac4a78d0) · API https://pb-beer-race.gatorojolab.com.

## Decisions and constraints

- El juego es **3D** (World3D de Phaser 4, WebGL). CORS de PB: solo beercarrace.gatorojolab.com + localhost:3000/3001.
- Instancia PB: **pb-beer-race**. Frontend: **beercarrace.gatorojolab.com**.
- Auth email+password obligatoria. Online 2-8 jugadores; bots autoritativos en **Phase 5** (server-side, hook o cron en VPS escribiendo estados ~12 Hz con interpolación client).
- **Phase 7** de polish con skill `impeccable` + arte nano banana (NO exigir polish en fases intermedias).
- Deploys: `pnpm deploy:netlify`. Requiere `.env` con `NETLIFY_SITE_ID` y `VITE_POCKETBASE_URL` (creado por Ariel, gitignored; el sandbox bloquea editarlo).
- Commits convencionales sin atribución IA. pnpm solo. `bash` = WSL sin node (scripts repo en Node). Subagentes con shell a veces denegado (usar `cmd /c`).
- Reglas PB vigentes: rooms (owner write; update permite cerrar started con body.status=closed), room_players (self, unique room+user), races (owner via room.owner), race_results (self), player_stats (self, list público), player_names (público lectura, self write). users viewRule solo propio registro.

## Changes made (Phase 4)

### Files

- `src/game/track.ts`: track declarativo brewery-yard (bounds, obstáculos AABB, checkpoints, spawn heading PI/2 hacia el este, botSpawns) + circleVsAabb/atCheckpoint helpers.
- `src/game/truck-physics.ts` (+ tests): física arcade del camión (accel 14, max 18, reverse -6, brake 22, fricción, giro dependiente de velocidad, colisión círculo-AABB con push-out y damp 0.3, radius 1.2).
- `src/game/lap-tracker.ts` (+ tests): checkpoints en orden obligatorio, vuelta al completar 3, finish a las 3 vueltas, radius 6.
- `src/game/truck-builder.ts`: builder del camión 3D extraído de la demo (reutilizable).
- `src/game/race-scene.ts`: escena de carrera completa (mundo, muros, obstáculos, checkpoints cónicos, spawns, física en update, ruedas, cámara manual lerp, input unificado, laps, HUD 10 Hz, resultados al store).
- `src/components/race-canvas.tsx`, `race-body.tsx`, `race-hud.tsx`: canvas client-only + overlay HUD con minimap canvas 2D y slot de power-up; Back to lobby cierra la sala (botón con PATCH antes de navegar).
- `src/stores/use-race-store.ts`: HUD throttle 10 Hz + resultado.
- `src/pages/race/[raceId].tsx` (dynamic) + room-page: subscribe a rooms navega a /race/[raceId] al ver status started.
- VPS: `rooms.updateRule` extendido para cerrar salas started.
- CHANGELOG, roadmap (Phase 4 completa), specs cerradas con evidencia.

### Environment or external systems

- Netlify deploy 6b3583c36fb2e064ac4a78d0 con pipeline verde.
- VPS: updateRule de rooms modificado (owner puede cerrar started). Datos de prueba borrados (users/rooms/races/player_names en 0).

## Verification

| Check                                       | Result | Evidence                                                                                                                                                                                                              |
| ------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| pnpm typecheck / lint / format:check / test | PASS   | 26 tests (truck-physics 8, lap-tracker 7, room-code 4, game 3, auth 4); pipeline corrió en deploy:netlify                                                                                                             |
| Física por unidad                           | PASS   | Acelera/frena/reversa/giro en movimiento/no atraviesa muros/anti-stuck/bounds (8 tests)                                                                                                                               |
| Vueltas por unidad                          | PASS   | Orden obligatorio, anti-cheat, finish tras 3 vueltas (7 tests)                                                                                                                                                        |
| Escena en dev                               | PASS   | Screenshots: race-driving.png (camión girado/avanzando con bots en parrilla), race-after-drive.png (speed 19), p4-race-live.png (con sesión Herrera). Throttle sintético: speed 0→14→19→23. HUD a 10 Hz (time avanza) |
| Flujo sala→carrera→cierre                   | PASS   | Start race → rooms.started + races creado (API); ambos navegadores navegaron a /race/o43o3xrhh15kzum por realtime; Back to lobby → rooms.closed (API), tras fix de updateRule                                         |
| Producción                                  | PASS   | /race/test renderiza escena 3D y el camión acelera (Speed 12) en beercarrace.gatorojolab.com (deploy 6b3583c36fb2e064ac4a78d0)                                                                                        |
| status.js / trace.js                        | PASS   | Phase 4 merged, 5/5 VAL PASS, 15/15 tasks, 9/9 checks, trace sin gaps                                                                                                                                                 |

## Next steps

1. **Phase 5 — Sync online + bots autoritativos**: spec en `specs/YYYY-MM-DD-phase5-sync/`. Alcance según roadmap: estado de carrera sincronizado por realtime ~12 Hz con interpolación, bots simulados server-side (hook PB o cron VPS), reconciliación básica, tolerar 150 ms sin teleports, validación con 2 humanos + 6 bots.
2. Diseño técnico a decidir en la spec: quiénes escriben (host escribe estado de su camión; bots simulados por hook JS de PB o helper en VPS; broadcast via colección `race_states` o campo en `races`).
3. Considerar zod schemas nuevos para race states y rate de escritura (PB SSE aguanta 12 Hz por sala de 8).
4. Deuda menor: favicon 404, chunk Phaser 1.4 MB gzip, sin CI, debug log `[race-input]` temporal en race-scene (quitar en Phase 7).

## Risks and blockers

- Ninguno bloqueante. Gotchas: World3D createFollowControl roba el pointer input (usar cámara manual); Phaser input sintético solo responde a MouseEvent (touch real OK); segment routes exigen render dynamic + `waku router typegen`; PowerShell rompe paths con corchetes (usar [System.IO.File] y -LiteralPath); Set-Content UTF8 agrega BOM que rompe el frontmatter de state.md.

## Resume checklist

1. Leer este handoff y `specs/constitution/roadmap.md` (Phase 5 pendiente).
2. `git status --porcelain` + `node C:/Users/arieg/.config/opencode/sdd-dl/scripts/status.js`.
3. Escribir spec de Phase 5, clarification gate, aprobación de Ariel, implementar.

## References

- Specs cerradas: `specs/2026-12-29-phase{1,2,3}-*/`, `specs/2026-12-30-phase4-race/` (validation.md con evidencia)
- Constitución: `specs/constitution/`
- Skills Phaser 4 (.agents/skills del proyecto): phaser4-core, world3d, game-setup-and-config, scale-and-responsive
- Admin PB: `ssh gatorojo-vps "sudo pb-admin-vps pb-beer-race <METHOD> <PATH> [JSON|@file]"`
- Deploy: `pnpm deploy:netlify` · Dev: `pnpm dev` · Typegen: `pnpm exec waku router typegen`
