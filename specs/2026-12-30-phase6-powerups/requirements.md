# Requirements

## Scope

Power-ups cerveceros y records: 4 coleccionables en pista (Lúpulo=turbo, Malta=escudo, Agua=spray que frena rivales, Levadura=crece y aplasta) con sprites generados por nano banana, lógica de pickup/efecto sobre la escena existente, HUD con slot activo y uso con tecla/botón, persistencia de race_results de todos los corredores, pantalla de perfil con stats del jugador. La base de results/stats existe desde Phase 5.

## Requirements

### REQ-001 — Sprites y coleccionables en pista

**Acceptance criteria**:

- [ ] 4 sprites PNG generados con nano banana en `public/sprites/` (lupulo, malta, agua, levadura) con estilo consistente (top-down, outline, fondo plano).
- [ ] Los sprites cargan en el atlas del juego (World3D billboards sobre la pista) y como iconos del HUD.
- [ ] Spawns de power-ups: posiciones fijas del track (4 zonas), respawn 10 s tras ser tomados; se ven y se toman tanto en modo offline como online.

### REQ-002 — Lógica de pickup y efectos

**Acceptance criteria**:

- [ ] Lúpulo (turbo): velocidad máxima +50% por 3 s, con trail visual.
- [ ] Malta (escudo): inmune a empujes de spray y al aplastamiento de Levadura por 5 s; aura visible.
- [ ] Agua (spray): al usarla, frena a los rivales dentro de un radio frontal (40% menos velocidad por 2 s); solo un uso.
- [ ] Levadura (crece y aplasta): al usarla el camión crece 40% por 4 s; si pisa a un rival no-protegido, lo frena a 0 por 1.5 s.
- [ ] Un solo power-up activo por camión (el slot muestra el actual); usarlo lo consume (tecla Espacio en desktop, botón táctil en mobile).
- [ ] Los efectos son locales para el dueño y visibles (tint/escala) para los demás; el spray y el aplastamiento afectan también a bots (su IA no se defiende).

### REQ-003 — Records y stats completos

**Acceptance criteria**:

- [ ] Al terminar una carrera online: race_results de TODOS los corredores (humanos self-write, bots por el host idempotente — ya existe) y player_stats actualizada (ya existe).
- [ ] Perfil del jugador (`/profile`): nombre, races, wins, podiums, bestTimeMs y lista de las últimas 5 carreras (race_results propias con fecha y posición).
- [ ] El header del shell enlaza al perfil cuando hay sesión.

## Assumptions

- Los efectos del spray/aplastamiento sobre humanos remotos son cosméticos para el afectado (la corrección de velocidad la aplica quien recibe el efecto cuando ve el evento vía race_states… simplificación: el efecto se aplica localmente en el cliente que dispara, y el afectado lo ve por el change de speed publicado).
- Sin balanceo fino: valores fijos razonables documentados en `powerups.ts`.
- Los power-ups en modo online no se publican por realtime (cada cliente ve el tint/escala del race_state del dueño… los efectos visuales de otros se derivan del propio race_state: speed salta = turbo).

## Open questions

- Hallazgos BLOCKING todos resueltos, 0 pendientes. (El sync exacto de efectos entre clientes es best-effort igual que el resto del multiplayer.)

## Clarifications

- Clarification gate ejecutado: hallazgos BLOCKING todos resueltos, 0 pendientes. La persistencia de results/stats ya existe y cumple REQ-003 sin cambios server.

## Change log

- (vacío, pre-aprobación)

## Decisions

- `src/game/powerups.ts`: módulo puro con definiciones (tipo, duración, cooldown) y lógica de efecto testable.
- Los pickups son billboards 3D con sprite del atlas; el HUD usa el mismo PNG como `<img>`.
- El uso del power-up: Espacio (keyboard) / botón táctil dedicado en el HUD (mobile-first).
- Perfil: `/profile` con listRule existente de player_stats (self) + race_results propias por API.

## Context

- Sexta fase del roadmap. Sobre RaceScene de Phase 5 (bots deterministas no usan power-ups: IA simple).
- El arte con nano banana también sirve de base para Phase 7 (identidad completa).
