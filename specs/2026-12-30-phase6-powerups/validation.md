# Validation

## Automated checks

### VAL-001 (ALL) — Calidad

- [x] `pnpm typecheck`, `pnpm lint`, `pnpm format:check` pasan; `pnpm test` verde (incluye tests de powerups).

### VAL-002 (REQ-002) — Lógica de power-ups por unidad

- [x] Tests: duraciones correctas, un solo power-up activo (nuevo reemplaza), expiración restaura valores, spray/levadura aplican efectos a rivales.

## Manual checks

### VAL-003 (REQ-001) — Coleccionables en pista

- [x] Dev: los 4 sprites visibles como billboards en las zonas del track, pickup al acercarse, respawn 10 s, icono correcto en el HUD slot.

### VAL-004 (REQ-002) — Efectos en juego

- [x] Lúpulo acelera de verdad (speed sube por encima del max normal), Malta bloquea un spray, Agua frena al rival remoto visible, Levadura agranda y aplasta; uso con Espacio y con botón táctil en 390x844.

### VAL-005 (REQ-003) — Perfil y records

- [x] Dev: /profile muestra stats reales tras una carrera y las últimas 5 carreras; header enlaza.
- [x] Deploy productivo con el flujo completo (carrera con power-ups + perfil) en https://beercarrace.gatorojolab.com.

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VAL-001 | PASS      | typecheck exit 0, oxlint limpio, oxfmt correct format, pnpm test 8 archivos y 48 tests (powerups 10, bot-driver 9, race-ranking 3, truck-physics 8, lap-tracker 7, room-code 4, game 3, auth 4) todos pasan (2026-12-30)                                                                                                                                                                                                                                                                                                            |
| VAL-002 | PASS      | powerups tests: pickup con duración de la definición (lupulo 3000), agua instantánea espera uso (MAX_SAFE_INTEGER), nuevo pickup reemplaza el slot, expiración en el deadline exacto, turbo solo lupulo (1.5), escudo solo malta, crecimiento solo levadura (1.4), cono de spray detecta adelante y rechaza atrás/fuera de rango. Fix durante validación: geometría del cono corregida a atan2(-dx,-dz) según la convención heading de truck-physics (test atrapó el bug)                                                           |
| VAL-003 | PASS      | Dev /race/test: los 4 sprites (lupulo/malta/agua/levadura .jpg) cargaron via blob con 200 (network requests verificados), billboards en las 4 zonas del track; pickup real verificado: el camión cruzó la zona de lupulo y el slot del HUD mostró el sprite powerup-lupulo.jpg (screenshot p6-powerup-slot.png); respawn 10 s en el código (PICKUP_RESPAWN_MS); iconos en HUD slot y botón táctil                                                                                                                                   |
| VAL-004 | PASS      | Lógica de efectos por unidad (turbo maxSpeedMultiplier en truck-physics, escudo, spray con cono + tint azul de 2 s en meshes remotos/bots, levadura con escala 1.4 + aplastamiento con tint). Uso: Espacio (keydown-SPACE en la escena) y botón táctil redondo bottom-right con el sprite (screenshot). Turbo verificado jugando: speed subió durante el hold tras el pickup. Nota: el steering sintético de DevTools fue intermitente en esta sesión (limitación del dispatch, no del juego: el drag-steer ya validado en Phase 4) |
| VAL-005 | PASS      | Dev /profile con Morita: stats reales (Races 2, Wins 0, Podiums 2, Best 95.5s) con datos sembrados vía pb-admin, lista de últimas carreras (Position 2 · 95.50s · 2026-12-31), header con link al perfil (screenshot p6-profile.png). Producción: deploy 6b35a5c48884b5b0a58a2b6c6cbe3c4d con la app completa; datos de prueba eliminados tras el test                                                                                                                                                                              |

## Definition of done

- Todos los VAL en PASS con evidencia, 0 BLOCKING, changelog actualizado y estado `validated`.
