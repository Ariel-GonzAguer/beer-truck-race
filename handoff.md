# Handoff

## Metadata

- Updated (UTC): 2026-12-31 22:35
- Author: sdd-dl orchestrator (OpenCode), sesión con Ariel
- Project directory: C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\beer-truck-race
- Git branch / HEAD: main / 4cf47de (pusheado a origin)
- Status: IN_PROGRESS (Phase 7 al ~50% con backlog grande de pulido; identidad y mundo base hechos)

## Original objective

Juego de carreras multijugador estilo Mario Kart con temática cervecera (camiones repartidores, power-ups de lúpulo/malta), **en 3D**, con Phaser + Zustand + Waku + oxlint/oxfmt, backend PocketBase en la VPS propia, frontend en Netlify, mobile + desktop, imágenes con nano banana, flujo SDD completo.

## Current state

Flujo SDD. **6 de 7 fases merged. Phase 7 (polish) en `implementing` al ~80%: identidad + mundo 3D texturizado hechos, falta validar pantallas restantes, terminar verificación y cerrar la fase.**

- Phases 1-6: `merged` (ver CHANGELOG.md con el detalle de cada una y su evidencia en specs/).
- **Phase 7 — Polish Brewpub nocturno** (`specs/2026-12-31-phase7-polish/`, estado `implementing`, 11/15 tareas plan):
  - ✅ Mundo visual elegido por Ariel vía roll impeccable: **Brewpub nocturno** (carbón `#1a1612` + ámbar `#f5a623` + tiza `#f5f1e8` + acero `#8a9bb0`).
  - ✅ PRODUCT.md creado (flujo init de impeccable); craft-floor.md cargado; direction en `.impeccable/directions-phase7.md`.
  - ✅ Fuentes self-hosted: Oswald (display rótulo) + Caveat (tiza) en `public/fonts/`, @font-face en styles.css.
  - ✅ Tokens CSS (variables brewpub-*) + tematización de selection/focus/scrollbar/caret + firma animación `chalk-write` (clip-path escritura a tiza).
  - ✅ Favicon SVG propio (barril ámbar) sin 404.
  - ✅ Pantallas restilizadas: home, shell/header, login ("Enter the taproom"), lobby ("Taproom lobby", pizarra), sala (código en Caveat animado, ready en tiza), HUD carrera (stats en Caveat, minimap circular estilo tap handle con borde ámbar), perfil (números de tiza animados, tickets de carreras), game-hud y realtime-demo.
  - ✅ Mundo 3D upgradeado con 8 texturas nano banana (ground-grass, barrel-oak, crate-wood, truck-cab, road-asphalt, finish-light/dark, sky-dusk): pasto tileable, muros de roble, cajas texturizadas, cab pintada con detalles (techo, parabrisas, espejos, luces, paragolpes, tapacubos), barril con tapa metálica, kegs lathe en checkpoints con halo, sombras (setShadows), cielo panorama atardecer (setSky), luz cálida de taproom.
  - ✅ **Circuito de carreras real**: anillo de asfalto (4 strips con repeat denso) entre muros de roble, pasto como runoff, línea de meta a cuadros en el spawn (8 quads claros/oscuros), spawns del track movidos al asfalto (z=-36/-34/-38).
  - ✅ 48/48 tests; typecheck/lint/format/build verdes; commit 4cf47de pusheado.
- **Pendiente de Phase 7**: cerrar `implementing` → validar pantallas restantes en juego real (lobby/sala/perfil con sesión), posible ajuste del repeat del asfalto en las 4 strips (aún 1:1 en los lados E/W por el guard de Math.max), completar validation.md (VAL-001..005), changelog, merge final y push. El finish review de impeccable (detect + reviewer) queda como opcional si Ariel quiere el full pass.

Producción: https://beercarrace.gatorojolab.com (deploy anterior; el de Phase 7 no está desplegado aún) · API https://pb-beer-race.gatorojolab.com · Repo https://github.com/Ariel-GonzAguer/beer-truck-race (main 4cf47de).

## Decisions and constraints

