# Handoff

## Metadata

- Updated (UTC): 2026-12-29 23:12
- Author: sdd-dl orchestrator (OpenCode), sesión con Ariel
- Project directory: C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\beer-truck-race
- Git branch / HEAD: main / 854e371
- Status: WAITING_APPROVAL (spec de Phase 3 lista para aprobar)

## Original objective

Juego de carreras multijugador estilo Mario Kart con temática cervecera (camiones repartidores, power-ups de lúpulo/malta), **en 3D**, con Phaser + Zustand + Waku + oxlint/oxfmt, backend PocketBase en la VPS propia (agente vps-windows), frontend en Netlify, mobile + desktop, imágenes con nano banana, flujo SDD completo.

## Current state

Flujo SDD. Constitución en `specs/constitution/` con roadmap de 7 fases.

- **Phase 1 — Scaffold**: `merged` (spec `specs/2026-12-29-phase1-scaffold/`). Waku 1.0.0-rc.8 + TS strict + pnpm; demo 3D con World3D de Phaser 4.3 (camión cervecero, cámara persecutora, pickups); Zustand; oxlint/oxfmt; Vitest; deploy a Netlify.
- **Phase 2 — PocketBase**: `merged` (spec `specs/2026-12-29-phase2-pocketbase/`, 7/7 VAL PASS). Instancia `pb-beer-race` en la VPS (puerto 8094, usuario compartido `pocketbase`, drop-in de CORS con origins reales), 6 colecciones con reglas verificadas, superusuario de operación (credenciales root:600 en la VPS, nunca en el repo), backups con timer diario + restic a B2, frontend con login/registro/logout persistente y realtime demo verificado (267 ms entre dos navegadores).
- **Phase 3 — Lobby**: spec escrita en `specs/2026-12-29-phase3-lobby/`, estado `specifying`, 0 BLOCKING, traceabilidad limpia. **Falta: aprobación de Ariel** (scope: lobby con lista/crear/unirse por código/salir, sala de espera realtime con ready toggle y Start/Close del host, campo `code` en rooms).

Producción: frontend https://beercarrace.gatorojolab.com (Netlify, CNAME proxied en Cloudflare) · API https://pb-beer-race.gatorojolab.com (A record DNS-only, Caddy TLS).

## Decisions and constraints

- El juego es **3D**: World3D de Phaser 4.3 (WebGL). Cambio aplicado en Phase 1 por pedido de Ariel.
- Instancia PB se llama **pb-beer-race** (Ariel). Frontend en **beercarrace.gatorojolab.com** (Ariel).
- **Phase 7** de polish de UI dedicada al final, con la skill `impeccable` + arte nano banana (decisión de Ariel; NO exigir polish en fases 3-6).
- Auth email+password obligatoria; online 2-8 jugadores + bots; PocketBase realtime (tick ~12 Hz en Phase 5 con interpolación).
- Reglas PB: los bots NO se simulan en Phase 3 (`botsFill` solo reserva intención; relleno real en Phase 5).
- Deploys: `pnpm deploy:netlify` (audit+test+lint+format+typecheck+build+deploy). Requiere `.env` con `NETLIFY_SITE_ID` y `VITE_POCKETBASE_URL` (creado por Ariel; no está commiteado).
- Commits convencionales sin atribución de IA. pnpm, nunca npm/yarn.
- En subagentes de este entorno el shell a veces da "Permission denied: shell" y `bash` resuelve a WSL sin node: usar `cmd /c "..."` o Node para scripts. Por eso `scripts/deploy-netlify.mjs` es Node, no bash.

## Changes made

### Files

- `src/lib/pb.ts`: cliente PocketBase + 6 schemas zod (URL por `VITE_POCKETBASE_URL` con fallback a la instancia productiva).
- `src/stores/use-auth-store.ts` (+ tests): login/register/logout/refresh con sesión persistente.
- `src/pages/login.tsx` + `src/components/login-form.tsx`: auth UI (la página NO puede tener 'use client' junto a `getConfig`).
- `src/components/site-header.tsx`: header global con usuario/logout + `refresh()` al montar (rehidrata sesión).
- `src/components/realtime-demo.tsx`: panel de salas con subscribe zod-validado (será reemplazado por el lobby real de Phase 3).
- `src/game/demo-scene.ts`, `src/components/game-canvas.tsx`: demo 3D (import dinámico de Phaser, client-only).
- `scripts/deploy-netlify.mjs`: pipeline de deploy (Node puro).
- `specs/2026-12-29-phase3-lobby/`: spec de Phase 3 completa (requirements/plan/validation/state).
- `CHANGELOG.md`, `specs/constitution/roadmap.md` (Phases 1-2 checked, Phase 7 agregada), specs de fases 1-2 cerradas.

### Environment or external systems

