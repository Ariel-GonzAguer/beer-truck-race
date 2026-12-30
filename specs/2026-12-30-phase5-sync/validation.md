# Validation

## Automated checks

### VAL-001 (ALL) — Calidad

- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm format:check` pasan; `pnpm test` verde (incluye tests de determinismo de bots y ranking).

### VAL-002 (REQ-002) — Determinismo de bots

- [ ] Tests: misma semilla → misma trayectoria tras 60 s (posición idéntica con tolerancia 1e-6); bots completan 3 vueltas; velocidades objetivo distintas por semilla.

### VAL-003 (REQ-003) — Ranking y resultados por unidad

- [ ] Tests de race-ranking: finished primero, luego lap, checkpoint, distancia; posición correcta con humanos + bots mezclados.

## Manual checks

### VAL-004 (REQ-001, REQ-002) — Carrera online con 2 humanos + bots

- [ ] Dev 2 navegadores: ambos ven los 2 camiones humanos interpolados (sin teleports), los bots moviéndose idénticos, ranking en vivo correcto, race_states escritos a ~12 Hz por cada humano.
- [ ] Desconexión breve de un jugador: "disconnected" semitransparente y reaparición interpolada.

### VAL-005 (REQ-003, REQ-004) — Resultados y cierre

- [ ] Al terminar: race_results escritas por ambos humanos + bots (podio completo en pantalla), player_stats actualizadas, sala cerrada y race_states limpiados.
- [ ] Deploy productivo con una carrera online completa en https://beercarrace.gatorojolab.com.

## Results

| VAL     | Resultado    | Evidencia |
| ------- | ------------ | --------- |
| VAL-001 | NOT EXECUTED | -         |
| VAL-002 | NOT EXECUTED | -         |
| VAL-003 | NOT EXECUTED | -         |
| VAL-004 | NOT EXECUTED | -         |
| VAL-005 | NOT EXECUTED | -         |

## Definition of done

- Todos los VAL en PASS con evidencia, 0 BLOCKING, changelog actualizado y estado `validated`.
