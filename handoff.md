# Handoff

## Metadata

- Updated (UTC): 2026-12-31 00:30
- Author: sdd-dl orchestrator (OpenCode), sesión con Ariel
- Project directory: C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\beer-truck-race
- Git branch / HEAD: main / f537081 (pusheado a origin)
- Status: COMPLETE (fases 1-6 merged) — queda solo Phase 7 (polish)

## Original objective

Juego de carreras multijugador estilo Mario Kart con temática cervecera (camiones repartidores, power-ups de lúpulo/malta), **en 3D**, con Phaser + Zustand + Waku + oxlint/oxfmt, backend PocketBase en la VPS propia (agente vps-windows), frontend en Netlify, mobile + desktop, imágenes con nano banana, flujo SDD completo.

## Current state

Flujo SDD. Constitución en `specs/constitution/` con roadmap de 7 fases. **6 de 7 fases merged.**

- **Phase 1 — Scaffold**: `merged`. Waku + TS + pnpm; demo 3D; oxlint/oxfmt; Vitest; deploy Netlify.
- **Phase 2 — PocketBase**: `merged` (7/7 VAL). Instancia pb-beer-race (VPS, :8094), colecciones con reglas, auth persistente, realtime (267 ms).
- **Phase 3 — Lobby**: `merged` (5/5 VAL). Lobby realtime, códigos de 6 chars, sala de espera con seats/ready, Start race, `player_names` pública.
- **Phase 4 — Carrera core 3D**: `merged` (5/5 VAL). RaceScene World3D, física testeable, vueltas anti-cheat, HUD 10 Hz, flujo sala→carrera→resultados→sala cerrada.
- **Phase 5 — Sync online + bots**: `merged` (5/5 VAL). race_states 12 Hz, interpolación, bots deterministas, ranking real, race_results/stats.
- **Phase 6 — Power-ups + records**: `merged` (5/5 VAL, 48 tests). 4 sprites nano banana en public/sprites/, pickups con respawn 10 s, efectos (turbo/escudo/spray/aplasta), slot HUD + botón táctil, módulo powerups.ts, página /profile con stats y últimas 5 carreras.
- **Phase 7 — Polish de UI**: LA ÚNICA PENDIENTE. Con skill `impeccable` + identidad cervecera completa con nano banana (paleta, tipografía, logo, arte de UI), animaciones, accesibilidad.

Producción: https://beercarrace.gatorojolab.com (deploy 6b35a178e71150320050b15c) · API https://pb-beer-race.gatorojolab.com · Repo https://github.com/Ariel-GonzAguer/beer-truck-race (main f537081).

## Decisions and constraints

- El juego es **3D** (World3D de Phaser 4, WebGL). CORS de PB: solo beercarrace.gatorojolab.com + localhost:3000.
- Instancia PB: **pb-beer-race**. Frontend: **beercarrace.gatorojolab.com**.
- Auth email+password. Bots deterministas client-side. Multiplayer best-effort.
- **Phase 7**: skill `impeccable` + nano banana. Deuda a cubrir ahí: favicon 404, chunk Phaser 1.4 MB gzip, debug logs `[race-publish]`/`[race-input]` en race-scene.ts (quitar), stepPickupsRemote muerto (quitar).
- Deploys: `pnpm deploy:netlify`. `.env` con `NETLIFY_SITE_ID` y `VITE_POCKETBASE_URL` (gitignored).
- Gotchas PB: number required trata 0 como blank; autoCancellation(false) para 12 Hz; ids max 15 chars.
- Gotchas tooling: generate_image necesita model explícito (`opencode/gemini-nano-banana-2.1`) y guarda como .jpg; status.js global filtra "resuelto" en singular (el plural "resueltos" NO matchea por \b); PowerShell rompe corchetes ([System.IO.File] + -LiteralPath); Set-Content UTF8 agrega BOM que rompe state.md.

## Changes made (Phase 6)

### Files

