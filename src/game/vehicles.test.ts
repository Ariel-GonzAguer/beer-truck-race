import { describe, expect, it } from "vitest";

import {
  botVehicle,
  DEFAULT_VEHICLE,
  getVehicle,
  VEHICLE_IDS,
  VEHICLES,
  type VehicleId,
} from "./vehicles";

/** The base truck's real stats (mirrors truck-physics constants). */
const BASE = { maxSpeed: 18, accel: 14, turn: 1.8 };

describe("vehicles registry", () => {
  it("lists the five rides with truck as default", () => {
    expect([...VEHICLE_IDS]).toEqual([
      "truck",
      "beer-car",
      "barrel-kart",
      "delivery-van",
      "delivery-moto",
    ]);
    expect(DEFAULT_VEHICLE).toBe("truck");
    expect(getVehicle().id).toBe("truck");
    expect(getVehicle("nope").id).toBe("truck");
    expect(getVehicle(undefined).id).toBe("truck");
    expect(getVehicle("barrel-kart").name).toBe("Barrel Kart");
  });

  it("keeps every stat within ±10% of the base truck", () => {
    for (const id of VEHICLE_IDS) {
      const { stats } = VEHICLES[id as VehicleId];
      for (const key of ["maxSpeed", "accel", "turn"] as const) {
        expect(stats[key], `${id}.${key}`).toBeGreaterThanOrEqual(0.9);
        expect(stats[key], `${id}.${key}`).toBeLessThanOrEqual(1.1);
      }
    }
    // Sanity: the multipliers really map to the base constants.
    const van = VEHICLES["delivery-van"].stats;
    expect(BASE.maxSpeed * van.maxSpeed).toBeLessThanOrEqual(BASE.maxSpeed * 1.1);
  });

  it("assigns bots deterministically with variety", () => {
    // Same seed + slot always agree.
    for (let slot = 0; slot < 8; slot++) {
      expect(botVehicle(42, slot)).toBe(botVehicle(42, slot));
    }
    // Slot 0 keeps the classic truck.
    expect(botVehicle(1, 0)).toBe("truck");
    expect(botVehicle(999, 0)).toBe("truck");
    // A full grid cycles through every ride.
    const used = new Set<string>();
    for (let slot = 0; slot < 5; slot++) used.add(botVehicle(7, slot));
    expect(used.size).toBe(5);
  });
});
