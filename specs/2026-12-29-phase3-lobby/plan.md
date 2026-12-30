# Plan

## TASK-001 (REQ-003) â€” Campo code en rooms

- [x] 1.1. PATCH colecciÃ³n rooms en la VPS: agregar `code` (text, 6, no requerido en create para no romper reglas; Ã­ndice UNIQUE parcial o normal) + Ã­ndice Ãºnico.
- [x] 1.2. Actualizar `roomSchema` zod en `src/lib/pb.ts` con `code`.
- [x] 1.3. Helper `generateRoomCode()` en `src/lib/room-code.ts` + tests (longitud, charset sin ambiguos).

## TASK-002 (REQ-001) â€” Lobby UI

- [x] 2.1. PÃ¡gina `/lobby` (auth guard: redirect a /login si no hay sesiÃ³n).
- [x] 2.2. Lista de salas open con ocupaciÃ³n (count de room_players via subscribe) y realtime create/close.
- [x] 2.3. Form "Create room" (nombre, maxPlayers, botsFill, genera code).
- [x] 2.4. Join por cÃ³digo + manejo de errores (no existe / llena / cerrada).
- [x] 2.5. Al entrar: crea room_players y navega a la sala.

## TASK-003 (REQ-002) â€” Sala de espera

- [x] 3.1. PÃ¡gina segmento `/lobby/room/[id].tsx` con PageProps params.
- [x] 3.2. SuscripciÃ³n realtime a room_players de la sala (JOIN/LEAVE < 1 s) + a la room (status).
- [x] 3.3. Ready toggle (PATCH propio) con feedback.
- [x] 3.4. Host: botones Start race (status=started + crear races) y Close room (status=closed); leave cierra sala si host.
- [x] 3.5. Estados vacÃ­os y de error (sala no existe, expirÃ³ sesiÃ³n).

## TASK-004 (REQ-002) â€” Tests

- [x] 4.1. Tests unit de generateRoomCode y del store del lobby.
- [x] 4.2. VerificaciÃ³n manual dos navegadores: JOIN/LEAVE visible < 1 s, ready toggle reflejado, start cierra la sala del lobby.