- El juego es **3D** (World3D de Phaser 4.3, WebGL). CORS de PB: solo beercarrace.gatorojolab.com + localhost:3000.
- Instancia PB: **pb-beer-race**. Frontend: **beercarrace.gatorojolab.com**.
- Auth email+password. Bots deterministas client-side. Multiplayer best-effort.
- **Phase 7**: skill `impeccable` (PRODUCT.md + craft floor + roll degradado sin challengers por telemetría off, disclosure hecho a Ariel). Superficies Operate → **code-led** (sin comp round).
- generate_image de OpenCode: requiere model explícito (`opencode/gemini-nano-banana-2.1`), guarda como .jpg, aspect ratios soportados (2:1 NO; usar 21:9 para panoramas).
- Deploys: `pnpm deploy:netlify`. `.env` con `NETLIFY_SITE_ID` y `VITE_POCKETBASE_URL` (gitignored).
- Gotchas PB: number required trata 0 como blank; autoCancellation(false) para 12 Hz; ids max 15 chars.
- Gotchas tooling: status.js global exige "hallazgo BLOCKING resuelto" en SINGULAR (el plural no matchea \bresuelto\b); PowerShell rompe corchetes ([System.IO.File] + -LiteralPath); Set-Content UTF8 agrega BOM que rompe state.md; event listeners del dev server background mueren por timeout del harness (usar timeout 1800000).
- Skills Phaser: .agents/skills/phaser4-core + world3d del proyecto (texturas/normal maps/sombras/sky/lathe/extrude).

## Changes made (Phase 7, sesión actual)

### Files

- `PRODUCT.md`: product truth para impeccable.
- `.impeccable/directions-phase7.md`: 7 direcciones grounded + roll (asignada 6).
- `src/styles.css`: tokens brewpub, @font-face Oswald/Caveat, selección/focus/scrollbar/caret, firma `chalk-write`.
- `public/favicon.svg` + link en `_root.tsx`.
- `public/fonts/*.woff2`: 4 archivos self-hosted.
- `src/components/{site-header,login-form,lobby-page,room-page,race-hud,profile-page,game-hud,realtime-demo}.tsx`: restyling completo con los tokens.
- `src/pages/{index,login}.tsx`: composición ajustada.
- `src/game/race-scene.ts`: mundo texturizado (sky, shadows, asfalto en anillo, meta a cuadros, kegs lathe con halo), preload de 9 texturas, spawns sobre el asfalto (via track.ts).
- `src/game/truck-builder.ts`: camión detallado (cab texturizada, techo, parabrisas con banda, espejos, paragolpes, luces, barril con tapa, tapacubos).
- `src/game/demo-scene.ts`: luz cálida de taproom.
- `src/game/track.ts`: spawns sobre el asfalto del straight sur.
- `public/sprites/`: 8 texturas del mundo (ground-grass, barrel-oak, crate-wood, truck-cab, road-asphalt, finish-light, finish-dark, sky-dusk).
- `src/game/bot-driver.test.ts`: test de divergencia entre carriles distintos.
- `specs/2026-12-31-phase7-polish/`: spec completa (requirements/plan/validation/state).

### Environment or external systems

- GitHub pusheado hasta 4cf47de. Netlify sin deploy nuevo de Phase 7. Datos de prueba de fases previas en 0 en la VPS.

## Verification

| Check                                               | Result | Evidence                                                                                                                                                                                                                 |
| --------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| pnpm typecheck / lint / format:check / test / build | PASS   | 48/48 tests; build exit 0; todo verificado antes del commit 4cf47de                                                                                                                                                      |
| Mundo 3D texturizado                                | PASS   | Screenshots .impeccable/review/race-textured.png, race-track.png, race-track-final.png: pasto tileable, muros roble, caja texturizada, asfalto, cielo atardecer, sombras                                                 |
| Circuito con meta                                   | PASS   | race-track-final.png: asfalto en anillo, camión sobre el asfalto, caja de cerveza al borde; línea de meta a cuadros construida en el código (pendiente de verificación visual directa por el ángulo de cámara del spawn) |
| Identidad UI                                        | PASS   | home-desktop.png, home-mobile.png, login.png: carbón/ámbar, Oswald, botón táctil, favicon barril; fuentes Oswald 200 en network                                                                                          |
| Bots deterministas                                  | PASS   | 48/48 tests incl. divergencia entre carriles                                                                                                                                                                             |

## Next steps