- **VPS (gatorojo-vps por SSH)**: instancia `pocketbase@pb-beer-race` activa (127.0.0.1:8094), Caddy block en `/etc/caddy/Caddyfile` para pb-beer-race.gatorojolab.com (admin 410, headers de seguridad, XFF overwrite), superusuario ops (credenciales en `/etc/pocketbase/pb-beer-race/admin-credentials`, root:600), `superuserIPs` = túnel solo, trustedProxy configurado, `pb-backup@pb-beer-race.timer` diario activo, primer backup cifrado generado. Admin helpers: `sudo pb-admin-vps pb-beer-race <METHOD> <PATH> [JSON|@file]`.
- **Cloudflare (zona gatorojolab.com, id cefd55631c75cb59d962a46f23ea33ad)**: CNAME `beercarrace` → beer-truck-race.netlify.app (proxied); A `pb-beer-race` → 68.168.30.189 (DNS-only).
- **Netlify (site id 97e5d03a-9b9f-41d9-8593-1d2d39a67171)**: custom_domain beercarrace.gatorojolab.com; env var `VITE_POCKETBASE_URL` en production y deploy-preview. Deploy actual: 6b343a0bd2a5ae1ec726c083.
- **Local**: `.env` (creado por Ariel) con `VITE_POCKETBASE_URL` y `NETLIFY_SITE_ID`; `.env.example` commiteado.

## Verification

| Check                                                           | Result | Evidence                                                                                               |
| --------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------ |
| `pnpm typecheck` / `lint` / `format:check` / `test`             | PASS   | 7/7 tests; corrió dentro de `pnpm deploy:netlify` (2026-12-29)                                         |
| `https://pb-beer-race.gatorojolab.com/api/health`               | PASS   | 200 `{"code":200}`; servicio active, solo 127.0.0.1:8094                                               |
| Reglas PB (cross-user, unique index, fail-closed)               | PASS   | 9 casos curl verificados en validation.md de Phase 2; datos de prueba borrados                         |
| Realtime 2 navegadores                                          | PASS   | 267 ms create→render; reconexión offline/online sin duplicados (2 salas PB = 2 en UI)                  |
| Auth en producción                                              | PASS   | Registro "Prod Tester" + sesión + sala creada en beercarrace.gatorojolab.com; datos de prueba borrados |
| `node C:/Users/arieg/.config/opencode/sdd-dl/scripts/status.js` | PASS   | Phase 2 merged; Phase 3 specifying, 0 BLOCKING                                                         |
| `node C:/Users/arieg/.config/opencode/sdd-dl/scripts/trace.js`  | PASS   | Matriz Phase 3 sin gaps                                                                                |

## Next steps

1. **Pedir aprobación de la spec de Phase 3 a Ariel** (`specs/2026-12-29-phase3-lobby/`): al aprobar, registrar en "Decisiones aprobadas" de state.md y pasar a `state: approved`.
2. Implementar TASK-001: PATCH de colección `rooms` en la VPS (agregar campo `code` 6 chars + índice único) vía `ssh gatorojo-vps "sudo pb-admin-vps pb-beer-race PATCH /api/collections/rooms @/tmp/x.json"` (usar formato `fields` de PB 0.43, con autodate ya existentes; ver script de referencia en `specs/2026-12-29-phase2-pocketbase/`).
3. TASK-002/003: páginas `/lobby` y `/lobby/room/[id]` (segment route de Waku con `PageProps<'/lobby/room/[id]'>`), store de lobby, helper `generateRoomCode`.
4. Validación: `pnpm test`, walkthrough 2 navegadores (JOIN/LEAVE < 1 s), deploy productivo; luego changelog + merge.
5. Pendiente menor (deuda): favicon 404; chunk de Phaser 1.4 MB gzip (code-split fino); sin CI.

## Risks and blockers

- **Ninguno bloqueante.** El sandbox local bloquea escribir `.env` (lo crea Ariel a mano) y a veces comandos con pipes en subagentes (usar `cmd /c`).
- Nota: PB 0.43 hace fail-closed con 200+lista vacía cuando una regla de list falla (no 400 clásico); no es fuga de datos, solo confunde al testear.
- `bash` en este Windows resuelve a WSL sin node: los scripts repo deben ser Node (.mjs) o correrse con cmd/PowerShell.

## Resume checklist

1. Leer este handoff y `specs/2026-12-29-phase3-lobby/` (state.md dice `specifying`).
2. `git status --porcelain` + `node C:/Users/arieg/.config/opencode/sdd-dl/scripts/status.js` para confirmar el estado.
3. Confirmar con Ariel la aprobación de la spec de Phase 3 antes de implementar.
4. Arrancar por TASK-001 (campo `code` en rooms en la VPS).

## References

- Spec activa: `specs/2026-12-29-phase3-lobby/`
- Specs cerradas: `specs/2026-12-29-phase1-scaffold/`, `specs/2026-12-29-phase2-pocketbase/` (validation.md tiene toda la evidencia)
- Constitución: `specs/constitution/` (mission, tech-stack, roadmap de 7 fases)
- Skill Phaser 4: cargar `phaser4-core` + `world3d` antes de tocar la escena 3D
- Deploy: `pnpm deploy:netlify` · Dev: `pnpm dev` (puerto 3000; CORS de PB ya lo permite)
