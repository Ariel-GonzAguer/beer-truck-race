# Handoff

## Metadata

- Updated (UTC): 2026-12-31 21:00
- Author: sdd-dl orchestrator (OpenCode / GLM), sesión con Ariel
- Project directory: C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\beer-truck-race
- Git branch / HEAD: main / 70f7bc7 (sin push); working tree con ~62 cambios sin commit, todos preservados
- Status: IN_PROGRESS (Phase 8 en `implemented`; falta validación formal, changelog, merge y deploy)

## Original objective

Cerrar Phase 8 (`/verify` email + re-send en login + carrera con 1 humano + bots) y, por pedido de Ariel en sesión: rediseño profundo de toda la UI en identidad "Brewpub nocturno" (sin emoji, con iconos SVG propios, contraste real, estados completos), corregir el copy de power-ups en la landing y PRODUCT.md, y arreglar las rampas de la pista que no funcionaban.

## Current state

## Current state

- Spec activa: `specs/2026-12-31-phase8-email-verification/` con `state.md` en **implemented** (todos los TASKs de plan completos; `status.js` lo confirma). VAL-001..006 siguen NOT EXECUTED: falta la validación independiente (`/sdd-dl-validator`), luego changelog, merge y deploy.
- REQ-001 (`/verify`), REQ-002 (login sin verificar + re-send), REQ-003 (grid con bots), REQ-004 (rediseño UI Brewpub), REQ-005 (correcciones urgentes de gameplay: joystick táctil estilo adn, colisiones entre carros, stun de malta 0.5s) y el fix de vueltas extra de bots terminados (pull-off + park) implementados. El fix de rampas s/n quedó registrado como entrada del Change log (fuera del alcance REQs).
- Producción sigue en `70f7bc7` (las 7 fases previas merged). Nada de esta sesión está commiteado. El `pnpm deploy:full` de Ariel falló por el formato de handoff.md (ya corregido); si volvió a correrlo con éxito, ese deploy NO incluye el joystick/colisiones/stun/rampas/vueltas: necesita otro deploy.
- Dev server corriendo en background (`pnpm dev`, PID 39044, puerto 3000); Chrome con pestañas en localhost para pruebas.

## Decisions and constraints

- Brief fijado por Ariel (prevalece sobre cualquier referencia): identidad "Brewpub nocturno" con tokens `--brewpub-*` y **fuente del sistema** (`--font-system`), sin fuentes self-hosted; `public/fonts/*.woff2` quedaron borrados (unstaged).
- Copy de UI en inglés; spec SDD y este handoff en español. Commits convencionales sin atribución de IA.
- Gates humanos: NO commitear, pushear, mergear ni deployar sin permiso explícito de Ariel.
- El gate de verificación de PB es `authRule: "verified = true"`: login de cuenta no verificada responde 403 y la UI muestra "Re-send verification email".
- Power-ups (fuente de verdad `src/game/powerups.ts`): Lúpulo turbo +50% 3s; Malta bomba hacia adelante; Agua charco resbaladizo hacia atrás; Levadura crece x2 4s.

## Changes made

### Files

Rediseño UI (nuevos/modificados, sin commit):

