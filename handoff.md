# Handoff

## Metadata

- Updated (UTC): 2026-12-30 21:45
- Author: sdd-dl orchestrator (OpenCode), sesión con Ariel
- Project directory: C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\beer-truck-race
- Git branch / HEAD: main / 2f1ddd0
- Status: COMPLETE (fases 1-3 merged) — próxima: Phase 4

## Original objective

Juego de carreras multijugador estilo Mario Kart con temática cervecera (camiones repartidores, power-ups de lúpulo/malta), **en 3D**, con Phaser + Zustand + Waku + oxlint/oxfmt, backend PocketBase en la VPS propia (agente vps-windows), frontend en Netlify, mobile + desktop, imágenes con nano banana, flujo SDD completo.

## Current state

Flujo SDD. Constitución en `specs/constitution/` con roadmap de 7 fases.

- **Phase 1 — Scaffold**: `merged` (specs/2026-12-29-phase1-scaffold). Waku 1.0.0-rc.8 + TS strict + pnpm; demo 3D World3D de Phaser 4.3; oxlint/oxfmt; Vitest; deploy Netlify.
- **Phase 2 — PocketBase**: `merged` (specs/2026-12-29-phase2-pocketbase, 7/7 VAL PASS). Instancia pb-beer-race (VPS, puerto 8094), 6 colecciones con reglas, auth persistente, realtime demo (267 ms).
- **Phase 3 — Lobby**: `merged` (specs/2026-12-29-phase3-lobby, 5/5 VAL PASS). Lobby realtime, crear sala con código de 6 chars (índice único en rooms), join por código con errores claros, sala de espera con seats/ready toggle (675 ms), Start race del host (crea `races` pending y status=started). Colección pública `player_names` para nombres entre jugadores. Deploy productivo verificado.
- **Phase 4 — Carrera core (3D)**: SIGUIENTE. Aún sin spec.
- **Phase 7** de polish (skill impeccable + nano banana) al final, decisión de Ariel.

Producción: frontend https://beercarrace.gatorojolab.com (Netlify deploy 6b3577a2d80b732e5d7e5c7c) · API https://pb-beer-race.gatorojolab.com.

## Decisions and constraints

- El juego es **3D** (World3D de Phaser 4, WebGL). CORS de PB permite solo beercarrace.gatorojolab.com + localhost:3000/3001.
- Instancia PB: **pb-beer-race**. Frontend: **beercarrace.gatorojolab.com**.
- Auth email+password obligatoria. Online 2-8 jugadores + bots (relleno de bots del item "Matchmaking" de Phase 3 llega en **Phase 5**).
- **Phase 7** de polish con skill `impeccable` + arte nano banana (NO exigir polish en fases intermedias).
- Deploys: `pnpm deploy:netlify` (audit+test+lint+format+typecheck+build+deploy). Requiere `.env` con `NETLIFY_SITE_ID` y `VITE_POCKETBASE_URL` (creado por Ariel, gitignored).
- Commits convencionales sin atribución IA. pnpm solo. En este Windows: `bash` resuelve a WSL sin node (scripts en Node .mjs); subagentes con shell a veces denegado (usar `cmd /c "..."`); sandbox bloquea crear `.env` con el write tool.
- Reglas PB vigentes: rooms (owner-only write, status open), room_players (self-only, unique room+user), races (owner via room.owner), race_results (self), player_stats (self, list público), player_names (list/view público, self write — id = user id). users viewRule solo permite ver el propio registro (por eso existe player_names).

## Changes made (esta sesión, Phase 3)

### Files

- `src/lib/room-code.ts` (+ tests): códigos de 6 chars sin ambigüedads (0/O/1/I/L fuera) + normalización.
- `src/stores/use-lobby-store.ts`: loadRooms/createRoom (con code)/joinByCode/joinRoom/leaveRoom + upsertLocal para realtime.
- `src/components/lobby-page.tsx`: página del lobby con subscribe a rooms (zod), crear, join por código, lista live. Fix de hydration: shell neutro hasta mount (auth es client-side).
- `src/components/room-page.tsx`: sala de espera: getOne room, join si falta, subscribes a room_players (filtrado por room, zod) y rooms por id, ready toggle, host Start/Close, leave cierra sala si host. Nombres resueltos por `player_names` con cache por effect.
- `src/pages/lobby.tsx` y `src/pages/lobby/room/[id].tsx` (render: "dynamic" — obligatorio para segment routes sin staticPaths en Waku rc.8).
- `src/stores/use-auth-store.ts`: sync de `player_names` en login/register/refresh (best-effort).
- `src/lib/pb.ts`: roomSchema con `code`.
- `src/pages.gen.ts`: regenerado con `pnpm exec waku router typegen` (comando nuevo necesario al agregar rutas).
- CHANGELOG.md, roadmap.md (Phase 3 ítems 1 y 3 checked; bots → Phase 5), specs de la fase cerradas con evidencia.

