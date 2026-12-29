# Requirements

## Scope

Backend PocketBase en la VPS para beer-truck-race (operado vía agente vps-windows por SSH) y su integración en el frontend: colecciones `users`, `rooms`, `room_players`, `races`, `race_results`, `player_stats` con reglas de API, auth email+password obligatoria, cliente tipado `src/lib/pb.ts` con zod, stores de auth en Zustand, y verificación realtime entre dos navegadores. No incluye lobby UI completa ni matchmaking (Phase 3).

## Requirements

### REQ-001 — Instancia PocketBase dedicada en la VPS

Una nueva app de PocketBase llamada **pb-beer-race** (servicio systemd `pb-beer-race.service`) hospeda el juego, siguiendo el stack multiapp existente de la VPS y quedando cubierta por el mecanismo de backups vigente.

**Acceptance criteria**:

- [ ] Servicio `pb-beer-race.service` activo y reiniciable, con límite de memoria configurado.
- [ ] Subdominio HTTPS funcional para pb-beer-race (TLS válido, ej. `pb-beer-race.<dominio>`), respuestas 200 en `/` y en `/api/health`.
- [ ] Superusuario de operación creado y credenciales registradas fuera del repo (gestionadas por el agente VPS).
- [ ] La app nueva queda incluida en el mecanismo de backups existente (o se registra en él).

### REQ-002 — Colecciones del juego con reglas de API

Las seis colecciones del juego existen con sus reglas de creación/lectura/escrita/borrado correctas.

**Acceptance criteria**:

- [ ] `users` (auth): registro email+password, nombre visible; sin listado público de usuarios (regla list view solo auth).
- [ ] `rooms`: creada por usuario autenticado (owner); lista/lectura para auth; escritura solo owner hasta `status=started`.
- [ ] `room_players`: filas por (room, user) con `ready`; lectura para auth; escritura solo el propio jugador; sin duplicados por regla o índice único.
- [ ] `races`: creada por el sistema/owner al arrancar la sala con `track_id` y `status`; lectura auth.
- [ ] `race_results`: escritas al finalizar carrera; escritura solo del jugador dueño del resultado; lectura auth; índice único (race, user).
- [ ] `player_stats`: una fila por user con victorias, podios, partidas, mejor tiempo; escritura del propio user (o system); lectura pública limitada a campos no sensibles.
- [ ] Reglas verificadas: un usuario no autenticado no puede crear salas ni escribir resultados; un jugador no puede escribir en room_players de otro.

### REQ-003 — Auth en el frontend con sesión persistente

Login/registro/logout funcionan en el frontend con el SDK PocketBase, con validación zod de formularios y sesión persistente (refresh automático del authStore).

**Acceptance criteria**:

- [ ] Página `/login` con registro y login email+password; errores visibles (credenciales inválidas, email tomado, password débil).
- [ ] Sesión persiste entre recargas (validación del authStore con refresh y fallback a logout).
- [ ] Estado de auth en store Zustand (`useAuthStore`) accesible por el shell (header muestra usuario y logout).
- [ ] Cliente `src/lib/pb.ts` centraliza la instancia PocketBase (URL por env var) y tipado; payloads validados con zod.
- [ ] Tests: unidad del store de auth (login ok, login inválido, logout) con mocks del SDK.

### REQ-004 — Realtime verificado entre dos clientes

Suscripciones realtime a una sala demo reflejan cambios entre dos navegadores en < 1 s.

**Acceptance criteria**:

- [ ] Suscripción a una colección demo (`rooms`) muestra cambios en vivo (create/update) en dos navegadores simultáneos.
- [ ] Reconexión automática tras corte de red breve (SDK lo maneja; verificar que no quedan listeners duplicados).
- [ ] Payloads entrantes validados con zod antes de actualizar stores.

## Assumptions

- La VPS tiene RAM/CPU suficiente para una app PB nueva (el agente VPS lo confirma en el sondeo).
- Subdominio nuevo dentro de la zona DNS que ya gestiona Ariel (el agente VPS lo crea/apunta).
- PocketBase Admin UI se usa para seed inicial de reglas; las reglas se documentan en specs y en la VPS.
- La URL de PB llega por env var `VITE_POCKETBASE_URL` (o equivalente de Waku) distinta para dev/prod.

## Open questions

- Nombre definitivo del subdominio (propuesta: `beertrack.<dominio>` o `pb-beer.<dominio>`): lo decide el agente VPS según la convención existente.

## Clarifications

- Clarification gate ejecutado: hallazgos BLOCKING todos resueltos (0 pendientes). La app PB será una instancia nueva dedicada (no compartida), decisión tomada con el agente VPS según el stack multiapp. Las reglas de autorización usan el modelo estándar de PocketBase (API rules por colección), sin código custom server-side en esta fase.

## Change log

- (vacío, pre-aprobación)

## Decisions

- Instancia PB dedicada para el juego con su propio servicio systemd y subdominio (aislamiento de la pila multiapp existente).
- Reglas de API declarativas de PocketBase (sin hooks JS en esta fase); bots autoritativos llegan en Phase 5 como hook o cron externo.
- Auth email+password obligatoria desde el MVP (decisión de constitución).
- zod como capa de validación de payloads realtime y respuestas de API.

## Context

- El frontend ya despliega en Netlify (Phase 1); la URL de PB se inyecta por env var.
- PocketBase realtime es SSE-based; el tick de carrera (~12 Hz) se introduces en Phase 5, esta fase solo verifica latencia de eventos (< 1 s).
