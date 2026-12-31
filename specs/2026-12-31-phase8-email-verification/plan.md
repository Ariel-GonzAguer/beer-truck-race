# Plan

## TASK-001 (REQ-003) — Grid de carrera con bots

- [x] 1.1. Extraer `botCount` y `gridTotal` a nivel de componente en `room-page.tsx` (antes el cálculo vivía dentro de `onStartRace`).
- [x] 1.2. Reemplazar el guard silencioso `humanSeats < 2` por `gridTotal < 2` en `onStartRace` y en el `disabled` del botón.
- [x] 1.3. Hint visible "Need at least 2 racers on the grid (humans or bots)." cuando el grid es chico.
- [x] 1.4. Verificar typecheck/lint/tests (48/48) tras el cambio.

## TASK-002 (REQ-001) — Página `/verify`

- [x] 2.1. Crear `src/pages/verify.tsx`: leer `?token` de la URL, `confirmVerification(token)` con el SDK `pb`.
- [x] 2.2. Estados: verifying (spinner con identidad), success (mensaje + CTA `/login`), error (mensaje + CTA `/login`).
- [x] 2.3. Estilo Brewpub (tokens CSS existentes), sin placeholders genéricos.
- [x] 2.4. Correr `pnpm exec waku router typegen` y verificar que la ruta quede registrada.

## TASK-003 (REQ-002) — Login con cuenta no verificada

- [x] 3.1. Detectar en `login-form.tsx` el fallo 403 de cuenta no verificada (status del error en `use-auth-store`).
- [x] 3.2. Mostrar mensaje específico + CTA "Re-send verification email" que llama `requestVerification(email)`.
- [x] 3.3. Confirmar "Check your inbox" tras el reenvío; error genérico de credenciales sin cambios.

## TASK-004 (REQ-004) — Rediseño Brewpub de la UI de pantallas

- [x] 4.1. Tokens y componentes en `styles.css`: paleta Brewpub completa, `.card`, `.btn-primary/ghost/danger`, `.field`, `.field-label`, `.section-label`, `.chalk-tag`, `.link-fine`, focus ring, scrollbar, selection, checkbox con accent.
- [x] 4.2. Iconos SVG propios en `src/components/icons.tsx` (stroke 1.75, currentColor, JSDoc con @example): Truck, Finish, Garage, Ticket, Drivers, Trophy, Podium, Clock, Wheel, Mail, Check, Alert.
- [x] 4.3. `site-header.tsx` sin emoji: marca con IconTruck, usuario con iniciales y logout con IconDoor.
- [x] 4.4. `_layout.tsx`: header sticky con blur sutil, ancho `max-w-3xl`, footer discreto.
- [x] 4.5. `index.tsx`: hero Brewpub nocturno con tagline chalk + banda "tap wall" de power-ups con sprites redondos y efectos reales (turbo/bomba/charco/crecimiento) según `powerups.ts`; links a Lobby y How to play.
- [x] 4.6. `login-form.tsx`: card única con labels, error con icono Alert en tinte danger, campo con focus ring amber, placeholder con contraste, welcome state con Check, modo alternado con link.
- [x] 4.7. `verify-status.tsx`: card centrada con icono por estado (Mail/Check/Alert) y CTA full-width.
- [x] 4.8. `lobby-page.tsx`: split 2 columnas (host/join) + lista de salas full-width con empty state y estado de carga; alerta de error con Alert.
- [x] 4.9. `room-page.tsx`: header con código chalk copiable (Copy), asientos con avatar de iniciales, pill de ready, hint de grid con Alert, host controls; textos con caracteres correctos (sin mojibake).
- [x] 4.10. `profile-page.tsx`: banda de stats con iconos (Flag/Trophy/Podium/Clock) y resultados con medallas por posición (win/steel/malt) y fecha; empty state.

## TASK-005 (REQ-005) — Correcciones urgentes de gameplay

- [x] 5.1. `src/game/touch-input.ts`: vector compartido (steer/throttle), `joystickVector` y `isTouchDevice`, mismo patrón que el controlador de adn.
- [x] 5.2. `src/components/touch-controls.tsx`: joystick con knob (bottom-left, safe-area), montado en `race-canvas.tsx` solo en dispositivos táctiles.
- [x] 5.3. `race-scene.ts` `readInput`: teclado + vector táctil, y gate de stun; eliminados los handlers de drag en canvas (pointerActive/pointerX).
- [x] 5.4. `truck-physics.ts` `resolveTruckPair`: separación a lo largo de la normal (radio 2 × TRUCK_RADIUS) con damp 0.85; colisiones humano vs bots/remotos en update y bot vs bot/humano en stepBots.
- [x] 5.5. Malta: `MALTA_STUN_MS` 1500 → 500; stun del humano (input neutral + speed=0 + tint), renovación de `botStuns` al hit y congelado de interpolación de remotos (`remoteStuns`).
- [x] 5.6. Hint del HUD móvil actualizado a "Drive with the joystick · Tap the button for power-ups"; 3 tests nuevos de `resolveTruckPair` (64/64).
- [x] 5.7. Bug de vueltas extra reportado por Ariel: los bots terminados circulaban indefinidamente (comentario "never freeze as an obstacle"). Fix: `BotDriver.stopAtMs` (finish + 2000ms): coast sin gas volanteando hacia el infield y luego parked congelado (speed 0, lap 3); test de 65/65.
