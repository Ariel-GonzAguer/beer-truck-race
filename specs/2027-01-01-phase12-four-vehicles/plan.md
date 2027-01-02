# Plan

<!-- Cada TASK referencia el/los REQ que implementa. Marcar las sub-tareas a medida que se completan: status.js deriva el progreso de estos checkboxes. -->

## TASK-001 (REQ-001) — Definiciones y física por vehículo

- [x] 1.1. `src/game/vehicles.ts`: VEHICLE_IDS, DEFAULT_VEHICLE, getVehicle con fallback, stats multiplicativas dentro de ±10%.
- [x] 1.2. `stepTruck` aplica las stats (vehicle en StepOptions); TRUCK_RADIUS intacto.
- [x] 1.3. Bots: asignación determinista `botVehicle(seed, slot)` (slot 0 = truck clásico, el resto cicla), `stepBot` propaga las stats, `createBot` las recibe.

## TASK-002 (REQ-002) — Meshes 3D por vehículo

- [x] 2.1. `truck-builder.ts`: `buildVehicle(...)` con 5 variantes (truck clásico, beer-car con tanque cobre, barrel-kart con barril como cabina, delivery-van de crates, delivery-moto con cajón), todas con ruedas que giran y TruckMesh compatible; `buildTruck` queda como alias del clásico.

## TASK-003 (REQ-003) — Persistencia y sincronización

- [x] 3.1. PB: campos text `vehicleId` en `users` y `race_states` (migraciones `1798848067_updated_users.js` y `1798848057_updated_race_states.js`, PATCH caliente, history-sync, backup previo, health 200). Migraciones versionadas en `pb_migrations/` del repo.
- [x] 3.2. zod: `userSchema.vehicleId` y `raceStateSchema.vehicleId` con catch al default (degrada a truck mientras el campo no exista).
- [x] 3.3. Selector de vehículo en `/profile` (persist en users + rollback en error) y escena lee el ride del authStore.
- [x] 3.4. `race_states` publica `vehicleId`; remotos construyen su mesh con el vehicleId recibido (fallback truck).
- [x] 3.5. Preview 3D en vivo del vehículo en `/profile` (`vehicle-preview.tsx`): mini Phaser World3D que renderiza el mesh REAL de `buildVehicle` girando en un pad; cambia sin reiniciar el juego. Evidencia: `.impeccable/qa-phase12-preview.png`.

## TASK-004 (REQ-004) — Tests y batería

- [x] 4.1. Tests: ±10%, fallback, determinismo de bots, física por vehículo (top speed/accel/turn).
- [x] 4.2. Batería verde (typecheck, lint, format:check, test 135+, build).
