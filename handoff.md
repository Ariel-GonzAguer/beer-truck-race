# Handoff

## Metadata

- Updated (UTC): 2026-12-31 23:10
- Author: sdd-dl orchestrator (OpenCode), sesión con Ariel
- Project directory: C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\beer-truck-race
- Git branch / HEAD: main / 8bdbace (commit de cierre de Phase 7; push pendiente al momento de escribir esto, correr `git push` si `git status` muestra ahead)
- Status: COMPLETE (las 7 fases del roadmap merged; flujo SDD terminado)

## Original objective

Juego de carreras multijugador estilo Mario Kart con temática cervecera (camiones repartidores, power-ups de lúpulo/malta), **en 3D**, con Phaser + Zustand + Waku + oxlint/oxfmt, backend PocketBase en la VPS propia, frontend en Netlify, mobile + desktop, imágenes con nano banana, flujo SDD completo. Último pedido de Ariel: que el juego "deba verse como un juego real" (pulido visual fuerte) y luego cerrar el día con handoff + commit + push.

## Current state

**Proyecto completo. Las 7 fases del roadmap están `merged`.** `status.js`: Project state constituted, Feature 2026-12-31-phase7-polish, State merged, 5/5 VAL PASS con evidencia, 0 blocking.

- Phases 1-6 merged (detalle y evidencia por fase en `CHANGELOG.md` y `specs/`).
- Phase 7 — Polish Brewpub nocturno (`specs/2026-12-31-phase7-polish/`, state `merged`, 15/15 tareas, validation.md completo):
  - Identidad "Brewpub nocturno" (carbón `#1a1612`, ámbar `#f5a623`, tiza `#f5f1e8`, acero `#8a9bb0`), fuentes self-hosted Oswald + Caveat, firma animada `chalk-write`, favicon barril, 6 pantallas restilizadas.
  - Home reconstruida como hero con CTA "Race now" + showcase de los 4 power-ups con sprites reales (ya sin placeholders de la fase 1).
  - Mundo 3D: 8+ texturas nano banana, circuito de asfalto en anillo con línea de meta a cuadros, arco de meta con postes fuera de los bounds del circuito (±9), torres de luz, banderines, pilas de cajas (`src/game/scenery.ts`), dust trail de partículas del camión, sombras y cielo atardecer.
  - Deploy productivo verificado: https://beercarrace.gatorojolab.com (deploy 6b36a3a0f3687ade446526f0; home con paleta carbón, CTA Race now, 4 sprites power-up).

## Decisions and constraints

- El juego es **3D** (World3D de Phaser 4.3, WebGL). CORS de PB: solo beercarrace.gatorojolab.com + localhost:3000.
- Instancia PB: **pb-beer-race**. Frontend: **beercarrace.gatorojolab.com**.
- Auth email+password. Bots deterministas client-side (cero escritura de bots). Multiplayer best-effort (no autoritativo).
- Superficies Operate → code-led según impeccable. PRODUCT.md es la product truth.
- generate_image de OpenCode: requiere model explícito (`opencode/gemini-nano-banana-2.1`), aspect 2:1 NO soportado (usar 21:9 para panoramas).
- Deploys: `pnpm deploy:netlify`. `.env` con `NETLIFY_SITE_ID` y `VITE_POCKETBASE_URL` (gitignored).
- Gotchas PB: number required trata 0 como blank; autoCancellation(false) para publishes a 12 Hz; ids max 15 chars.
- Gotchas tooling: PowerShell rompe corchetes (usar [System.IO.File] + -LiteralPath); Set-Content UTF8 agrega BOM que rompe state.md; `bash` resuelve a WSL sin node.
- Skills Phaser del proyecto: `.agents/skills/phaser4-core` + `world3d`.

## Changes made (Phase 7, cierre)

### Files

