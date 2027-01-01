# Requirements

## Scope

Phase 9 del roadmap: una pista extensa con curvas (trazado ~2x del yard actual, curvas en S y horquilla) que reemplaza a `brewery-yard` como pista por defecto. Incluye el paso de la geometría de pista a datos (`TrackData` v2: road strips, ruta de bots y pads de power-up por pista), bots que siguen el nuevo trazado, checkpoints >= 4 con schema actualizado, visual 3D data-driven (asfalto rotado, bordes, arco, gates) y minimapa que pinta el trazado real. La pista vieja queda jugable para QA local. NO incluye: pistas nuevas adicionales (Phase 10), selector de pista en el lobby (Phase 10), UI videojera (Phase 11), vehículos nuevos (Phase 12).

## Requirements

### REQ-001 — Pista extensa "grand-circuit" como default, data-driven

La carrera por defecto (local y online) se corre en una pista extensa con curvas definida íntegramente como datos; `brewery-yard` queda jugable para QA.

**Acceptance criteria**:

- [x] Existe una pista nueva con bounds ~2x el yard actual, al menos 4 curvas (incluidas curvas en S y una horquilla) y tramos rectos largos, definida en `src/game/track.ts` como datos (sin lógica ad-hoc en la escena).
- [x] La geometría viaja en `TrackData`: lista de strips de asfalto (posición, tamaño, ángulo), paredes (AABBs, con cadenas cortas en curvas), obstáculos/solids, ramps, checkpoints (>= 4), gates visuales, spawn, botSpawns (8 slots), ruta de bots y pads de power-up, todos por pista.
- [x] `getTrack(id)` devuelve la pista por id; la carrera online usa `races.trackId` y la local permite elegir pista por query param (`?track=`), con `grand-circuit` como default y `brewery-yard` disponible.
- [x] La ruta de bots, los pads de power-up y el minimapa se leen de la pista activa (ya no del const de módulo ni del ring hardcodeado).

### REQ-002 — Bots, vueltas y sync correctos en la pista nueva

El loop de carrera funciona completo en el trazado con curvas: bots, laps, checkpoints y publicación de estado.

**Acceptance criteria**:

- [x] Los bots siguen la ruta de la pista activa (waypoints densos en curvas): en 3 vueltas no cortan el infield ni se traban en las horquillas (verificación manual + test unitario del seguimiento de ruta).
- [x] Las 8 posiciones de grilla y hasta 7 bots arrancan detrás del arco, en fila, sin solaparse.
- [x] El lap tracker completa vueltas cruzando el arco hacia adelante tras los checkpoints en orden; con >= 4 checkpoints el valor `checkpointIndex = checkpoints.length` sigue publicándose sin ser rechazado (zod `raceStateSchema.checkpointIndex` y campo PB ampliados al máximo del nuevo track).
- [x] Una carrera online publica `lap`/`checkpointIndex`/`position`/`finished` correctos en `race_states` durante toda la vuelta (incluido el tramo final) sin errores de validación.

### REQ-003 — Visual y minimapa generados desde los datos del track

La escena y el HUD pinta la pista activa sin hardcodes del ring.

**Acceptance criteria**:

- [x] El asfalto se pinta desde los strips del track (planos rotados con `rotationY` para curvas), con líneas de borde por strip y repeticiones de textura ajustadas.
- [x] El arco de salida (meta + chequera), los chevrons de dirección y las rampas se ubican desde los datos del track activo.
- [x] El minimapa del HUD dibuja los strips de asfalto, rampas, obstáculos, pads, gates y la chequera de la pista activa; el marcador del jugador y de la meta coinciden con la vista 3D.
- [x] Nada de `ROAD_CENTER_X/Z`, `START_LINE_X` ni consts del ring quedan consumidos fuera de la definición de cada pista (las consts migran dentro de la data de cada pista).

### REQ-004 — Rendimiento y jugabilidad

La pista extensa mantiene la calidad de juego actual.

**Acceptance criteria**:

