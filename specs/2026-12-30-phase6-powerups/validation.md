# Validation

## Automated checks

### VAL-001 (ALL) — Calidad

- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm format:check` pasan; `pnpm test` verde (incluye tests de powerups).

### VAL-002 (REQ-002) — Lógica de power-ups por unidad

- [ ] Tests: duraciones correctas, un solo power-up activo (nuevo reemplaza), expiración restaura valores, spray/levadura aplican efectos a rivales.

## Manual checks

### VAL-003 (REQ-001) — Coleccionables en pista

- [ ] Dev: los 4 sprites visibles como billboards en las zonas del track, pickup al acercarse, respawn 10 s, icono correcto en el HUD slot.

### VAL-004 (REQ-002) — Efectos en juego

- [ ] Lúpulo acelera de verdad (speed sube por encima del max normal), Malta bloquea un spray, Agua frena al rival remoto visible, Levadura agranda y aplasta; uso con Espacio y con botón táctil en 390x844.

### VAL-005 (REQ-003) — Perfil y records

- [ ] Dev: /profile muestra stats reales tras una carrera y las últimas 5 carreras; header enlaza.
- [ ] Deploy productivo con el flujo completo (carrera con power-ups + perfil) en https://beercarrace.gatorojolab.com.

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