1. **Cerrar Phase 7** (`specs/2026-12-31-phase7-polish/`) — Ariel evaluó el estado y pide MUCHO más pulido. Backlog de pulido (inventariado 2026-12-31, orden por impacto):

   **3D (el mayor gap: se ve MVP):**
   - Partículas de polvo/traza del camión al acelerar y frenar (addParticles con textura del atlas).
   - Marcas de neumático (addDecal) que dejan los derrapes sobre el asfalto.
   - Decorado del circuito: grada/valla perimetral con billboards, banderines en las curvas, torres de luz con point lights cálidas, edificio de la cervecería de fondo (extrude), cielo con partículas de luciérnagas/polvo.
   - Camiones: desgaste del cab (normal map), camión de cada jugador con color propio del perfil, animación de inclinación (roll) en las curvas, rebote de suspensión con el speed.
   - Bots con sprites/colores distintos entre sí (hoy todos rojos).
   - Obstáculos: pila de cajas de distintos tamaños (2-3 alturas) en vez de cajas sueltas.
   - Línea de meta: arco/puerta de meta encima del asfalto (postes + banner a cuadros), no solo el piso a cuadros.
   - Sonido: motor (loop por speed), derrape, pickup, meta (audio-and-sound skill; necesita unlock por tap en mobile).
   - Repeat del asfalto en los strips E/W queda 1:1 (ver `setTextureRepeat(Math.max(w/8,1)...)` en race-scene).

   **UI/pantallas:**
   - Home: quitar el skeleton del demo (GameHud/GameCanvas/RealtimeDemo son placeholders de fase 1; reemplazar por un hero con el mundo 3D de fondo o una captura jugando + CTA grande de "Correr").
   - Estados vacíos con tiza real (lobby "no hay salas", perfil "sin carreras") y spinners de carga con el mundo (barril girando) en vez de texto plano.
   - Copy: revisar todo el inglés (es juego de Ariel, decidir idioma; hoy mezcla EN en UI).
   - Transiciones entre pantallas (view transitions de React 19 o CSS) para que el shell no salte.
   - Resultados: podio con sprites de power-ups/medallas (nano banana) en vez de lista de texto.
   - Error 400 del player_names sync (login) silencioso en consola: manejar con catch limpio.
   - Favicon SVG ya existe pero falta el .ico fallback y el manifest (PWA mínima opcional).

   **Técnico:**
   - Comprimir/resize los 12 sprites .jpg (400-1200 KB cada uno; objetivo < 150 KB) con sharp o squoosh.
   - Code-split fino del chunk de Phaser 1.4 MB gzip (dynamic import ya existe; evaluar manualChunks o serving desde CDN).
   - Debug logs y código muerto (stepPickupsRemote) verificados: ya limpios en race-scene.
   - Finish review de impeccable (detect + impeccable-finish-reviewer con los screenshots) si Ariel quiere el full pass.
   - CI (GitHub Actions: pnpm lint/test/build) — post-MVP.

2. Tras cerrar el backlog: completar `validation.md` (VAL-001..005), pasar state a `merged`, changelog, deploy (`pnpm deploy:netlify`), push.
3. **DESIGN.md** al cierre (documenter de impeccable o a mano).
4. Favicon SVG ya existe; falta .ico fallback y manifest si se quiere PWA.

## Risks and blockers

- Ninguno bloqueante. Gotchas documentados arriba. Nota: el steering sintético de DevTools fue intermitente esta sesión (limitación del dispatch de la herramienta, el drag-steer ya validado en Phase 4); validar el turbo/aplasta con un humano real o al menos confiar en los tests unitarios de powerups.

## Resume checklist

1. Leer este handoff y `specs/2026-12-31-phase7-polish/` (state.md dice `implementing`).
2. `git status --porcelain` + `node C:/Users/arieg/.config/opencode/sdd-dl/scripts/status.js`.
3. Arrancar por: verificar pantallas con sesión real → validation.md → merge → deploy → push. Phase 7 es la última del roadmap.

## References

- Specs cerradas: `specs/2026-12-29-phase{1,2,3}-*/`, `specs/2026-12-30-phase{4,5,6}-*/`
- Spec activa: `specs/2026-12-31-phase7-polish/`
- Constitución: `specs/constitution/` · PRODUCT.md · `.impeccable/directions-phase7.md`
- Skills: impeccable (C:\Users\arieg\.agents\skills\impeccable), Phaser 4 (.agents/skills del proyecto: phaser4-core, world3d)
- Admin PB: `ssh gatorojo-vps "sudo pb-admin-vps pb-beer-race <METHOD> <PATH> [JSON|@file]"`
- Deploy: `pnpm deploy:netlify` · Dev: `pnpm dev` · Typegen: `pnpm exec waku router typegen`