- [x] Carrera offline de 3 vueltas con 7 bots en la pista nueva: 60 FPS en desktop y jugable en 390×844 (mismo frame budget que el yard actual o mejor; sin freeze al cargar).
- [x] Ramps y power-ups funcionan en la pista nueva: las 4 rampas lanzan y aterrizan, los pads llenan el slot y los efectos aplican.
- [x] La física no cambia: misma `stepTruck`, colisiones y resolución entre trucks (las curvas son solo geometría de paredes).

## Assumptions

- Curvas aproximadas con cadenas de AABBs cortos (~2-3 unidades) solapados: sin física nueva (circleVsAabb queda intacto).
- Strips de asfalto rotados vía `rotationY` de los planos del World3D (ya probado con meta/chevrons).
- La pista nueva se llama `grand-circuit` en el código (nombre interno, puede cambiarse después sin tocar specs).
- `raceStateSchema.checkpointIndex` y el campo PB se amplían a `max(7)` (holgado para cualquier track de este proyecto) en vez de acoplarlos al número exacto de checkpoints.
- Tema visual de la pista: mismo yard cervecero ampliado (paredes del predio, pilas de cajas/barriles como props), sin arte nuevo por ahora.
- La vista online mantiene el flujo actual: todos los jugadores de la sala corren la pista del race record (`trackId`), que a partir de esta fase es `grand-circuit` en las salas nuevas.

## Open questions

- ¿Conviene renombrar la pista vieja de `brewery-yard` a algo tipo `short-loop` cuando deje de ser default? (cosmético, se decide en implementación).

## Clarifications

- **BLOCKING resuelto fuera de la sesión**: la decisión "reemplaza brewery-yard como default" ya está en el roadmap aprobado por Ariel (Phase 9, primer ítem), no es un hallazgo nuevo.
- **IMPORTANT resuelto por inferencia**: el nombre interno `grand-circuit` es un detalle de código, no de producto; no bloquea.
- **OPTIONAL asumido**: tema visual sin arte nuevo; se lista en Assumptions.

## Change log

- 2026-12-31: Spec creada con 4 REQs y 8 VALs. Sin cambios post-aprobación todavía.

## Decisions

- **TrackData v2**: la geometría viaja 100% en datos por pista (road strips, route, pickups, gates, spawn); la escena y el minimapa son renderers genéricos. Habilita Phase 10 sin tocar escena.
- **Curvas = cadenas de AABBs + strips rotados**: reutiliza la física y los planos rotados existentes; cero dependencias nuevas.
- **Schema holgado**: `checkpointIndex` max(7) en zod y PB para no volver a tocarlo por cada track nuevo.
- **Default switch**: las salas nuevas arrancan en `grand-circuit`; `brewery-yard` queda accesible vía `?track=brewery-yard` (local) y sigue siendo un track válido en PB.

## Context

- `BOT_ROUTE` y `PICKUP_SPOTS` son consts de módulo hoy (`src/game/track.ts`), consumidos por `bot-driver.ts` y `race-hud.tsx`: migran a campos de `TrackData` (`route`, `pickups`).
- El asfalto actual se pinta con 4 strips fijos en `race-scene.ts` (~línea 240) y el minimapa dibuja outer/inner rects con `ROAD_CENTER_X/Z` (`race-hud.tsx` ~línea 146): ambos pasan a iterar los strips del track.
- `finishGate` = `spawn.x + START_LINE_OFFSET` con z-range = ancho del asfalto: funciona en cualquier recta; el spawn del nuevo track debe ser una recta larga detrás del arco.
- `botWaypoint` (bot-driver) avanza por waypoints con `LOOKAHEAD` 10 y lane offsets ±1.4/±2.8/±4.2: en curvas el paso entre waypoints debe ser <= ~6 unidades para que el controlador no corte.
- El campo PB `race_states.checkpointIndex` quedó en `max: 3` (hot patch 2026-12-31); esta fase lo sube a 7 con la misma mecánica (PATCH caliente + migración).
- Ramps: `insideRamp` orienta por `dir` (e/w/n/s); colocarlas solo en tramos rectos con la dirección correcta.
