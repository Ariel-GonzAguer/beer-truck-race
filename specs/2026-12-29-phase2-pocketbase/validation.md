# Validation

<!-- Cada VAL referencia el/los REQ que valida. ALL conserva su significado: es una validación transversal aplicable a todos los REQ. El validator marca checkboxes solo con evidencia real. Resultado final por VAL: PASS / FAIL / PARTIAL / NOT EXECUTED. -->

## Automated checks

### VAL-001 (REQ-001) — Health de la VPS

- [x] `https://<subdominio>/api/health` responde 200 desde local y el servicio systemd está activo (`systemctl status pb-*`).

### VAL-002 (REQ-002) — Reglas de colecciones

- [x] curl sin token: POST a `rooms` → 400/401/403; GET list auth-only → 401.
- [x] curl con token de user A: escribir room_player de user B → bloqueado (regla).
- [x] curl con token: crear sala y room_player propios → 200/201.

### VAL-003 (REQ-003) — Tests del auth store

- [x] `pnpm test` pasa con los tests del auth store (login ok, credenciales inválidas, logout).

### VAL-004 (ALL) — Typecheck, lint, format, build

- [x] `pnpm typecheck`, `pnpm lint`, `pnpm format:check` pasan; `pnpm build` exit 0.

## Manual checks

### VAL-005 (REQ-003) — Walkthrough de auth

- [x] Registro de usuario nuevo desde `/login`, recarga de página mantiene sesión, logout limpia estado y bloquea acciones auth-only.
- [x] Login con credenciales inválidas muestra error; con válidas entra.

### VAL-006 (REQ-004) — Realtime dos navegadores

- [x] Dos navegadores suscritos a la colección demo ven cambios en < 1 s (verificado con DevTools MCP).
- [x] Corte breve de red (offline/online) reconecta sin listeners duplicados (verificar una sola actualización por evento).

### VAL-007 (REQ-001, REQ-003) — Producción

- [x] Login real funcionando en https://beercarrace.gatorojolab.com contra la VPS.

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                                                                                                                                                                                                                                                   |
| ------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VAL-001 | PASS      | `https://pb-beer-race.gatorojolab.com/api/health` → 200 `{"code":200}`; `systemctl is-active pocketbase@pb-beer-race` → active; escucha solo 127.0.0.1:8094 (2026-12-29)                                                                                                                                                                                                                    |
| VAL-002 | PASS      | Sin auth: POST rooms → 400, list → 200 vacío (fail-closed 0.43, sin fuga de datos). Con token A: crea sala 200, seat propio 200, seat de otro → 400 (regla), seat duplicado → 400 (índice único), room de otro → 404, room con owner ajeno → 400, resultado de otro → 400. Owner actualiza su sala 200. player_stats list público 200. Datos de prueba eliminados tras el test (2026-12-29) |
| VAL-003 | PASS      | `pnpm test`: 2 archivos, 7 tests (3 del game store + 4 del auth store), todos pasan (2026-12-29)                                                                                                                                                                                                                                                                                            |
| VAL-004 | PASS      | typecheck exit 0, oxlint limpio, oxfmt "correct format", build exit 0 (pipeline completo corrió en `pnpm deploy:netlify`, 2026-12-29)                                                                                                                                                                                                                                                       |
| VAL-005 | PASS      | Dev localhost:3000 con Chrome DevTools: registro "Ariel Driver" → sesión activa (header), reload rehidrata sesión (fix: refresh() en SiteHeader), logout limpia header y muestra link "Log in", login con password incorrecto → "Invalid email or password" visible (2026-12-29)                                                                                                            |
| VAL-006 | PASS      | Dos contextos aislados (player-a/player-b): B suscrito "live"; A crea sala → B la ve en **267 ms** (MutationObserver); delete se propaga; offline 2s → reconecta "live" sin duplicados (2 salas en PB = 2 en UI). Payloads validados con zod en RealtimeDemo (2026-12-29)                                                                                                                   |
| VAL-007 | PASS      | Prod https://beercarrace.gatorojolab.com: registro "Prod Tester" contra pb-beer-race.gatorojolab.com → sesión activa, realtime "live", sala creada y visible. Datos de prueba eliminados tras el test (deploy 6b343a0bd2a5ae1ec726c083, 2026-12-29)                                                                                                                                         |

## Definition of done

- Todos los VAL en PASS con evidencia, 0 BLOCKING, changelog actualizado y estado `validated`.
