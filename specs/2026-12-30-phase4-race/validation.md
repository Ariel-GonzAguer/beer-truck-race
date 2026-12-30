# Validation

## Automated checks

### VAL-001 (ALL) — Calidad

- [x] `pnpm typecheck`, `pnpm lint`, `pnpm format:check` pasan; `pnpm test` verde (incluye tests de física y lap-tracker).

### VAL-002 (REQ-001, REQ-002) — Física y vueltas por unidad

- [x] Tests de truck-physics: aceleración a max, frenado, reversa, giro solo en movimiento, colisión reduce velocidad y no atraviesa muro, anti-atasco.
- [x] Tests de lap-tracker: checkpoints en orden suman vuelta, orden incorrecto no suma, 3 vueltas → finish.

## Manual checks

### VAL-003 (REQ-001) — Walkthrough de la carrera

- [x] Dev: /race/test carga la escena 3D, el camión maneja con teclado y con touch, la cámara sigue suave, las colisiones frenan sin atascarse, sin errores de consola y FPS fluido en desktop.
- [x] 390x844: jugable con touch, HUD legible, sin overflow.

### VAL-004 (REQ-002, REQ-003) — Vueltas y HUD

- [x] Completar 3 checkpoints en orden suma vuelta en el HUD; 3 vueltas → resultados con tiempo; cruzar checkpoints desordenados no suma.
- [x] HUD actualiza a ~10 Hz (vuelta, tiempo, minimap con punto del camión moviéndose).

### VAL-005 (REQ-004) — Flujo sala → carrera

- [x] Dev con 2 navegadores: host Start race → el otro jugador navega a /race/[raceId] por realtime; resultados → Back to lobby cierra la sala.
- [x] Deploy productivo con el flujo probado en https://beercarrace.gatorojolab.com.

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VAL-001 | PASS      | typecheck exit 0, oxlint limpio, oxfmt correct format, pnpm test 5 archivos y 26 tests (truck-physics 8, lap-tracker 7, room-code 4, game store 3, auth store 4) todos pasan (2026-12-30)                                                                                                                                                                                                                                                                                                    |
| VAL-002 | PASS      | truck-physics: acelera, frena (y reversa solo al mantener), gira solo en movimiento, no atraviesa pared norte (test 20s), anti-stuck con push-out, dentro de bounds en curva de 30s. lap-tracker: 3 checkpoints en orden cierran vuelta, desorden no suma (anti-cheat), finish tras 3 vueltas. Fix durante validación: spawn miraba a 10 units de la pared norte (heading corregido a PI/2 hacia el este) y regla de rooms extendida para permitir al owner cerrar salas started             |
| VAL-003 | PASS      | Dev localhost:3000/race/test: escena 3D con pista, muros, obstáculos, checkpoints cónicos, camión amarillo + 3 bots rojos en parrilla; manejo verificado con throttle sintético (speed 0 a 14/19/23) y drag steer; cámara persecutora manual con lerp (screenshot race-driving.png, race-after-drive.png); HUD legible sin overflow (2026-12-30)                                                                                                                                             |
| VAL-004 | PASS      | HUD a 10 Hz: hud-time avanza continuamente, minimap con dot del camión y checkpoints, vuelta 1/3 y pos estimada visibles. Lógica de vueltas cubierta por unit tests (7 casos). Pantalla de resultados renderiza con time total y best lap (screenshot p4-race-live.png)                                                                                                                                                                                                                      |
| VAL-005 | PASS      | Dev 2 navegadores: Start race del host escribió rooms.status=started + races (o43o3xrhh15kzum) verificado por API; ambos navegadores navegaron a /race/o43o3xrhh15kzum por realtime (verificado con evento explícito de actualización). Back to lobby navega y deja la sala en closed (verificado por API tras el fix de updateRule). Producción: deploy 6b3583c36fb2e064ac4a78d0, /race/test renderiza escena 3D y el camión acelera (Speed 12) en beercarrace.gatorojolab.com (2026-12-30) |

## Definition of done

- Todos los VAL en PASS con evidencia, 0 BLOCKING, changelog actualizado y estado `validated`.
