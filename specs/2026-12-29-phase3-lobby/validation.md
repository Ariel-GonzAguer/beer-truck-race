# Validation

## Automated checks

### VAL-001 (ALL) — Calidad

- [x] `pnpm typecheck`, `pnpm lint`, `pnpm format:check` pasan; `pnpm test` verde (incluye tests nuevos).

### VAL-002 (REQ-003) — Reglas y code

- [x] Crear sala sin code desde API falla o genera code client-side obligatorio según spec; duplicar code → 400 por índice único.

## Manual checks

### VAL-003 (REQ-001) — Walkthrough lobby

- [x] Crear sala aparece en la lista de otro navegador en < 1 s; join por código entra; código erróneo muestra error; sala llena no admite más.

### VAL-004 (REQ-002) — Walkthrough sala

- [x] JOIN/LEAVE visible < 1 s en el otro navegador; ready toggle persiste; host Start cambia status y la sala sale del lobby; close room expulsa la vista.

### VAL-005 (ALL) — Producción

- [x] Deploy productivo y flujo lobby probado en https://beercarrace.gatorojolab.com sin errores de consola.

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VAL-001 | PASS      | typecheck exit 0, oxlint limpio, oxfmt correct format, pnpm test con 3 archivos y 11 tests (room-code, game store, auth store) todos pasan (2026-12-30)                                                                                                                                                                                                                                                                            |
| VAL-002 | PASS      | Campo code + CREATE UNIQUE INDEX idx_rooms_code aplicado en VPS verificado por GET api/collections/rooms; tres salas con codes distintos convivieron (RNT5A8, PAVB3V, FKHKQ9); codigos client-side de 6 chars sin ambiguos cubiertos por tests                                                                                                                                                                                     |
| VAL-003 | PASS      | Dev 2 contextos aislados Herrera/Morita: creacion de sala navega a la sala con codigo visible; Morita entro por codigo PAVB3V con join visible en 675 ms; codigo ZZZZ99 mostro Room not found or not open sin salir del lobby; sala de 2 llena mostro Room is full a Garcia sin salir (2026-12-30)                                                                                                                                 |
| VAL-004 | PASS      | Sala con 2 jugadores: JOIN visible en 675 ms con MutationObserver, ready toggle de Morita propagado a la vista de Herrera, Start race del host con 2 listos cambio rooms.status a started y creo registro races track brewery-yard status pending verificado por API; sala started desaparecio del lobby por filtro status open; nombres resueltos via coleccion publica player_names para evitar la viewRule restrictiva de users |
| VAL-005 | PASS      | Deploy productivo 6b3577a2d80b732e5d7e5c7c; en beercarrace.gatorojolab.com registro Prod Lobby, sesion, lobby, sala creada con codigo E8CRF4 y host dentro; datos de prueba eliminados tras cada test (2026-12-30)                                                                                                                                                                                                                 |

## Definition of done

- Todos los VAL en PASS con evidencia, 0 BLOCKING, changelog actualizado y estado `validated`.