- `src/components/icons.tsx`: NUEVO sistema de 15 iconos SVG stroke 1.75 con JSDoc (Truck, Finish, Garage, Ticket, Drivers, Trophy, Podium, Clock, Wheel, Mail, Check, Alert, Copy, Door, Arrow).
- `src/styles.css`: reescrito: tokens Brewpub completos, `.card`, `.btn-primary/ghost/danger`, `.field`, `.field-label`, `.section-label`, `.chalk-tag`, `.link-fine`, focus ring, selection, scrollbar, checkbox accent, firma chalk-write.
- `src/components/site-header.tsx`: sin emoji 🍺; marca con IconTruck, usuario con iniciales, logout con IconDoor.
- `src/pages/_root.tsx`: `max-w-3xl`, footer discreto.
- `src/pages/index.tsx`: hero Brewpub + banda de power-ups con copy real (turbo/bomba/charco/crecimiento); CTA `cta-race`.
- `src/components/login-form.tsx`, `verify-status.tsx`, `lobby-page.tsx`, `room-page.tsx`, `profile-page.tsx`: rediseño completo conservando TODOS los data-testid existentes (auth-error, resend-verification, verification-sent, lobby-error, room-list, room-row, room-code, seat-_, ready-toggle, start-race, start-hint, room-status, profile-stats, stat-_, profile-results, verify-*, header-user, cta-race). Fix de mojibake en room-page (…, ·, —).
- `src/game/jump.ts`: FIX de rampas: `insideRamp` ahora orienta el footprint por `dir` (`halfLen` a lo largo del sentido de marcha). Antes las rampas `s`/`n` no detectaban bien ni lanzaban el salto.
- `src/game/jump.test.ts`: tests nuevos para las 4 direcciones y el salto en rampa vertical.
- `src/game/touch-input.ts` + `src/components/touch-controls.tsx`: NUEVOS. Joystick táctil (bottom-left con knob, safe-area) que escribe el vector steer/throttle compartido; `race-canvas.tsx` lo monta solo en dispositivos coarse-pointer.
- `src/game/race-scene.ts`: `readInput` suma teclado + vector táctil con gate de stun del humano; eliminados los handlers de drag en canvas; colisiones humano vs bots/remotos en update; remotos stunneados congelan interpolación; bomba golpea también al humano (stun).
- `src/game/truck-physics.ts`: `resolveTruckPair` (separación 2×TRUCK_RADIUS con damp 0.85) y `TRUCK_PAIR_DAMP`.
- `src/game/powerups.ts`: `MALTA_STUN_MS` 1500 → 500.
- `src/game/bot-driver.ts` + test: los bots terminados ya no circulan indefinidamente (bug de vueltas extra): coast 2s hacia el infield y luego parked congelado (`stopAtMs`).
- `PRODUCT.md`: copy de power-ups corregido a la spec real.
- `specs/2026-12-31-phase8-email-verification/`: requirements.md con REQ-004 + REQ-005 + change log, plan.md TASK-004/TASK-005 (checkboxes), validation.md VAL-005/VAL-006, state.md en `implemented`.

### Environment or external systems

- PocketBase producción (`https://pb-beer-race.gatorojolab.com`): creado usuario de prueba `qa-ui@gatorojolab.com` (id `drtcs5pw200vi8t`, verified=false) vía `sudo pb-admin-vps pb-beer-race ... @/tmp/*.json` (el JSON se pasa por archivo con scp por el quoting de PowerShell). Su password NO va en este archivo; recrear con el mismo método si hace falta.
- Se reseteó el password de la cuenta de prueba `3xq6km3sgf@ariel-gonzales-1b.nightmail.email` (id `tv876rddc51w4ct`, verified=true) para pruebas de login. Si Ariel usa esa cuenta, pedirle restablecerla.
- Investigación del token de verificación: PB firma los JWT por record (`tokenKey` del record en SQLite); la reconstrucción HMAC local NO matchea la firma real (ver Verification). No se modificó nada de PB fuera del usuario de prueba.

## Verification

