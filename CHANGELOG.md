# Changelog

<!-- sdd-changelog:last-commit=82da7d0aa2805e2109e31f749e65e58ea9a52b21 -->

## 2026-12-30

- Phase 3 — Lobby y salas realtime: lista de salas abiertas en vivo, creación de salas con código de invitación de 6 caracteres (índice único en la VPS), unirse por código con errores claros (no existe, llena, cerrada), sala de espera con JOIN/LEAVE realtime (675 ms), ready toggle persistente y Start race del host que crea el registro de carrera y saca la sala del lobby. Colección pública `player_names` para mostrar nombres entre jugadores. Deploy productivo verificado en https://beercarrace.gatorojolab.com (specs/2026-12-29-phase3-lobby)
