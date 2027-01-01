# Handoff

## Metadata

- Updated (UTC): 2027-01-01T18:00:00Z
- Author: sdd-dl orchestrator agent (OpenCode, GLM) para Ariel
- Project directory: C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\beer-truck-race
- Git branch / HEAD: main @ be58d41 (pusheado); working tree limpio
- Status: IN_PROGRESS (Phase 10 `merged`; Phase 13 PWA `validated` [VALs de prod pendientes]; Phase 11 UI videojera `validating` [Ariel confirma efectos]; Phase 12 vehículos `validating` [BLOQUEADA por SSH roto a la VPS])

## Original objective

Cerrar Phase 10 del roadmap SDD: dos pistas nuevas (`neon-docks` cyberpunk + `hops-hills`), selector de pista del host en la creación de sala, `rooms.trackId` en PB, y los agregados post-validación que pidió Ariel (hileras de lúpulo 3D medio-sólidas, líneas de borde continuas, logo Gato Rojo Lab en el conteo, sin flashes de estado).

## Current state

- Phase 10 (`specs/2027-01-01-phase10-two-tracks/`): `state: merged`. 30/30 TASKs, 13/13 VAL PASS con evidencia, 0 BLOCKING, trazabilidad sin gaps (`status.js` / `trace.js` limpios). CHANGELOG.md regenerado con la entrada de Phase 10 (marker `35da16e`).
- Phase 13 PWA (`specs/2027-01-01-phase13-pwa-service-worker/`): `state: validated`, 16/16 TASKs, VAL-001/002/003/006/007 PASS, VAL-004/005 pendientes de producción (requieren deploy). Commit `9befd9c`: `public/sw.js`, `offline.html`, `manifest.webmanifest`, `version.json` + `scripts/write-version.mjs` (encadenado a `pnpm build`), `ServiceWorkerRegister` (PROD only), `useVersionChecker` + `UpdateBanner` (patrón pasaporte-birra-web; versión remota estática en vez de Firestore). Commit `c617066` + `8d1823c`: scripts de release semver con interfaz pasaporte (`pnpm version:patch|minor|major|set` via `bump-version.mjs`) y seguridad (`pnpm security:audit|headers|full`, `deploy:full` arranca con `pnpm audit && pnpm security:audit`, `.gitignore` con `private/`). Commit `dce5b75`: headers de seguridad via `public/_headers` (patrón adnroseus, CSP con connect-src PB y script-src unsafe-inline por el flight data de Waku; verificación HTTP post-deploy con `pnpm security:headers`).
- Validación independiente de Phase 10: ronda 1 (9/9 VAL) y ronda 2 delta (VAL-010/011 PASS) por subagente; VAL-012/013 verificados por el implementador con screenshots y checks del DOM.
- Phase 11 UI videojera (`specs/2027-01-01-phase11-ui-videojera/`): `state: validating`. Landing retro/mariokart (sunburst giratorio, bandas a cuadros, título bloque 3D, item-boxes, botones chunky — sin sprites flotantes a pedido de Ariel), HUD race-feel (speedo con aguja SVG, flash "LAP N/3", pop de posición verde/rojo, GO con bounce al terminar el conteo), podio con medallas SVG animadas, fade entre vistas y `prefers-reduced-motion`. VAL-001/002 PASS; VAL-003/004 PARTIAL (efectos transient pendientes de confirmación visual de Ariel en carrera real). Commits `06ad438`, `1a785b1` (estilos de Ariel).
- Phase 12 vehículos (`specs/2027-01-01-phase12-four-vehicles/`): `state: validating`, BLOQUEADA por SSH roto a la VPS. Implementado: `src/game/vehicles.ts` (5 rides, stats multiplicativas ±10%), `stepTruck`/`stepBot` con `vehicle` modifiers, `truck-builder.ts` con 5 meshes (`buildVehicle`), bots deterministas por `botVehicle(seed, slot)` (slot 0 = truck), zod `userSchema.vehicleId` + `raceStateSchema.vehicleId` con fallback, selector en `/profile`, publish de race_states con vehicleId, remotos renderizan el ride recibido. Tests: ±10%, física por vehículo, determinismo. VAL-001/002 PASS; VAL-003 PARTIAL (remoto post-deploy); VAL-004 PARTIAL (persistencia PB bloqueada). Commit `be58d41`.
- Roadmap: Phase 10 tildada; Phase 13 agregada (PWA); Phase 11 y 12 specs activas en validating.
- Deploy: Ariel lo corre con `pnpm deploy:full` (ahora arranca con audit de seguridad e incluye el stamp de `/version.json` vía `build`).

