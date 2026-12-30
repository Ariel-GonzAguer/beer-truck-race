# Requirements

## Scope

Carrera core en 3D sobre el World3D de Phaser 4: escena de carrera con pista delimitada (paredes), obstáculos, controles teclado (WASD/flechas) y touch (hold acelera + drag steer), cámara persecutora, 3 checkpoints que forman la vuelta, conteo de 3 vueltas, HUD React (posición estimada, vuelta actual, tiempo, minimap) reactivo vía Zustand, y pantalla de resultados local al terminar. La carrera es **offline con placeholders de bots** (camiones estáticos o IA simple en línea recta): el sync online llega en Phase 5. Se lanza desde una sala de la Phase 3 (`status=started` → la sala navega a `/race/[roomId]`).

## Requirements

### REQ-001 — Escena de carrera 3D jugable offline

**Acceptance criteria**:

- [ ] Escena `RaceScene` (World3D): piso, pista rectangular o circuito con 4 paredes, 3+ obstáculos (cajas de cerveza), texturas simples con tint.
- [ ] Camión del jugador: chasis + cab + barril + 4 ruedas (reutiliza el builder de la demo), aceleración/velocidad máxima/frenado/reversa, rotación dependiente de velocidad (no gira detenido).
- [ ] Colisiones: contra paredes y obstáculos (reduce velocidad al 30% y empuja fuera; sin atascarse).
- [ ] Controles: teclado WASD/flechas + touch (hold en pantalla acelera, drag lateral steer), ambos funcionan en desktop y mobile.
- [ ] Cámara persecutora suave (lerp) detrás del camión, sin atravesar paredes (clamp de altura).
- [ ] Sin errores en consola y FPS estable (~60) en desktop; jugable en 390x844.

### REQ-002 — Vueltas, checkpoints y fin de carrera

**Acceptance criteria**:

- [ ] 3 checkpoints ordenados (sectores de la pista); cruzarlos en orden marca progreso de vuelta; cruzar meta con los 3 → vuelta +1.
- [ ] 3 vueltas → carrera terminada: se muestra pantalla de resultados local (posición, tiempo total, mejor vuelta) y el camión se detiene.
- [ ] Anti-atajo: cruzar checkpoint en orden incorrecto no suma vuelta (requiere los 3 en orden).
- [ ] El HUD muestra vuelta actual (1/3) y tiempo de carrera en vivo.

### REQ-003 — HUD React sobre el canvas

**Acceptance criteria**:

- [ ] HUD (posición estimada por progreso, vuelta 1/3, tiempo, minimap 2D con puntos de camión y checkpoints) en overlay sobre el canvas, mobile-first (safe-areas), actualizado vía Zustand a ≥ 10 fps perceptibles sin re-render excesivo (throttle ~10 Hz).
- [ ] Power-up actual con slot visual (vacío en esta fase; los power-ups reales llegan en Phase 6).

### REQ-004 — Integración con la sala (start → carrera → resultados)

**Acceptance criteria**:

- [ ] Al iniciar carrera desde la sala (Start race), todos los jugadores de la sala navegan a `/race/[raceId]` (la sala ya escribe status=started; la navegación es local por realtime de `races`).
- [ ] La escena lee el `trackId` de la carrera y coloca a los placeholders de bots en la parrilla (posiciones fijas detrás del jugador).
- [ ] Al terminar: la pantalla de resultados ofrece "Back to lobby"; deja la sala en `status=closed` (el sync de resultados reales a `race_results` llega en Phase 5/6).

## Assumptions

- Física propia simple (sin arcade physics de Phaser para el camión 3D: la de Matter/Arcade no aplica a Mesh3D): integración manual de velocidad/aceleración con fricción, colisiones círculo-AABB contra paredes/obstáculos. Determinista y testeable por unidad.
- Track "brewery-yard" (el trackId default de Phase 3): circuito rectangular 120x80 unidades con 3 checkpoints en lados opuestos.
- Los bots placeholder son camiones estáticos en la parrilla (no se mueven); su IA llega en Phase 5.
- El minimap es un canvas 2D pequeño dibujado en React (no un World3D).

## Open questions

- Hallazgos BLOCKING todos resueltos, 0 pendientes. (La posición "estimada" se calcula por progreso de vuelta + distancia al próximo checkpoint; el ranking real llega con sync en Phase 5.)

## Clarifications

- Clarification gate ejecutado: hallazgos BLOCKING todos resueltos (0 pendientes). Física manual testeable (sin motor de física para Mesh3D) documentada como decision. La navegación sala→carrera usa la suscripción realtime a `races` ya vigente.

## Change log

- (vacío, pre-aprobación)

## Decisions

- Física de camión manual en módulo puro `src/game/truck-physics.ts` (testable con Vitest, sin Phaser).
- Geometría del track en `src/game/track.ts`: datos declarativos (muros, obstáculos, checkpoints, spawn) reutilizables por trackId.
- Escena `RaceScene` en `src/game/race-scene.ts` + builder del camión extraído a `src/game/truck-builder.ts` (la demo lo usa también).
- HUD throttle a ~10 Hz desde el game loop hacia Zustand (evita re-render 60/s).
- Ruta `/race/[raceId]` (segment dynamic) que monta `RaceCanvas` client-only con import dinámico (patrón ya probado en la demo).

## Context

- Cuarta fase del roadmap. La UI sigue funcional sin polish (Phase 7 la cubre).
- El camión ya existe visualmente (demo Phase 1): se extrae su builder y se le agrega frenado/reversa.
- Mobile-first: el touch ya funciona en la demo; aquí se mantiene y se testea en 390x844.
