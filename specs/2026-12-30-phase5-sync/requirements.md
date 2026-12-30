# Requirements

## Scope

Carrera online sincronizada para salas con 2+ humanos: el estado de cada camión humano se publica por PocketBase realtime (~12 Hz), los clientes interpolan posiciones remotas, y los bots se simulan deterministas client-side (misma física, misma semilla compartida: cero escritura de bots). Incluye recolección de resultados reales al terminar (race_results) y actualización de player_stats. El relleno de bots (`botsFill`) completa la parrilla hasta 8. No incluye power-ups (Phase 6), ni servidor autoritativo dedicado.

## Requirements

### REQ-001 — Publicación y recepción de estados de camiones humanos

**Acceptance criteria**:

- [ ] Colección `race_states` (id = `${raceId}_${userId}`): campos race, user, x, z, heading, speed, lap, checkpointIndex, position (int), finished (bool), updated autodate.
- [ ] El dueño escribe su estado a ~12 Hz (throttle en RaceScene, solo si la carrera está activa); reglas: escritura self, lectura por participants (auth).
- [ ] Cada cliente suscrito a `race_states` del raceId aplica las posiciones remotas con interpolación (buffer ~100 ms) y reconciliación suave (snap solo si la desviación > 3 unidades).
- [ ] Latencia simulada hasta 150 ms sin teleports perceptibles (desviación < 1.5 unidades visible).

### REQ-002 — Bots deterministas client-side

**Acceptance criteria**:

- [ ] Los bots usan la MISMA truck-physics con una IA determinista (seguir la línea de checkpoints con steer proporcional al error angular + throttle según curva), semilla compartida via race record (`botSeed` int) para elegir velocidad objetivo por bot (80-95% del max).
- [ ] Todos los clientes computan los bots idénticamente: sin escritura de bots, sin drift perceptible (> 1 unidad) tras 30 s entre 2 clientes.
- [ ] El relleno completa la parrilla hasta `maxPlayers` cuando `botsFill=true` (bots oponentes reales en carrera).

### REQ-003 — Posición de carrera y resultados reales

**Acceptance criteria**:

- [ ] Posición en vivo: ranking por (finished desc, lap desc, checkpointIndex desc, distancia al próximo checkpoint asc) sobre humanos + bots.
- [ ] Al terminar (3 vueltas): el cliente escribe `race_results` (race, user, position final, timeMs) — regla self; los bots también generan resultados cuando su IA termina (calculados igual en cada cliente, escritura del host o del primero que llega, idempotente por índice único).
- [ ] `player_stats` del jugador se actualiza (races+1, wins si posición 1, podiums si ≤3, bestTimeMs min) al terminar — regla self.
- [ ] Pantalla de resultados muestra el podio completo (todos los corredores, humanos y bots, ordenados).

### REQ-004 — Integración y robustez

**Acceptance criteria**:

- [ ] La carrera online arranca desde la sala (Start race crea `races` con `botSeed`); el room-page navega a /race/[raceId] con `raceStates` suscrito.
- [ ] Desconexión de un humano > 5 s: su camión se muestra como "disconnected" (semitransparente, sin colisiones); al volver, reaparece interpolado.
- [ ] La carrera termina para todos cuando todos los humanos finished o timeout de 10 min; el host cierra la sala (status=closed) al ver todos finished o al salir.

## Assumptions

- Los bots deterministas no chocan entre sí (cada uno sigue su línea con offset lateral por índice de spawn); las colisiones solo aplican al camión del jugador local contra muros/obstáculos/bots (los bots son fantasma para su propia física).
- El reloj de referencia para interpolación es el local de cada cliente (delta de updated de PB no es necesario: el buffer de 100 ms con publish rate 12 Hz basta).
- `race_states` limpia sus filas al cerrar la carrera (host borra) para no acumular basura.

## Open questions

- Hallazgos BLOCKING todos resueltos, 0 pendientes. (El ranking exacto entre humanos con latencia distinta es aproximado; el authoritative timing real queda para una fase futura si el juego competitivo lo exige.)

## Clarifications

- Clarification gate ejecutado: hallazgos BLOCKING todos resueltos, 0 pendientes. Arquitectura decidida por Ariel: bots deterministas client-side (sin simulador server). Las escrituras humanas a 12 Hz contra PocketBase SSE son tolerables (8 jugadores × 12/s ≈ 96 writes/min por sala activa).

## Change log

- (vacío, pre-aprobación)

## Decisions

- Bots deterministas: misma `truck-physics` + IA de seguimiento de checkpoints con offset lateral; semilla por carrera para variar velocidad objetivo.
- `race_states` con id compuesto `${raceId}_${userId}` (upsert natural, sin índice extra necesario; unique implícito por id).
- Interpolación con buffer de 100 ms + snap si desviación > 3 unidades.
- Resultados: escritura self de humanos; los bots los calcula cada cliente y el host los persiste (idempotente por unique race+user con... bots tienen userId sintético `bot_<n>`).

## Context

- Quinta fase del roadmap. Construye sobre RaceScene (Phase 4): la física y el lap tracker ya son puros y testeables.
- El multiplayer es best-effort (no autoritativo): para el MVP casual es suficiente; un servidor autoritativo real queda fuera del alcance.