## Decisions and constraints

- Deploy lo ejecuta Ariel con `pnpm deploy:full`. Commit/push/merge solo con pedido explícito de Ariel.
- pnpm, TypeScript strict, Waku + Phaser 4 World3D, Zustand, zod; sin Next.js; UI en inglés, specs/handoff en español.
- PocketBase `pb-beer-race` en la VPS (`gatorojo-vps`, puerto 8094): cambios de colecciones via PATCH de superuser (hot) + migración versionada en `pb_migrations/`; credenciales superuser en `/etc/pocketbase/pb-beer-race/admin-credentials` (no copiar valores).
- Hardening PB vigente (otro agente, 2027-01-01): reglas de rooms/races/player_stats/player_names fijadas por migración `1798800000_security_hardening_rules.js` + hooks `rooms-guard.pb.js`/`signup-guard.pb.js`; rate limits activos (*:auth 2/3s da 429 al superuser, /api/ 1200/10s contempla los publishes a 12 Hz). NO tocar reglas, PB_ORIGINS ni override.conf sin revisar esa config.
- CORS de PB acepta `http://localhost:3000` de forma TEMPORAL para QA local: quitarlo al cerrar la fase (está en `/etc/systemd/system/pocketbase@pb-beer-race.service.d/override.conf` flag `--origins` + `PB_ORIGINS` en env).
- `rooms.trackId` en PB: campo text opcional (id `text1636234320`), migración `1798833400_updated_rooms.js`; salas viejas sin el campo caen a `grand-circuit` por el zod `.catch(DEFAULT_TRACK)`.
- UX de flashes: `authReady` en `use-auth-store` + loaders en páginas protegidas; `countdownLive()` en `countdown.ts` mantiene el logo del conteo durante el hueco de carga.

## Changes made

### Files

