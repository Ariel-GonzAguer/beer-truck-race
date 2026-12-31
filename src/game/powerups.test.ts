import { describe, expect, it } from "vitest";

import {
  GROWTH_FACTOR,
  POWERUPS,
  SPRAY_SLOWDOWN,
  TURBO_MULTIPLIER,
  hasShield,
  inSprayCone,
  isActive,
  isGrown,
  pickup,
  speedMultiplier,
  tickSlot,
} from "./powerups";

describe("pickup", () => {
  it("sets duration from the definition", () => {
    const slot = pickup(null, "lupulo", 1000);
    expect(slot.id).toBe("lupulo");
    expect(slot.expiresAt).toBe(1000 + POWERUPS.lupulo.durationMs);
  });

  it("instant power-ups (agua) wait until used", () => {
    const slot = pickup(null, "agua", 1000);
    expect(slot.expiresAt).toBe(Number.MAX_SAFE_INTEGER);
  });

  it("the new pickup replaces the current slot", () => {
    const first = pickup(null, "lupulo", 0);
    const second = pickup(first, "malta", 100);
    expect(second.id).toBe("malta");
  });
});

describe("isActive / tickSlot", () => {
  it("expires at the deadline", () => {
    const slot = pickup(null, "lupulo", 0);
    expect(isActive(slot, POWERUPS.lupulo.durationMs - 1)).toBe(true);
    expect(isActive(slot, POWERUPS.lupulo.durationMs)).toBe(false);
    expect(tickSlot(slot, POWERUPS.lupulo.durationMs)).toBeNull();
  });
});

describe("effect queries", () => {
  const turbo = pickup(null, "lupulo", 0);
  const shield = pickup(null, "malta", 0);
  const grow = pickup(null, "levadura", 0);

  it("turbo multiplies speed only for lupulo", () => {
    expect(speedMultiplier(turbo, 1)).toBe(TURBO_MULTIPLIER);
    expect(speedMultiplier(shield, 1)).toBe(1);
    expect(speedMultiplier(null, 1)).toBe(1);
  });

  it("shield blocks only for malta", () => {
    expect(hasShield(shield, 1)).toBe(true);
    expect(hasShield(turbo, 1)).toBe(false);
    expect(hasShield(null, 1)).toBe(false);
  });

  it("growth applies only for levadura", () => {
    expect(isGrown(grow, 1)).toBe(true);
    expect(GROWTH_FACTOR).toBeGreaterThan(1);
    expect(isGrown(turbo, 1)).toBe(false);
  });
});

describe("inSprayCone", () => {
  const origin = { x: 0, z: 0 };

  it("detects targets inside the forward cone", () => {
    // heading 0 => forward is -z: a target at (0,-5) is inside.
    expect(inSprayCone({ x: 0, z: -5 }, origin, 0)).toBe(true);
    expect(inSprayCone({ x: 3, z: -6 }, origin, 0)).toBe(true);
  });

  it("rejects targets behind or out of range", () => {
    expect(inSprayCone({ x: 0, z: 5 }, origin, 0)).toBe(false);
    expect(inSprayCone({ x: 0, z: -20 }, origin, 0)).toBe(false);
  });
});

describe("constants", () => {
  it("spray slows down but does not stop", () => {
    expect(SPRAY_SLOWDOWN).toBeGreaterThan(0);
    expect(SPRAY_SLOWDOWN).toBeLessThan(1);
  });
});
