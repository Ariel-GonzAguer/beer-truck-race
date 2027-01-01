# Evidencia QA online Phase 10 — 2027-01-01

Dos carreras online reales desde el lobby local (`localhost:3000`, usuario `qa-phase10@beertruckrace.dev`), contra PB de producción (`pb-beer-race.gatorojolab.com`, instancia con campo `rooms.trackId` aplicado por migración `1798833400_updated_rooms.js`).

## Carrera 1: neon-docks

- Sala `QA Neon v2` (id `8ug4exgsf5vdfkn`), selector del host = Neon Docks. `rooms` registro persistido con `trackId: "neon-docks"` (verificado por GET autenticado y por el label `NEON DOCKS` en la sala).
- Race creada al lanzar: `basj6mrhtebj6mg`, body del POST incluía `trackId: "neon-docks"` y `botCount: 7`.
- Corrida completa: 3 vueltas del jugador humano con pedal real (255.35s total, mejor vuelta 24.13s), podio final en el HUD con 8 posiciones (You 1ro + 7 bots "Racing" sin terminar cuando cortó el jugador).
- `race_states`: registro del jugador publicado continuamente a ~12 Hz con PATCH 200 (más de 900 writes en la sesión), campo `finished: true` y `checkpointIndex: 4` al final.
- `race_results`: 1 registro creado automáticamente al finalizar: `pos 1, user ljvj0k83cgqoexb, timeMs 255351`.
- Sin errores de validación de PB en los publishes (los 400 aislados son `player_names` duplicado y `race_states` create duplicado, ambos preexistentes y ajenos a esta fase).
- Screenshot del podio: `qa-phase10-online-neon-podium.png`.

## Carrera 2: hops-hills

- Sala `QA Hops v2` (id `a7g606jjztoasaq`), selector del host = Hops Hills. Label `HOPS HILLS` en la sala y `trackId: "hops-hills"` persistido.
- Race: `afo0z9k9n30s31x`, `trackId: "hops-hills"`, `botCount: 7`.
- Los 7 bots terminaron (podio encabezado por Bot 1 con 87.23s) y el jugador completó las 3 vueltas (178.49s, mejor vuelta 24.20s) → podio completo de 8 en el HUD.
- `race_results`: registro del jugador `pos 8, timeMs 178491` creado automáticamente.
- `race_states` publicando sin errores de validación.
- Screenshot del podio: `qa-phase10-online-hops-podium.png`.

## Contrato verificado en producción

- `rooms` con `trackId` elegido por el host (ambas salas) y fallback funcionando en salas viejas sin el campo (vistas como `track: ""` por la API pública, el cliente zod cae a `grand-circuit` sin romper).
- `races.trackId` correcto en las dos carreras nuevas (neon-docks / hops-hills) contra `races.trackId` legacy (`grand-circuit`, `brewery-yard`) intacto.

## Nota de entorno (sección temporal)

- El CORS de PB incluye `http://localhost:3000` de forma TEMPORAL para este QA. Al cerrar la fase conviene quitarlo (quedó documentado por el agente de PB en su reporte de hardening).
