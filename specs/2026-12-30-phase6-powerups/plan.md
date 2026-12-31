# Plan

## TASK-001 (REQ-001) — Sprites y coleccionables

- [ ] 1.1. 4 sprites nano banana en `public/sprites/` (lupulo, malta, agua, levadura).
- [x] 1.2. `src/game/powerups.ts` (puro): definiciones por tipo (id, nombre, duración, efecto) + apply/expire helpers testables.
- [x] 1.3. RaceScene: spawns fijos por track (4 zonas), billboards con textura del sprite, pickup por proximidad, respawn 10 s, slot activo en el store.
- [ ] 1.4. Carga de sprites en el atlas (load.image) + iconos en el HUD.

## TASK-002 (REQ-002) — Efectos y uso

- [x] 2.1. Efecto Lúpulo (maxSpeed +50% 3s con trail) y Malta (escudo 5s con aura) en truck-physics (modificador de maxSpeed parametrizado).
- [x] 2.2. Efecto Agua (spray frontal radio, frena rivales 2s) y Levadura (crece 40% 4s + aplasta rivales 1.5s) con tint/escala en meshes.
- [x] 2.3. Uso: Espacio / botón táctil en HUD (pointer-events-auto en el slot).
- [x] 2.4. Tests de powerups.ts: durations, exclusividad de slot, expiración.

## TASK-003 (REQ-003) — Perfil con stats

- [x] 3.1. Página `/profile` (dynamic): stats del jugador + últimas 5 race_results propias.
- [x] 3.2. Header: enlace al perfil con sesión.
- [x] 3.3. `waku router typegen` + typecheck + build verdes.