### Environment or external systems

- **VPS (gatorojo-vps)**: colección `rooms` PATCHed (campo `code` 6 chars + índice único parcial `idx_rooms_code WHERE code != ''`); colección `player_names` creada (list/view público, create/update/delete self) y seed de usuarios existentes. Todo lo demás de Phase 2 igual.
- **Netlify**: deploy productivo 6b3577a2d80b732e5d7e5c7c con el pipeline completo verde.
- Datos de prueba de todas las verificaciones borrados (users/rooms/room_players/races/player_names en 0).

## Verification

| Check                                       | Result | Evidence                                                                                                                                                                                               |
| ------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| pnpm typecheck / lint / format:check / test | PASS   | 11 tests (room-code 4, game 3, auth 4); pipeline completo corrió en deploy:netlify (2026-12-30)                                                                                                        |
| Campo code + índice único en rooms          | PASS   | GET /api/collections/rooms muestra code e idx_rooms_code; 3 salas con codes distintos convivieron (RNT5A8, PAVB3V, FKHKQ9)                                                                             |
| Lobby: crear/join por código/errores        | PASS   | Herrera creó "Cerveceria Central" (código visible en sala); Morita entró por PAVB3V; ZZZZ99 → "Room not found or not open"; sala de 2 llena → "Room is full" a García; sin salida del lobby en errores |
| Sala: JOIN/LEAVE realtime + ready + start   | PASS   | JOIN de Morita visible en 675 ms (MutationObserver); ready propagado; Start race → rooms.status=started + races (track=brewery-yard, pending) verificado por API; sala started desaparece del lobby    |
| Deploy productivo lobby                     | PASS   | Registro Prod Lobby → sesión → /lobby → sala creada código E8CRF4, host dentro; datos de prueba borrados                                                                                               |
| status.js / trace.js                        | PASS   | Phase 3 merged, 5/5 VAL PASS, 15/15 tasks, trace sin gaps                                                                                                                                              |

## Next steps

1. **Phase 4 — Carrera core (3D)**: escribir spec (`specs/2026-12-30-phase4-race/`): escena de carrera World3D con pista (plano + paredes), controles WASD/flechas + touch, cámara persecutora, checkpoints + 3 vueltas, HUD React (posición, vuelta, minimap, power-up) vía Zustand, y carrera offline vs bots placeholder jugable end-to-end.
2. Antes de escribir código de la escena: cargar skills `phaser4-core`, `world3d`, `game-setup-and-config`, `scale-and-responsive` (están en .agents/skills del proyecto).
3. La escena de la carrera reemplaza/complementa `src/game/demo-scene.ts` (la demo actual es el punto de partida del camión).
4. Al cerrar la fase: changelog (`node ~/.config/opencode/sdd-dl/scripts/changelog.js --base <commit>`) y merge como en las fases previas.
5. Deuda menor: favicon 404 (cosmético), chunk de Phaser 1.4 MB gzip (code-split fino), sin CI.

## Risks and blockers

- Ninguno bloqueante. Gotchas conocidos: PB 0.43 fail-closed (200 + lista vacía); Waku exige `render: 'dynamic'` en segment routes sin staticPaths; correr `waku router typegen` al agregar páginas; PowerShell rompe paths con corchetes (usar -LiteralPath o [System.IO.File]); el sandbox no deja crear/editar `.env` con write tool.

## Resume checklist

1. Leer este handoff y `specs/constitution/roadmap.md` (Phase 4 pendiente).
2. `git status --porcelain` + `node C:/Users/arieg/.config/opencode/sdd-dl/scripts/status.js` (debe decir: sin feature activa, iniciar siguiente fase).
3. Escribir la spec de Phase 4, clarification gate, aprobación de Ariel, implementar.

## References

- Specs cerradas: `specs/2026-12-29-phase{1,2,3}-*/` (validation.md tiene la evidencia completa)
- Constitución: `specs/constitution/` (mission, tech-stack, roadmap 7 fases)
- Skills Phaser 4 (en .agents/skills del proyecto): phaser4-core, world3d, game-setup-and-config, scale-and-responsive
- Deploy: `pnpm deploy:netlify` · Dev: `pnpm dev` (puerto 3000; CORS de PB ya lo permite) · Typegen: `pnpm exec waku router typegen`
- Admin PB por SSH: `ssh gatorojo-vps "sudo pb-admin-vps pb-beer-race <METHOD> <PATH> [JSON|@file]"`
