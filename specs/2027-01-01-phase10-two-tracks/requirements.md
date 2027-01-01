# Requirements

## Scope

Phase 10 del roadmap: dos pistas nuevas (`neon-docks`, tema cyberpunk, y `hops-hills`, tema cervecero) más el selector de pista para el host al crear la sala. Incluye el campo `rooms.trackId` en PocketBase, el contrato `getTrack`/zod con fallback seguro, el tema visual por pista (texturas propias) y la validación local y online de cada pista nueva. NO incluye: UI videojera (Phase 11), vehículos nuevos (Phase 12), editor de pistas, ni cambios de física.

## Requirements

### REQ-001 — Selector de pista del host y persistencia en la sala

El host elige la pista al crear la sala desde el lobby; la sala y la carrera que genera respetan esa elección.

**Acceptance criteria**:

- [ ] El formulario de crear sala en el lobby ofrece un selector de pista con las tres pistas de carrera (`grand-circuit`, `neon-docks`, `hops-hills`), con `grand-circuit` preseleccionada; `brewery-yard` no aparece en el selector.
- [ ] La sala guarda la pista elegida en un campo nuevo `rooms.trackId` (PB texto opcional con default `grand-circuit`, con migración versionada en la VPS); el zod `roomSchema` lo expone.
- [ ] Todos los jugadores de la sala ven el nombre de la pista elegida en la página de la sala.
- [ ] Al lanzar la carrera, el race record se crea con el `trackId` de la sala; si el campo falta o tiene un id desconocido, cae al default (`grand-circuit`) sin romper la sala.

### REQ-002 — Pista nueva "neon-docks" (estilo cyberpunk)

Existe una segunda pista de carrera jugable de punta a punta, definida como datos, con estética cyberpunk (asfalto húmedo, neones cian/magenta, skyline nocturno).

**Acceptance criteria**:

- [ ] `neon-docks` existe en `src/game/track.ts` como `TrackData` completo (road strips, bounds, walls, obstacles, solids, barrels, ramps, checkpoints >= 3 con gates, spawn, botSpawns de 8 slots, route cerrada, pickups, chevrons).
- [ ] El trazado es distinto de `grand-circuit` y `brewery-yard`: al menos una recta larga de salida y dos curvas de sentido opuesto; la salida queda en recta con el arco delante del spawn.
- [ ] El tema cyberpunk es visible (piso con reflejos neón, cielo con skyline/neones, acento de color cian/magenta) y propio de esta pista.
- [ ] Los 7 bots completan 3 vueltas siguiendo la `route` sin trabarse ni cortar el infield; las 8 posiciones de grilla arrancan sin solaparse.
- [ ] Ramps y pads de power-up están sobre tramos rectos y funcionan (lanzar, aterrizar, llenar slot).

### REQ-003 — Pista nueva "hops-hills" (laderas de lúpulo)

Existe una tercera pista de carrera jugable de punta a punta, definida como datos.

**Acceptance criteria**:

- [ ] `hops-hills` existe en `src/game/track.ts` como `TrackData` completo con la misma completitud que `neon-docks`.
- [ ] Hileras de lúpulo 3D en el infield (fuera del asfalto), medio-sólidas: el camión las atraviesa pero con fuerte freno (avanza muy lento dentro y puede salir); los bots no se ven afectados.
- [ ] El trazado es distinto de las otras tres pistas: al menos una horquilla amplia y una curva en S, con la salida en recta.
- [ ] Los 7 bots completan 3 vueltas siguiendo la `route` sin trabarse ni cortar el infield; las 8 posiciones de grilla arrancan sin solaparse.
- [ ] Ramps y pads de power-up están sobre tramos rectos y funcionan (lanzar, aterrizar, llenar slot).

### REQ-004 — Contrato de pistas con fallback, tema visual por pista y evidencia

El código y la UI tratan las pistas por id con fallback seguro, cada pista tiene su tema visual, y hay evidencia automática y manual.

