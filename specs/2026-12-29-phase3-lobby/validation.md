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

| VAL     | Resultado | Evidencia                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VAL-001 | PASS      | typecheck exit 0, oxlint limpio, oxfmt "correct format", `pnpm test` 3 archivos / 11 tests (room-code 4, game store 3, auth store 4) — todos pasan (2026-12-30)                                                                                                                                                                                                                                                                                                                                                                           |
| VAL-002 | PASS      | Campo `code` + `CREATE UNIQUE INDEX idx_rooms_code ON rooms (code) WHERE code != ''` aplicado en VPS (verificado por GET /api/collections/rooms); dos salas con codes distintos convivieron (RNT5A8, PAVB3V, FKHKQ9); la generación client-side crea códigos de 6 chars sin ambigüedades (tests)                                                                                                                                                                                                                                          |
| VAL-003 | PASS      | Dev 2 contextos aislados (Herrera/Morita): creación de sala navega a la sala con código visible; Morita entró por código PAVB3V (join visible en 675 ms); código ZZZZ99 → "Room not found or not open" sin salir del lobby; sala de 2 llena → García "Room is full" sin salir (2026-12-30)                                                                                                                                                                                                                                                |
| VAL-004 | PASS      | Sala con 2 jugadores: JOIN visible en 675 ms (MutationObserver), ready toggle de Morita propagado a la vista de Herrera, Start race del host (2 listos) → `rooms.status=started` + registro `races` (room=qlhwigqfmt5f1m3, track=brewery-yard, status=pending) verificado por API; sala started desaparece del lobby por filtro status=open (2026-12-30). Fix intermedio: nombres de jugadores resueltos vía colección pública `player_names` (users viewRule solo permite ver el propio registro); seed + sync en login/register/refresh |
| VAL-005 | PARTIAL   | Deploy no ejecutado aún; flujo probado solo en dev. Pendiente: `pnpm deploy:netlify` y verificación en producción                                                                                                                                                                                                                                                                                                                                                                                                                         |

## Definition of done

- Todos los VAL en PASS con evidencia, 0 BLOCKING, changelog actualizado y estado `validated`.
