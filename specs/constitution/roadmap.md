# Roadmap

## Phase 1 — Scaffold: Waku + Phaser + Zustand + oxlint/oxfmt

- [x] Proyecto Waku + TypeScript + pnpm inicializado con Phaser client-only y Zustand integrado.
- [x] oxlint y oxfmt configurados y pasando; scripts `lint`, `format`, `typecheck` en package.json.
- [x] Build de Waku en local pasa (`pnpm build`) y despliega en Netlify con preview verde.
- [x] Layout responsive mobile-first con una página de prueba que monta la escena Phaser de demo.

## Phase 2 — PocketBase: auth, colecciones y reglas

- [x] PocketBase en la VPS con colecciones `users`, `rooms`, `room_players`, `races`, `race_results`, `player_stats` y reglas de API por colección.
- [x] Login/registro/logout funcionando en el frontend con SDK PocketBase y sesión persistente.
- [x] Cliente tipado `src/lib/pb.ts` con zod para payloads, y tests de units del cliente.
- [x] Realtime verificado: suscripción a una sala demo refleja cambios en < 500 ms entre 2 navegadores.

## Phase 3 — Lobby, matchmaking y salas realtime

- [x] Lobby con lista de salas abiertas, crear sala, unirse por código y salir.
- [ ] Matchmaking: sala espera hasta 8 slots, rellena con bots si faltan humanos, y arranca cuando el host lanza (relleno de bots llega en Phase 5).
- [x] `room_players` sincronizada por realtime: JOIN/LEAVE visibles en < 1 s.

## Phase 4 — Carrera core: física, pista y HUD

- [x] Escena de carrera Phaser con **World3D 3D**: pista plana con obstáculos, controles teclado (WASD/flechas) y touch (joystick virtual + botón de uso de power-up), cámara persecutora.
- [x] Pista con paredes, checkpoints, vueltas y detección de fin de carrera (3 vueltas).
- [x] HUD React (posición, vuelta, mini-map, power-up actual) reactivo vía Zustand.
- [x] Validación manual: carrera offline contra bots jugable de punta a punta.

## Phase 5 — Sync online + bots autoritativos

- [x] Estado de carrera sincronizado por PocketBase realtime a ~12 Hz con interpolación client-side.
- [x] Bots simulados deterministas client-side (misma física + semilla compartida en races.botSeed), decidido con Ariel: cero escritura de bots, sin desyncs por diseño.
- [x] Reconciliación básica (buffer 100 ms, snap > 3 unidades) y latencia tolerada hasta 150 ms sin teleports.
- [x] Validación manual: 2 humanos + 6 bots en la misma carrera sin desyncs bloqueantes.

## Phase 6 — Power-ups cerveceros y records

- [x] Power-ups: Lúpulo (turbo), Malta (escudo), Agua (pistola de spray que frena rivales), Levadura (crece y aplasta). Generados con nano banana.
- [ ] Race results escritos a `race_results` y stats agregadas a `player_stats` al finalizar cada carrera.
- [x] Pantalla de resultados con podio y records; perfil con stats del jugador (/profile).
- [x] Validación manual: carrera completa con power-ups + records persistidos y visibles en perfil.

## Phase 7 — Polish de UI e identidad cervecera

- [ ] Identidad visual completa: paleta cervecera, tipografía, logo y arte de UI generados con nano banana.
- [ ] Pulido de todas las pantallas (login, lobby, HUD, resultados, perfil): spacing, jerarquía, estados vacíos, errores, responsive mobile.
- [ ] Animaciones de UI (transiciones entre pantallas, feedback de acciones) con la skill `impeccable`.
- [ ] Accesibilidad: navegación por teclado, contraste, roles ARIA en el shell.
- [ ] Validación manual: pasada completa de la app en mobile y desktop con look final.
