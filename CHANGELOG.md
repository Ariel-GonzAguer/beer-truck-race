# Changelog

<!-- sdd-changelog:last-commit=2f1ddd0aa2805e2109e31f749e65e58ea9a52b21 -->

## 2026-12-30

- Phase 4 — Carrera core 3D: escena RaceScene con circuito brewery-yard (muros, obstáculos, 3 checkpoints), camión con física propia testeable (aceleración, frenado, reversa, giro, colisiones anti-atasco), cámara persecutora, 3 vueltas con anti-cheat, HUD React a 10 Hz (vuelta, tiempo, posición, minimap, slot de power-up), pantalla de resultados y flujo completo sala → carrera por realtime → resultados → sala cerrada. Fix de regla: el owner puede cerrar salas started. Deploy productivo verificado en https://beercarrace.gatorojolab.com (specs/2026-12-30-phase4-race)

## 2026-12-29

- Phase 3 — Lobby y salas realtime: lista de salas abiertas en vivo, creación de salas con código de invitación de 6 caracteres (índice único en la VPS), unirse por código con errores claros (no existe, llena, cerrada), sala de espera con JOIN/LEAVE realtime (675 ms), ready toggle persistente y Start race del host que crea el registro de carrera y saca la sala del lobby. Colección pública `player_names` para mostrar nombres entre jugadores. Deploy productivo verificado en https://beercarrace.gatorojolab.com (specs/2026-12-29-phase3-lobby)
