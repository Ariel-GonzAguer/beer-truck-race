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
- [x] Matchmaking: sala espera hasta 8 slots, rellena con bots si faltan humanos, y arranca cuando el host lanza (implementado en Phase 5: `botsFill` + `races.botCount`; evidencia en DB).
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
- [x] Race results escritos a `race_results` y stats agregadas a `player_stats` al finalizar cada carrera (implementado en Phase 6; filas verificadas en DB).
- [x] Pantalla de resultados con podio y records; perfil con stats del jugador (/profile).
- [x] Validación manual: carrera completa con power-ups + records persistidos y visibles en perfil.

## Phase 7 — Polish de UI e identidad cervecera

- [x] Identidad visual completa: paleta cervecera, tipografía, logo y arte de UI generados con nano banana.
- [x] Pulido de todas las pantallas (login, lobby, HUD, resultados, perfil): spacing, jerarquía, estados vacíos, errores, responsive mobile.
- [ ] Animaciones de UI (transiciones entre pantallas, feedback de acciones) con la skill `impeccable`.
- [x] Accesibilidad: navegación por teclado, contraste, roles ARIA en el shell.
- [x] Validación manual: pasada completa de la app en mobile y desktop con look final.

## Phase 9 — Circuito extenso con curvas

- [x] Nueva pista extensa con curvas (trazado ~2x del yard actual, curvas en S y horquilla) que reemplaza `brewery-yard` como pista por defecto; la vieja queda jugable para QA local.
- [x] Paredes de curvas como cadenas de AABBs (sin física nueva); ramps y power-up pads sobre los tramos rectos.
- [x] `BOT_ROUTE` con waypoints densos en las curvas: los bots no cortan el pasto ni se traban.
- [x] Checkpoints ≥ 4 con gates visuales propios; ampliar `checkpointIndex` (zod + campo PB) si hace falta.
- [x] Minimapa y arco de salida generados desde los datos del track (nada hardcodeado al ring actual).
- [x] Validación manual: 3 vueltas completas con 7 bots, ramps y power-ups; 60 FPS en 390×844.

## Phase 10 — Dos pistas nuevas

- [x] Selector de pista en la creación de sala (host); `rooms.trackId` en PocketBase (migración `1798833400`) + zod `trackIdSchema` con fallback seguro.
- [x] Pista 2 y pista 3: "neon-docks" (estilo cyberpunk, reemplaza la propuesta "dockside", decisión de Ariel 2027-01-01) y "hops-hills" (laderas de lúpulo), assets nuevos por pista.
- [x] Tema visual por pista (piso/cielo/luces/acento) + hileras de lúpulo 3D medio-sólidas y líneas de borde continuas (change log v2 de la spec).
- [x] Logo Gato Rojo Lab a pantalla completa en el conteo y sin flashes de estado (change log v3/v4).
- [x] Validación manual: carrera online completa en cada pista nueva con bots (race_results verificados).

## Phase 13 — PWA: service worker y versionado

- [ ] Service worker (network-first en navegaciones con fallback offline, cache-first en /assets/, SWR en estáticos, /version.json siempre red) registrado solo en producción.
- [ ] Manifiesto PWA (instalable, identidad Brewpub) y fallback offline.html.
- [ ] Version checker: constante `version` + `/version.json` estampado por build + banner de actualización con reload (patrón pasaporte-birra-web, versión remota estática en vez de Firestore).
- [ ] Validación manual: SW registrado, offline fallback y banner de nueva versión en producción.

## Phase 11 — UI videojera

- [ ] Landing y shell con presencia arcade: hero animado, botones chunky, hover/press con juice (CSS, sin dependencias nuevas).
- [ ] HUD race-feel: velocímetro con aguja, flash de vuelta completada, animación al cambiar de posición, countdown 3-2-1-GO con bounce.
- [ ] Resultados con podio animado y medallas; transiciones entre pantallas.
- [ ] Mantener tokens Brewpub, contraste AA y todos los `data-testid`.

## Phase 12 — Cuatro vehículos más

- [ ] 4 vehículos nuevos (propuesta: carro-cerveza, kart de barril, furgón de reparto, moto de reparto) con meshes y sprites propios.
- [ ] Stats por vehículo (velocidad punta, aceleración, giro) dentro de ±10% del truck actual; radio de colisión constante para que las colisiones no cambien.
- [ ] Elección de vehículo por jugador (perfil o sala): campo nuevo en PB + zod + plumbing hasta la escena; bots eligen tipo por `botSeed` (determinista).
- [ ] Validación manual: carrera con los 5 vehículos visibles, distinguibles y balanceados.
