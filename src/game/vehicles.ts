/**
 * Playable vehicle definitions (Phase 12): the classic beer truck plus four
 * new rides. Every vehicle's stats are multiplicative modifiers over the base
 * truck physics constants (TRUCK_MAX_SPEED / TRUCK_ACCEL / TRUCK_TURN_RATE)
 * and stay within ±10% of the base, so no ride is unbalanced and the collision
 * radius stays shared (TRUCK_RADIUS is NOT modified by vehicles).
 */

export const VEHICLE_IDS = [
  "truck",
  "beer-car",
  "barrel-kart",
  "delivery-van",
  "delivery-moto",
] as const;

export type VehicleId = (typeof VEHICLE_IDS)[number];

export const DEFAULT_VEHICLE: VehicleId = "truck";

/** Multiplicative physics modifiers over the base truck constants (1 = base). */
export interface VehicleStats {
  /** Multiplier over TRUCK_MAX_SPEED. */
  maxSpeed: number;
  /** Multiplier over TRUCK_ACCEL. */
  accel: number;
  /** Multiplier over TRUCK_TURN_RATE. */
  turn: number;
}

export interface VehicleDef {
  id: VehicleId;
  /** Human-readable name (UI labels). */
  name: string;
  stats: VehicleStats;
}

/**
 * The five rides. Bounds check (±10% of base): every stat lives in
 * [0.9, 1.1], asserted by vehicles.test.ts.
 */
export const VEHICLES: Record<VehicleId, VehicleDef> = {
  truck: { id: "truck", name: "Beer Truck", stats: { maxSpeed: 1, accel: 1, turn: 1 } },
  "beer-car": {
    id: "beer-car",
    name: "Beer Car",
    stats: { maxSpeed: 1.08, accel: 0.95, turn: 0.95 },
  },
  "barrel-kart": {
    id: "barrel-kart",
    name: "Barrel Kart",
    stats: { maxSpeed: 0.92, accel: 1.08, turn: 1.08 },
  },
  "delivery-van": {
    id: "delivery-van",
    name: "Delivery Van",
    stats: { maxSpeed: 1.05, accel: 0.9, turn: 0.92 },
  },
  "delivery-moto": {
    id: "delivery-moto",
    name: "Delivery Moto",
    stats: { maxSpeed: 0.9, accel: 1.1, turn: 1.1 },
  },
};

/**
 * Returns the vehicle by id, falling back to the default when unknown
 * (PB fields are optional text: any legacy or malformed value degrades to the
 * base truck instead of breaking the parse or the scene).
 *
 * @example
 * getVehicle("barrel-kart").name; // "Barrel Kart"
 * getVehicle("nope").id;          // "truck"
 */
export function getVehicle(id?: string): VehicleDef {
  if (id && (VEHICLE_IDS as readonly string[]).includes(id)) {
    return VEHICLES[id as VehicleId];
  }
  return VEHICLES[DEFAULT_VEHICLE];
}

/**
 * Deterministic vehicle assignment for a bot: same race seed + slot always
 * produce the same ride on every client (no sync needed). Slot 0 stays the
 * classic truck; the rest cycle through the new rides so a full grid shows
 * every vehicle.
 *
 * @example
 * botVehicle(42, 0); // "truck" (slot 0 is always the classic)
 * botVehicle(42, 3); // e.g. "delivery-van"
 */
export function botVehicle(seed: number, slot: number): VehicleId {
  if (slot === 0) return "truck";
  const rest = VEHICLE_IDS.filter((id) => id !== "truck");
  const index = Math.abs(Math.floor(seed + slot * 2654435761)) % rest.length;
  return rest[index] ?? "beer-car";
}