- `src/game/track.ts`: `NEON_DOCKS` y `HOPS_HILLS` (TrackData completos), `TrackData.theme` (piso/cielo/luces/acento), `TrackData.rows?` (11 hileras de lúpulo a lo largo de z en el infield), `TrackData.edgeLines` (líneas de borde continuas derivadas con `buildEdgeLines`/`simplifyClosedPolyline`/`offsetClosedPolyline`), `TRACK_IDS` de 4 pistas, `SELECTABLE_TRACK_IDS` (sin brewery-yard), `TRACK_NAMES`, `isTrackId`; `id: TrackId`; `obstacles: []` en hops-hills.
- `src/game/truck-physics.ts`: `ROW_SPEED_KEEP = 0.9` (freno fuerte dentro de hileras, solo en suelo, equilibrio ~2.1 u/s).
- `src/lib/pb.ts`: `trackIdSchema` (enum + `.catch(DEFAULT_TRACK)`) en rooms y races; `roomSchema.trackId`.
- `src/stores/use-lobby-store.ts`: `createRoom(..., trackId)`.
- `src/components/lobby-page.tsx`: selector de pista (`track-select`), label de pista en salas, loader por `authReady`.
- `src/components/room-page.tsx`: badge `room-track`, race con `getTrack(room.trackId).id`, loader por `authReady`.
- `src/components/race-hud.tsx`: HUD/minimapapa leen `theme` (acento en labels), `hud-track-name`, overlay del conteo con logo full-screen y número negro; cover durante el hueco de carga.
- `src/game/race-scene.ts`: piso/cielo/luces/fog del `theme`; render de `edgeLines`; hileras como cadenas de cubos con `tex-hops-row` (preloads en `preload()`); `preload` condicional de texturas por pista.
- `src/game/countdown.ts`: `writtenAt` + `countdownLive()`.
- `src/stores/use-auth-store.ts`: `authReady` en login/logout/refresh.
- `src/components/site-header.tsx`: placeholder del slot de sesión mientras `!authReady`.
- `src/components/profile-page.tsx`: gate de `authReady` (loader).
- `src/game/track.test.ts` / `src/lib/pb.test.ts` (nuevo) / `src/game/bot-driver.test.ts` / `src/game/truck-physics.test.ts`: tests de forma, contrato zod/getTrack, bots 3 vueltas >85% on-road en las pistas nuevas, freno de hileras, edgeLines en bounds.
- `specs/2027-01-01-phase10-two-tracks/`: requirements (change log v4), plan (30 tasks), validation (13/13 PASS), state (validated).
- `public/sprites/`: `neon-floor.jpg`, `neon-sky.jpg`, `hops-floor.jpg` (regenerado sin filas pintadas), `hops-sky.jpg`, `hops-row.jpg` (follaje de lúpulo); `public/gatoRojoLab.png` (logo del conteo, aportado por Ariel).
- `.impeccable/validation/phase10-battery-log.md` (ronda 2) y `phase10-online-qa.md` (QA online real); screenshots `qa-phase10-*.png`.

### Environment or external systems

- VPS PB: campo `rooms.trackId` (migración `1798833400_updated_rooms.js`), CORS temporal `localhost:3000`, hardening + backup `/root/pb-beer-race-pre-hardening-20270101-193235.json`.
- QA online real en las pistas nuevas: races `basj6mrhtebj6mg` (neon-docks, race_results pos 1, 255.35s) y `afo0z9k9n30s31x` (hops-hills, pos 8, 178.49s); usuario de prueba `qa-phase10@beertruckrace.dev` verificado y activo (queda en PB).
- Salas de prueba dejadas en `status: closed`; races viejas quedaron `status: pending` (no tocadas).

## Verification

| Check                             | Result       | Evidence                                                                                                      |
| --------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------- |
| `pnpm typecheck`                  | PASS         | exit 0 (ronda 2, battery log)                                                                                 |
| `pnpm lint` + `pnpm format:check` | PASS         | exit 0, 115 files (ronda 2)                                                                                   |
| `pnpm test`                       | PASS         | 125/125 tests (ronda 2)                                                                                       |
| `pnpm build`                      | PASS         | exit 0; chunk race-scene ~7.9MB / gzip 1.42MB (deuda conocida)                                                |
| QA online neon-docks + hops-hills | PASS         | `.impeccable/validation/phase10-online-qa.md`: races con race_results y race_states sin errores de validación |
| Validación independiente          | PASS         | 9/9 ronda 1 + delta VAL-010/011 (subagente sdd-dl-validator)                                                  |
| Hileras atravesables muy lento    | PASS         | `truck-physics.test.ts` (equilibrio ~2.1 u/s, coast ~0, airborne sin drag)                                    |
| QA visual conteo/logo             | PASS         | `.impeccable/qa-phase10-countdown-logo-full2.png` (logo full-screen + número negro)                           |
| Sin flash de login en `/profile`  | PASS         | check del DOM: contenido de perfil, sin tarjeta "Who's driving" ni "Log in"                                   |
| Changelog de la fase              | NOT EXECUTED | marker de CHANGELOG.md viejo (6335ce5); correr tras el commit de v4                                           |

## Next steps

