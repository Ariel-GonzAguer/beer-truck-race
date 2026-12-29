# Requirements

## Scope

Lobby y salas del juego sobre PocketBase realtime: lista de salas abiertas, crear sala (con cÃ³digo para invitar), unirse por cÃ³digo, sala de espera con JOIN/LEAVE realtime, ready toggle, host lanza o cierra la sala, y slots reservados para bots (`botsFill`) sin simularlos todavÃ­a. No incluye carreras (Phase 4), bots autoritativos (Phase 5) ni matchmaking automÃ¡tico por cola.

## Requirements

### REQ-001 â€” Lobby: lista, crear, unirse por cÃ³digo, salir

**Acceptance criteria**:

- [ ] PÃ¡gina `/lobby` (auth obligatoria): lista salas `status=open` con nombre, ocupaciÃ³n (n/max) y botÃ³n Join; actualizaciÃ³n realtime al crear/cerrarse salas.
- [ ] Crear sala: nombre (2-60), `maxPlayers` 2-8, `botsFill` opcional; genera cÃ³digo de sala corto (6 chars, sin ambÃ­guos) Ãºnico.
- [ ] Unirse por cÃ³digo: input de cÃ³digo; entra a la sala si estÃ¡ open y hay slot libre; feedback claro si el cÃ³digo no existe o la sala estÃ¡ llena.
- [ ] Salir de sala: el jugador puede abandonar (DELETE de su `room_players`); el host que sale cierra la sala.

### REQ-002 â€” Sala de espera realtime

**Acceptance criteria**:

- [ ] PÃ¡gina de sala `/lobby/room/[id]`: jugadores listados con nombre y estado ready; JOIN/LEAVE de otros visible en < 1 s (suscripciÃ³n a `room_players` filtrada por room).
- [ ] Ready toggle del propio jugador persiste en `room_players.ready`.
- [ ] Host ve botÃ³n "Start race" (deshabilitado si solo estÃ¡ Ã©l) y "Close room"; Start cambia `rooms.status=started` y crea registro `races` con `trackId` default y `status=pending` (la carrera real llega en Phase 4).

### REQ-003 â€” Modelo: campo code en rooms

**Acceptance criteria**:

- [ ] `rooms.code`: texto 6 chars, Ãºnico (Ã­ndice), generado client-side; visible solo en detalle de sala (list no lo necesita).
- [ ] Reglas intactas: code no permite escritura por terceros (createRule ya exige owner=self; updateRule owner).

## Assumptions

- Los bots no se simulan en esta fase: `botsFill` solo reserva la intenciÃ³n; el relleno real llega en Phase 5.
- El cÃ³digo de sala se genera en el cliente con set sin caracteres ambiguos (sin 0/O/1/I) y se valida por unicidad del Ã­ndice (reintento en colisiÃ³n).
- El ancho de banda del lobby es despreciable: listas < 100 salas.

## Open questions

- Hallazgos BLOCKING: todos resueltos, 0 pendientes. (Matchmaking automatico por cola queda fuera del alcance; se re-evalua tras Phase 5.)

## Clarifications

- Clarification gate ejecutado: hallazgos BLOCKING todos resueltos (0 pendientes). La regla `room.status = 'open'` de `room_players.createRule` ya protege el join a salas cerradas. `races.createRule` ya permite al owner crear la carrera al lanzar.

## Change log

- (vacÃ­o, pre-aprobaciÃ³n)

## Decisions

- Rutas: `/lobby` (lista) y `/lobby/room/[id]` (sala de espera) con file-based routing de Waku (segmento `[id]`).
- El ready toggle usa PATCH del propio `room_players` (regla `user = @request.auth.id` ya vigente).
- Start race escribe `rooms.status=started` (updateRule: owner && status open) + crea `races`; la sala desaparece del lobby automÃ¡ticamente por el filtro status=open.

## Context

- Fase 3 del roadmap. La UI es funcional sin polish (Phase 7 lo cubre con impeccable).
- Realtime ya verificado end-to-end en Phase 2 (267 ms).
