# Requirements

## Scope

Phase 12 del roadmap: cuatro vehículos nuevos (carro-cerveza, kart de barril, furgón de reparto, moto de reparto) con meshes y sprites propios, stats dentro de ±10% del truck actual, radio de colisión constante, y elección de vehículo por jugador persistida en PB con plumbing hasta la escena. Los bots eligen tipo por `botSeed` (determinista). NO incluye: stats fuera del ±10%, vehículos con física distinta (derrapes, turbos propios), ni cambios de reglas de PB.

## Requirements

### REQ-001 — Definiciones y física por vehículo

**Acceptance criteria**:

- [ ] `src/game/vehicles.ts`: `VEHICLE_IDS` (truck, beer-car, barrel-kart, delivery-van, delivery-moto), `DEFAULT_VEHICLE = "truck"`, `getVehicle(id)` con fallback, y stats multiplicativas por vehículo (maxSpeed/accel/turn) dentro de ±10% de los valores base del truck.
- [ ] `stepTruck` aplica las stats del vehículo (aceleración, velocidad punta y giro) sin cambiar el radio de colisión (`TRUCK_RADIUS` intacto).
- [ ] Los bots usan las stats de su vehículo asignado (`stepBot` las propaga); la asignación es determinista por `botSeed` + slot y siempre incluye variedad.

### REQ-002 — Meshes 3D por vehículo

**Acceptance criteria**:

- [ ] `buildTruck` (truck-builder) construye un mesh distinto por vehículo con primitivas World3D y texturas existentes (cab, oak, crate), todos con ruedas que giran y `TruckMesh` compatible (container + wheels + parts para tint/fade).
- [ ] El camión del jugador, los bots y los remotos renderizan su tipo de vehículo.

### REQ-003 — Persistencia y sincronización

**Acceptance criteria**:

- [ ] PB: campo text opcional `vehicleId` en `users` y en `race_states` (migración versionada + PATCH caliente, mismo patrón que rooms.trackId).
- [ ] zod: `userSchema.vehicleId` y `raceStateSchema.vehicleId` con fallback seguro al default.
- [ ] El jugador elige vehículo en `/profile` (selector con los 5, persiste en su user) y la escena lo recibe por la sesión.
- [ ] El publish de `race_states` incluye el `vehicleId` del jugador; los remotos construyen su mesh con el vehicleId recibido.

### REQ-004 — Validación

**Acceptance criteria**:

- [ ] Tests: stats dentro del ±10%, `getVehicle` fallback, `botVehicle` determinista, física con stats aplicadas.
- [ ] Batería (`typecheck`, `lint`, `format:check`, `test`, `build`) verde.
- [ ] QA local: carrera con bots mostrando los 5 vehículos distinguibles; QA online post-deploy con elección persistida.

## Assumptions

- Meshes por primitivas (boxes/cylinders) con texturas existentes: no se generan sprites nuevos por vehículo (el sprite no es visible en juego 3D; el perfil usa el mismo estilo de tarjeta).
- Stats multiplicativas sobre las constantes base (TRUCK_MAX_SPEED/ACCEL/TURN_RATE): cualquier combo queda dentro del ±10% por diseño de la tabla.
- Radio de colisión constante: los meshes pueden variar de tamaño visual pero no la física de contactos.

## Clarifications

- **Decisión de implementación (inferida)**: la versión remota del vehicleId viaja en `race_states` (no en rooms): los remotos ya procesan esos records por frame y así el mesh se crea una vez por jugador con el tipo correcto.
- **Elección por perfil**: se persiste en `users` (no en rooms): aplica a todas las carreras del jugador sin tocar el flujo de salas.

## Change log

- 2027-01-01: Spec creada por instrucción de Ariel ("continue con las fases" — Phase 12 del roadmap); implementación autorizada por esa instrucción.