**Acceptance criteria**:

- [ ] `TRACK_IDS` exporta todos los ids válidos; `getTrack(id)` resuelve las cuatro pistas y cae al default con ids desconocidos o vacíos.
- [ ] Los schemas zod de `races.trackId` y `rooms.trackId` usan un enum de ids válidos con fallback al default en vez de `z.string()` abierto (un trackId desconocido en un registro de PB no rompe el parseo).
- [ ] Cada pista define su tema visual en `TrackData` (textura de piso y cielo propias, acento de color) y la escena y el minimapa lo leen de la pista activa; HUD y minimapa muestran el nombre de la pista activa.
- [ ] Las líneas de borde del asfalto son continuas (sin cortes en juntas de strips) y claramente visibles en las cuatro pistas.
- [ ] Tests unitarios para `dockside` y `hops-hills`: forma del track (checkpoints, 8 botSpawns, route cerrada) y bots que completan 3 vueltas mayormente sobre el asfalto (>85% on-road), más el fallback de `getTrack`/zod con ids desconocidos.
- [ ] La batería (`typecheck`, `test`, `lint`, `format:check`, `build`) pasa y hay QA local y online registrada en cada pista nueva.

## Assumptions

- Nombres internos `neon-docks` y `hops-hills`; `neon-docks` reemplaza la propuesta "dockside" del roadmap con tema cyberpunk (decisión de Ariel, 2027-01-01).
- `brewery-yard` queda solo para QA local (`?track=brewery-yard`), fuera del selector público.
- Assets por pista: texturas de piso y cielo nuevas por pista (2 archivos JPG por pista en `public/sprites/`), incluida la estética neón/skyline de `neon-docks`; reuse del resto (asfalto, barriles, cajas, camiones, power-ups).
- El selector vive en el formulario de crear sala del lobby (lectura literal del roadmap); no se agrega edición de pista dentro de la sala ya creada.
- Sin cambios de física, sincronización, checkpoints (max 7) ni dependencias nuevas.
- El tema de cada pista es solo visual: los colores de acento de gates y HUD salen del `theme` del track activo.

## Open questions

- ¿Querés que la pista elegida se pueda cambiar en la sala antes de arrancar (requiere update realtime de `rooms.trackId` por el host)? Hoy queda fuera de alcance.

## Clarifications

- **BLOCKING resuelto por roadmap aprobado y decisión de Ariel**: `hops-hills` y la ubicación del selector ("en la creación de sala") vienen del roadmap aprobado; `neon-docks` reemplaza la propuesta `dockside` por una pista cyberpunk (pedido de Ariel en la revisión de la spec, 2027-01-01).
- **IMPORTANT resuelto por inferencia**: dónde se persiste la pista elegida: sin campo en `rooms` la sala no podría propagarla a todos los jugadores ni a la carrera; se agrega `rooms.trackId` siguiendo el mismo mecanismo que `races.trackId`.
- **OPTIONAL asumido**: texturas propias por pista (piso y cielo) en vez de arte nuevo por props; se lista en Assumptions.

## Change log