1. Ariel confirma los efectos de Phase 11 en su próxima carrera (lap-flash, pop de posición, GO, podio con medallas) → `state: validated` + changelog + tick en roadmap. Footer modificado por Ariel: NO tocarlo.
2. Ariel: `pnpm deploy:full` (audit incluido; lleva Phase 10 + 13 + 11; exige `NETLIFY_SITE_ID` y `VITE_POCKETBASE_URL` en `.env`). Push de origin ya al día (Ariel lo pidió explícito para este estado).
3. Post-deploy: cerrar VAL-004/005/007 de Phase 13 (SW registrado, offline fallback, A2HS, banner de nueva versión tras un deploy con versión bumped, headers HTTP) y pasar `state: merged` + tick en roadmap.
4. Hardening pendiente detectado por el audit: headers de seguridad ([[headers]]) en netlify.toml (X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, HSTS, COOP, CSP).
5. Quitar `http://localhost:3000` del CORS de PB (override.conf `--origins` + `PB_ORIGINS` en env; restart del servicio) — Ariel pidió dejarlo por ahora.
6. Phase 12 (4 vehículos) según roadmap.
7. Deuda conocida: chunk race-scene ~7.9MB (gzip 1.42MB), sprites .jpg sin comprimir, CI, ranking server-side (pendiente del hardening), reset de password sin página, iconos PNG del manifiesto para iOS.

## Risks and blockers

- **SSH a la VPS roto (post-auth denied)**: bloquea los campos `vehicleId` en users y race_states (Phase 12). El servidor acepta la llave y niega la sesión: revisar desde la consola VNC del panel (root): `/etc/nologin`, `passwd -S deploy`, `chage -l deploy`, `sshd_config`. La VPS está viva (health 200 por https).
- CORS de PB con `localhost:3000` temporal (Ariel pidió dejarlo hasta terminar): quitarlo al final.
- El freno de hileras aplica a bots de facto (no cruzan el infield); si en el futuro una route cruza hileras, revisar el freno para bots.
- HMR de Vite duplica `use-race-store` entre scene y HUD (síntoma HUD en ceros): full reload lo resuelve; no existe en build.
- El QA del cover del conteo (hueco de carga) se verificó por código y check del DOM, no se capturó screenshot del instante (la ventana son 3s y la latencia de las herramientas la pierde); Ariel puede confirmarlo al iniciar una carrera.
- SW solo en producción: en localhost/dev no se registra (intencional); verificar post-deploy.
- El banner de actualización depende de bump manual de `src/constants/version.ts` por release (ahora con `pnpm version:patch|minor|major|set`); si nadie bumpa, no hay aviso.
- Validador independiente no confirmó VAL-012/013 (los marcó el implementador): si Ariel quiere, re-spawnear `sdd-dl-validator` para el delta v3/v4 antes del merge.
- Los efectos transient de Phase 11 (lap-flash, pop de posición, GO, podio) esperan confirmación visual de Ariel.
- Race `race_states` publican continuamente aunque el jugador no termine: una carrera abandonada queda publicando (ya conocido, no de esta fase).

## Resume checklist

1. Read the project instructions and this handoff.
2. Verify branch (`main` @ 1d49547), working tree (cambios v4 sin commitear) y `specs/2027-01-01-phase10-two-tracks/state.md` = validated.
3. Confirmar con Ariel el permiso de commit + changelog + merge (y quitar el CORS temporal).
4. Empezar por el primer pendiente: commit de v4 y changelog.

## References

- `specs/2027-01-01-phase10-two-tracks/` (spec activa: requirements change log v4, plan 30 tasks, validation 13/13, state validated)
- `.impeccable/validation/phase10-battery-log.md` y `phase10-online-qa.md` (evidencia de la batería y QA online)
- `.impeccable/qa-phase10-*.png` (screenshots: pistas, hileras, conteo, podios)
- `specs/constitution/roadmap.md` (Phase 10 por tildar; Phases 11-12)
- `CHANGELOG.md` (marker a corregir al regenerar)
- `handoff.md` previo (Phases 8-9) fue reemplazado por este snapshot; el historial vive en git y CHANGELOG.
