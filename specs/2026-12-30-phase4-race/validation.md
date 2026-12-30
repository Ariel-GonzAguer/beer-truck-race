# Validation

## Automated checks

### VAL-001 (ALL) — Calidad

- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm format:check` pasan; `pnpm test` verde (incluye tests de física y lap-tracker).

### VAL-002 (REQ-001, REQ-002) — Física y vueltas por unidad

- [ ] Tests de truck-physics: aceleración a max, frenado, reversa, giro solo en movimiento, colisión reduce velocidad y no atraviesa muro, anti-atasco.
- [ ] Tests de lap-tracker: checkpoints en orden suman vuelta, orden incorrecto no suma, 3 vueltas → finish.

## Manual checks

### VAL-003 (REQ-001) — Walkthrough de la carrera

- [ ] Dev: /race/test carga la escena 3D, el camión maneja con teclado y con touch, la cámara sigue suave, las colisiones frenan sin atascarse, sin errores de consola y FPS fluido en desktop.
- [ ] 390x844: jugable con touch, HUD legible, sin overflow.

### VAL-004 (REQ-002, REQ-003) — Vueltas y HUD

- [ ] Completar 3 checkpoints en orden suma vuelta en el HUD; 3 vueltas → resultados con tiempo; cruzar checkpoints desordenados no suma.
- [ ] HUD actualiza a ~10 Hz (vuelta, tiempo, minimap con punto del camión moviéndose).

### VAL-005 (REQ-004) — Flujo sala → carrera

- [ ] Dev con 2 navegadores: host Start race → el otro jugador navega a /race/[raceId] por realtime; resultados → Back to lobby cierra la sala.
- [ ] Deploy productivo con el flujo probado en https://beercarrace.gatorojolab.com.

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
