# Plan

## TASK-001 (REQ-003) — Campo code en rooms

- [ ] 1.1. PATCH colección rooms en la VPS: agregar `code` (text, 6, no requerido en create para no romper reglas; índice UNIQUE parcial o normal) + índice único.
- [ ] 1.2. Actualizar `roomSchema` zod en `src/lib/pb.ts` con `code`.
- [ ] 1.3. Helper `generateRoomCode()` en `src/lib/room-code.ts` + tests (longitud, charset sin ambiguos).

## TASK-002 (REQ-001) — Lobby UI

- [ ] 2.1. Página `/lobby` (auth guard: redirect a /login si no hay sesión).
- [ ] 2.2. Lista de salas open con ocupación (count de room_players via subscribe) y realtime create/close.
- [ ] 2.3. Form "Create room" (nombre, maxPlayers, botsFill, genera code).
- [ ] 2.4. Join por código + manejo de errores (no existe / llena / cerrada).
- [ ] 2.5. Al entrar: crea room_players y navega a la sala.

## TASK-003 (REQ-002) — Sala de espera

- [ ] 3.1. Página segmento `/lobby/room/[id].tsx` con PageProps params.
- [ ] 3.2. Suscripción realtime a room_players de la sala (JOIN/LEAVE < 1 s) + a la room (status).
- [ ] 3.3. Ready toggle (PATCH propio) con feedback.
- [ ] 3.4. Host: botones Start race (status=started + crear races) y Close room (status=closed); leave cierra sala si host.
- [ ] 3.5. Estados vacíos y de error (sala no existe, expiró sesión).

## TASK-004 (REQ-002) — Tests

- [ ] 4.1. Tests unit de generateRoomCode y del store del lobby.
- [ ] 4.2. Verificación manual dos navegadores: JOIN/LEAVE visible < 1 s, ready toggle reflejado, start cierra la sala del lobby.
