# Plan

<!-- Cada TASK referencia el/los REQ que implementa. Marcar las sub-tareas a medida que se completan: status.js deriva el progreso de estos checkboxes. -->

## TASK-001 (REQ-001) — Landing y shell arcade

- [ ] 1.1. `styles.css`: keyframes compartidos (page-fade, bounce, pop, lap-flash, podium-in, medal-pop, hero-float, glow) + juice en `.btn-primary`/`.btn-ghost` + fade de entrada en `main` + `prefers-reduced-motion`.
- [ ] 1.2. `pages/index.tsx`: hero con glow, sprites flotantes decorativos, cards de power-ups con hover lift.

## TASK-002 (REQ-002) — HUD race-feel

- [ ] 2.1. Velocímetro con aguja (SVG arco + aguja rotada, escala 0-270 km/h) sobre el número existente (`hud-speed` intacto, testid nuevo `hud-speedo`).
- [ ] 2.2. Flash "LAP N/3" al completar vuelta (testid `hud-lap-flash`).
- [ ] 2.3. Pop + color en el número de posición al cambiar (verde sube, rojo baja).
- [ ] 2.4. "GO!" con bounce al terminar el conteo (testid `hud-go`), solo si hubo conteo.

## TASK-003 (REQ-003) — Podio animado y medallas

- [ ] 3.1. Standings con entrada escalonada; medallas SVG oro/plata/bronce con pop para el top 3; testids preservados.

## TASK-004 (REQ-004) — Batería y QA

- [ ] 4.1. Batería verde (typecheck, lint, format:check, test, build).
- [ ] 4.2. QA visual: landing, GO del conteo; flash de vuelta/podio verificados en carrera real (Ariel) o por poke del scene.
