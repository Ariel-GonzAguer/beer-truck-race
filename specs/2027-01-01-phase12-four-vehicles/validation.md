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

- [x] Selector en `/profile` persiste `users.vehicleId` en PB: elegido delivery-moto, reload completo del navegador y el select + el auth record siguen en delivery-moto (doble confirmación)

## Results

| VAL     | Resultado | Evidencia                                                                                                  |
| ------- | --------- | ---------------------------------------------------------------------------------------------------------- |
| VAL-001 | PASS      | Batería completa exit 0 (typecheck/lint/format/test 135/build)                                             |
| VAL-002 | PASS      | `vehicles.test.ts` + `truck-physics.test.ts` (todos los casos verdes)                                      |
| VAL-003 | PARTIAL   | Local PASS (`.impeccable/qa-phase12-vehicles.png` + botVehicles en el scene); remoto pendiente post-deploy |
| VAL-004 | PASS      | QA del DOM: delivery-moto elegido + reload → select y `pb.authStore.record.vehicleId` persistidos          |

## Definition of done

<!-- VAL-003(b) se cierra post-deploy verificando un remoto con vehicleId distinto. -->