- `public/sprites/powerup-{lupulo,malta,agua,levadura}.jpg`: sprites nano banana consistentes (top-down, outline, fondo verde).
- `src/game/powerups.ts` (+ 10 tests): definiciones (duraciones, hint), pickup/isActive/tickSlot, speedMultiplier/hasShield/isGrown, inSprayCone (geometría corregida por el test).
- `src/game/truck-physics.ts`: StepOptions con maxSpeedMultiplier (turbo).
- `src/game/race-scene.ts`: pickups con billboards + carga async de texturas + respawn, slot único, efectos (turbo/escudo/spray con tint azul/aplastar), Espacio + evento btr-use-powerup del botón HUD.
- `src/components/race-hud.tsx`: slot con sprite del power-up activo + botón táctil redondo bottom-right (mobile).
- `src/components/profile-page.tsx` + `src/pages/profile.tsx`: perfil con stats y últimas 5 carreras.
- `src/components/site-header.tsx`: nombre del jugador como link a /profile.
- CHANGELOG, roadmap (Phase 6 completa), specs cerradas con evidencia.

### Environment or external systems

- Netlify deploy 6b35a178e71150320050b15c. VPS sin cambios de esquema esta fase (results/stats ya existían). Datos de prueba borrados. GitHub pusheado.

## Verification

| Check                                       | Result | Evidence                                                                                                                                                                                     |
| ------------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| pnpm typecheck / lint / format:check / test | PASS   | 48 tests (powerups 10, bot-driver 9, race-ranking 3, truck-physics 8, lap-tracker 7, room-code 4, game 3, auth 4); pipeline corrió en deploy:netlify                                         |
| Lógica power-ups                            | PASS   | Duraciones, reemplazo de slot, expiración, multiplicadores, cono de spray (bug de geometría atrapado por el test y corregido)                                                                |
| Sprites y pickups                           | PASS   | 4 sprites verificados visualmente (lupulo/malta/agua/levadura consistentes); carga via blob 200; pickup real en juego con slot mostrando powerup-lupulo.jpg (screenshot p6-powerup-slot.png) |
| Perfil                                      | PASS   | /profile con Morita: Races 2, Podiums 2, Best 95.5s, lista de carreras con fecha (screenshot p6-profile.png); header con link                                                                |
| Deploy prod                                 | PASS   | beercarrace.gatorojolab.com/profile responde (pide login sin sesión, como corresponde)                                                                                                       |
| status.js / trace.js                        | PASS   | Phase 6 merged, 5/5 VAL PASS, 11/11 tasks, 6/6 checks                                                                                                                                        |

## Next steps

1. **Phase 7 — Polish de UI e identidad cervecera** (la última): cargar la skill `impeccable`, generar identidad completa con nano banana (paleta cervecera, tipografía, logo, arte de UI), pulir todas las pantallas (login, lobby, sala, carrera, resultados, perfil), animaciones de UI, accesibilidad (teclado, contraste, ARIA), y limpiar deuda: favicon, code-split de Phaser, debug logs, stepPickupsRemote muerto.
2. Validación: pasada completa mobile + desktop con look final; deploy; changelog; merge.
3. Opcional post-MVP: CI (GitHub Actions con pnpm lint/test/build), moderación de nombres, matchmaking por cola.

## Risks and blockers

- Ninguno bloqueante. Gotchas documentados arriba (PB numbers, generate_image, status.js, PowerShell).

## Resume checklist

1. Leer este handoff y `specs/constitution/roadmap.md` (Phase 7 pendiente).
2. `git status --porcelain` + `node C:/Users/arieg/.config/opencode/sdd-dl/scripts/status.js`.
3. Cargar skill impeccable + escribir spec de Phase 7, clarification gate, aprobación de Ariel, implementar.

## References

- Specs cerradas: `specs/2026-12-29-phase{1,2,3}-*/`, `specs/2026-12-30-phase{4,5,6}-*/`
- Constitución: `specs/constitution/` · CHANGELOG.md con las 6 fases
- Skills: impeccable (Phase 7), Phaser 4 (.agents/skills del proyecto), pocketbase-multiapp
- Admin PB: `ssh gatorojo-vps "sudo pb-admin-vps pb-beer-race <METHOD> <PATH> [JSON|@file]"`
- Deploy: `pnpm deploy:netlify` · Dev: `pnpm dev` · Typegen: `pnpm exec waku router typegen`