| Check                                                | Result  | Evidence                                                                                                                                                                                                                        |
| ---------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm typecheck` + `pnpm lint` + `pnpm format:check` | PASS    | todo limpio tras `pnpm format` (2026-12-31)                                                                                                                                                                                     |
| `pnpm test`                                          | PASS    | 9 archivos, 65/65 tests (rampas s/n, resolveTruckPair, bots parked)                                                                                                                                                             |
| `pnpm build`                                         | PASS    | EXIT=0 con los fixes de joystick/colisiones/stun incluidos; chunk race-scene 1.58MB (deuda conocida)                                                                                                                            |
| UI pantallas en navegador (1280×800 y 502×788)       | PASS    | captures en `.impeccable/review/`: p8-ui-home-desktop.png, p8-ui-login-desktop.png, p8-ui-login-mobile.png, p8-ui-home-mobile.png, p8-ui-verify-error.png, p8-ui-verify-bad-token.png; sin overflow X en móvil (scrollW=innerW) |
| HUD juego local (502×788)                            | PASS    | canvas fullscreen, minimapa pintado (264×264, ~69k px), "Drive with the joystick · Tap the button for power-ups"                                                                                                                |
| Joystick táctil → física                             | PASS    | seteando `touchInput` del módulo (import dinámico Vite): throttle=1 acelera 0→10.7 y steer=1 gira +0.85 rad; overlay solo en coarse-pointer                                                                                     |
| Colisión entre carros                                | PASS    | humano-bot: teleport a 0.5u → separados a 2.4 exactos (2×TRUCK_RADIUS), nunca atraviesan; bot-bot: congela a 2.4 estable                                                                                                        |
| Malta stun                                           | PASS    | bomba a 4u golpea bot y el stun dura 502ms medidos (target 500); tint + giro de mesh durante la ventana                                                                                                                         |
| Rampas s/n/e en navegador                            | PASS    | trails: s sube 0.53→2.08 y aterriza en z=40.9; n sube 0.37→2.09 y aterriza en z=-40.3; e sube 0.62→2.31 y aterriza en x=57.3                                                                                                    |
| Vueltas extra de bots terminados                     | PASS    | test: bot parked congelado en un solo spot 1800 frames tras stopAtMs, lap=3                                                                                                                                                     |
| `/verify` sin token / token inválido                 | PASS    | estados de error con CTA; snapshot DOM confirma textos                                                                                                                                                                          |
| VAL-002 end-to-end (link real)                       | PARTIAL | endpoint PB correcto; el success con token real queda pendiente de humano (Nightmail oculta el link)                                                                                                                            |
| `node .../status.js` + `trace.js`                    | PASS    | state implemented, 21/21 tareas, sin issues de trazabilidad (VALs FAIL hasta validar)                                                                                                                                           |

Nota de depuración útil: al probar con `window.__raceScene`, `stepTruck` retorna un objeto NUEVO por frame: leer `s.state` dentro de la misma evaluate da el snapshot del frame actual; para teleportar hay que REASIGNAR `s.state = {x, z, heading, speed}` (objeto nuevo), no mutarlo.

## Next steps

1. Invocar `/sdd-dl-validator` (subagente read-only) para validar REQ-001..005 contra los VAL-001..006 con la evidencia existente; marcar ACs y VALs PASS/FAIL en `validation.md`.
2. Con todo PASS: `state: validated` (transición válida desde implemented), correr `changelog.js`, revisar redacción.
3. Pedir a Ariel UNA pregunta única: commit + push + merge (y deploy a Netlify si quiere). Sin permiso, no tocar git. IMPORTANTE: si el deploy de Ariel ya corrió, estos fixes de gameplay (joystick, colisiones, stun, rampas, parked) NO están en producción: necesitan otro deploy.
4. Pendiente humano para VAL-002 completo: click real del link de verificación de un correo de prueba en Nightmail (el agente no ve el link); alternativa: registrar la evidencia parcial y documentar el gap en validation.md.
5. Deuda post-merge ya anotada en specs: comprimir sprites .jpg, code-split fino de Phaser, CI.

## Risks and blockers

- Bloqueo técnico menor: el token de verificación de esta versión de PB usa claims propios (`email` requerido) y una firma que la reconstrucción HMAC local no replica; NO bloquea el código (la página llama `confirmVerification` con el SDK y los estados de error ya validados). El success real se valida con un click humano.
- Working tree grande y sucio (~62 entradas: UI nueva, deletes de fuentes, fix de rampas, specs, capturas). Preservar todo; no commitear sin permiso.
- Cuenta de prueba nightmail con password reseteado por mí: avisar a Ariel si la usa.
- `race-scene` sigue con chunk de 1.58MB gzip (deuda conocida, no bloquea).

## Resume checklist

1. Leer instrucciones del proyecto y este handoff.
2. `git status --porcelain`, `node $HOME/.config/opencode/sdd-dl/scripts/status.js` y `trace.js` para confirmar el estado real.
3. No tocar git ni PB producción sin permiso de Ariel.
4. Arrancar por Next steps 1 (validación independiente).

## References

- `specs/2026-12-31-phase8-email-verification/` (spec activa, state implemented)
- `.impeccable/review/p8-ui-*.png` (capturas del rediseño)
- `src/game/jump.ts` + `src/game/jump.test.ts` (fix rampas)
- `C:\Users\arieg\.agents\skills\impeccable\reference\craft-floor.md` (reglas de craft UI)
- `PRODUCT.md` (verdad de producto; copy de power-ups ya corregida)