- `specs/2026-12-31-phase7-polish/validation.md`: VAL-001..005 todos PASS con evidencia real.
- `specs/2026-12-31-phase7-polish/state.md`: state `merged` + decisiones registradas.
- `specs/2026-12-31-phase7-polish/plan.md`: 15/15 tareas marcadas.
- `specs/constitution/roadmap.md`: fase 7 marcada completa (roadmap terminado).
- `CHANGELOG.md`: entrada 2026-12-31 (Phase 7) con el detalle del pulido.
- `src/pages/index.tsx`: home hero con CTA y showcase de power-ups.
- `src/game/scenery.ts`: módulo de decorado (arco de meta, torres, banderines, cajas).
- `src/game/race-scene.ts`: integración del decorado, dust trail, texturas del mundo.
- `src/game/track.ts`: circuito de asfalto orientado al espacio abierto.
- `src/styles.css`, `public/fonts/`, `public/favicon.svg`, `PRODUCT.md`, `.impeccable/directions-phase7.md`: identidad Brewpub.
- Screenshots de evidencia en `.impeccable/review/` (home-hero.png, race-track-final.png, race-dust-mid.png, etc.).

### Environment or external systems

- Netlify: deploy 6b36a3a0f3687ade446526f0 en producción, verificado en el navegador.
- GitHub: main pusheado hasta 93360c6; el commit de cierre 8bdbace quedó local (pushear).
- VPS pb-beer-race: datos de prueba limpiados en el cierre de fases previas (0 registros por colección).

## Verification

| Check | Result | Evidence |
| --- | --- | --- |
| pnpm typecheck / lint / format:check / test / build | PASS | 48/48 tests, build exit 0 (2026-12-31) |
| validation.md de Phase 7 | PASS | VAL-001..005 con evidencia en specs/2026-12-31-phase7-polish/validation.md |
| status.js | PASS | State merged, 5/5 VAL PASS, 0 blocking |
| Deploy producción | PASS | https://beercarrace.gatorojolab.com responde con bg carbón rgb(26,22,18), CTA "Race now" y 4 sprites power-up |
| Mundo 3D pulido | PASS | Screenshots .impeccable/review/: circuito con arco de meta, torres, banderines, dust trail, texturas |

## Next steps

Deuda opcional post-MVP (ninguna bloquea; el MVP está en producción):

1. Comprimir los 12 sprites `.jpg` (400-1200 KB c/u → objetivo < 150 KB) con sharp o squoosh.
2. Favicon `.ico` fallback y manifest si se quiere PWA mínima.
3. Code-split fino del chunk de Phaser (~1.4 MB gzip): manualChunks o CDN.
4. CI (GitHub Actions: pnpm lint/test/build).
5. `DESIGN.md` del design system (impeccable o a mano) si el proyecto se retoma.
6. Sonido (motor por speed, pickup, meta) con la skill `audio-and-sound`; necesita unlock por tap en mobile.

## Risks and blockers

- Ninguno bloqueante. Notas: el steering sintético de DevTools fue intermitente esta sesión (limitación del dispatch; el drag-steer quedó validado en Phase 4); el turbo/aplasta se verificó por tests unitarios, no con jugador humano en vivo. El asfalto de los strips E/W mantiene repeat 1:1 (guard de Math.max en race-scene), invisible en juego pero es deuda si se retoca el circuito.

## Resume checklist

1. Leer este handoff y `specs/2026-12-31-phase7-polish/state.md` (dice `merged`).
2. `git status --porcelain` + `node C:/Users/arieg/.config/opencode/sdd-dl/scripts/status.js`.
3. Si se retoma el proyecto, arrancar por la deuda de Next steps (la primera y más rentable: comprimir sprites).

## References

- Specs cerradas: `specs/2026-12-29-phase{1,2,3}-*/`, `specs/2026-12-30-phase{4,5,6}-*/`, `specs/2026-12-31-phase7-polish/`
- Constitución: `specs/constitution/` · `PRODUCT.md` · `.impeccable/directions-phase7.md`
- Skills: impeccable (C:\Users\arieg\.agents\skills\impeccable), Phaser 4 (.agents/skills del proyecto: phaser4-core, world3d)
- Admin PB: `ssh gatorojo-vps "sudo pb-admin-vps pb-beer-race <METHOD> <PATH> [JSON|@file]"`
- Deploy: `pnpm deploy:netlify` · Dev: `pnpm dev` · Typegen: `pnpm exec waku router typegen`