- 2027-01-01: Spec creada con 4 REQs.
- 2027-01-01: `dockside` (muelle de carga) reemplazada por `neon-docks` con tema cyberpunk a pedido de Ariel, antes de la aprobación. Motivo: preferencia de Ariel. Alcance: REQ-002, Assumptions, Context, plan TASK-003/005/006/007 y VAL-005/006/009 renombrados y re-tematizados. VALs afectados: ninguno ejecutado todavía.
- 2027-01-01 (post-validación 9/9 PASS, pedido de Ariel): se agrega alcance visual y de gameplay. (1) Hileras de lúpulo 3D en el infield de `hops-hills`, medio-sólidas: se atraviesan pero con fuerte freno (cruce muy lento), decorativas para bots. Alcance: REQ-003 (criterio nuevo), `TrackData.rows` opcional, freno en `stepTruck`, textura de follaje, render en escena, tests. VAL nuevo: VAL-010. (2) Líneas de borde continuas y más visibles en las cuatro pistas (hoy se cortan en las juntas de strips). Alcance: REQ-004 (criterio nuevo), `TrackData.edgeLines` derivadas de la route, render en escena. VAL nuevo: VAL-011. VALs 001-009 no se invalidan (el freno de hileras no toca asfalto ni bots; las líneas son una mejora del render existente).
- 2027-01-01 (change log v3, pedido de Ariel): el overlay del conteo pre-carrera muestra el logo de Gato Rojo Lab (`public/gatoRojoLab.png`) cubriendo toda la pantalla y los números del conteo en negro (inline, porque `.chalk` pisa el color). Alcance: `race-hud.tsx` CountdownOverlay. VAL nuevo: VAL-012. No invalida VALs previos.
- 2027-01-01 (change log v4, bugfix urgente de Ariel): el overlay del conteo ahora cubre también el hueco de carga (el módulo de conteo expone `countdownLive()`; el overlay muestra el logo desde el primer paint en vez de flashear la pista), y las secciones protegidas (perfil, sala, lobby, header) muestran un loader mientras la sesión se resuelve (`authReady` en `use-auth-store`) en vez de flashear la UI de "Log in". Alcance: `countdown.ts`, `race-hud.tsx`, `use-auth-store.ts`, `profile-page.tsx`, `room-page.tsx`, `lobby-page.tsx`, `site-header.tsx`. VAL nuevo: VAL-013. No invalida VALs previos.

## Decisions

- **Pista en `TrackData`**: replicar el patrón de Phase 9 (geometría 100% en datos, escena y minimapa genéricos); las pistas nuevas solo agregan consts y un campo `theme`.
- **`rooms.trackId` opcional con default**: agregar el campo en PB sin romper salas viejas (default `grand-circuit`), y fallback en cliente.
- **zod con `.catch(DEFAULT_TRACK)`**: el trackId se valida contra ids conocidos y cualquier valor raro cae al default en vez de descartar el registro.
- **Tema cyberpunk en `neon-docks`**: paleta neón cian/magenta, asfalto húmedo con reflejos y skyline nocturno, solo a nivel de texturas de piso/cielo y acento del `theme`; sin física ni props nuevos obligatorios.
- **QA local + online**: local `?track=neon-docks` y `?track=hops-hills` con 7 bots; online creando una sala real con el selector y corriendo con bots.

## Context

- `src/game/track.ts` ya expone `TrackData` v2, `GRAND_CIRCUIT`, `BREWERY_YARD`, `DEFAULT_TRACK`, `getTrack`, `wallChain`, `roadFromRoute`, `arcPoints`, `linePoints`.
- `src/components/room-page.tsx` (~línea 228) crea races con `trackId: "grand-circuit"` hardcodeado; debe pasar a `room.trackId` con fallback.
- `src/components/lobby-page.tsx` (~línea 38) tiene el formulario de crear sala (`name`, `maxPlayers`, `botsFill`); `use-lobby-store.ts` `createRoom(...)` crea el registro en `rooms`.
- `rooms` en PB: colección con `owner`, `name`, `status`, `maxPlayers`, `botsFill`, `code`; sumar `trackId` (text, opcional, default `grand-circuit`) vía PATCH caliente + migración en `/var/lib/pocketbase/pb-beer-race/pb_migrations/`.
- `raceSchema.trackId` y `roomSchema` viven en `src/lib/pb.ts`; `getTrack` ya tiene fallback al default.
- La escena (`src/game/race-scene.ts`) carga texturas fijas (`ground-grass.jpg`, `sky-dusk.jpg`); pasan a leerse del `theme` del track activo.
- QA local usó `?track=` y `?bots=0..7`; el validador independiente audita `.impeccable/validation/` y `race_states` reales.
