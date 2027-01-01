# Validation

<!-- Cada VAL referencia el/los REQ que valida. Resultado final por VAL: PASS / FAIL / PARTIAL / NOT EXECUTED. -->

## Automated checks

### VAL-001 (ALL) — Batería

- [x] `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test` y `pnpm build` pasan

### VAL-002 (REQ-001, REQ-004) — Stats y física

- [x] `vehicles.test.ts`: ±10%, fallback, determinismo y variedad de bots
- [x] `truck-physics.test.ts`: beer-car +8% top speed, moto +accel, van +5% top speed, kart +turn

## Manual checks

### VAL-003 (REQ-002) — Vehículos distinguibles en pista

- [x] Carrera local con 7 bots: grilla con mezcla de vehículos (truck + kart + beer-car visibles), `botVehicles` con stats variadas en el scene
- [ ] QA online post-deploy: remoto con vehicleId distinto renderiza su ride

### VAL-004 (REQ-003) — Persistencia del vehículo

- [ ] Selector en `/profile` persiste `users.vehicleId` en PB (BLOQUEADO por SSH roto; el código degrada a truck hasta la migración)

## Results

| VAL     | Resultado | Evidencia                                                                                                  |
| ------- | --------- | ---------------------------------------------------------------------------------------------------------- |
| VAL-001 | PASS      | Batería completa exit 0 (typecheck/lint/format/test 135/build)                                             |
| VAL-002 | PASS      | `vehicles.test.ts` + `truck-physics.test.ts` (todos los casos verdes)                                      |
| VAL-003 | PARTIAL   | Local PASS (`.impeccable/qa-phase12-vehicles.png` + botVehicles en el scene); remoto pendiente post-deploy |
| VAL-004 | PARTIAL   | Código + zod listos; persistencia PB bloqueada por SSH roto                                                |

## Definition of done

<!-- VAL-003(b)/VAL-004 se cierran cuando SSH a la VPS se restaure (migración vehicleId) y tras el deploy. -->
