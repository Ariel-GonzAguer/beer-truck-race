import { describe, expect, it } from "vitest";

import {
  GROWTH_FACTOR,
  GROWTH_MS,
  MALTA_SPEED,
  POWERUPS,
  POWERUP_HOLD_MS,
  POWERUP_IDS,
  PUDDLE_RADIUS,
  TURBO_MS,
  TURBO_MULTIPLIER,
  inPuddle,
  isActive,
  isGrown,
  isInstant,
  makeEffect,
  maltaHits,
  maltaStep,
  pickup,
  speedMultiplier,
  tickEffects,
  tickSlot,
} from "./powerups";

describe("pickup slot (held until the user fires it)", () => {
  it("holds every power-up in the slot for POWERUP_HOLD_MS", () => {
    for (const id of POWERUP_IDS) {
      const slot = pickup(null, id, 1000);
      expect(slot.id).toBe(id);
      expect(slot.expiresAt).toBe(1000 + POWERUP_HOLD_MS);
    }
  });

  it("the new pickup replaces the current slot", () => {
    const first = pickup(null, "lupulo", 0);
    const second = pickup(first, "malta", 100);
    expect(second.id).toBe("malta");
    expect(second.expiresAt).toBe(100 + POWERUP_HOLD_MS);
  });

  it("expires the held slot at the deadline", () => {
    const slot = pickup(null, "malta", 0);
    expect(isActive(slot, POWERUP_HOLD_MS - 1)).toBe(true);
    expect(isActive(slot, POWERUP_HOLD_MS)).toBe(false);
    expect(tickSlot(slot, POWERUP_HOLD_MS)).toBeNull();
  });
});

describe("power-up kinds per Ariel's spec", () => {
  it("lupulo and levadura are timed effects, malta and agua are instant", () => {
    expect(isInstant("lupulo")).toBe(false);
    expect(isInstant("levadura")).toBe(false);
    expect(isInstant("malta")).toBe(true);
    expect(isInstant("agua")).toBe(true);
  });

  it("instant power-ups return no timed effect from makeEffect", () => {
    expect(makeEffect("malta", 1000)).toBeNull();
    expect(makeEffect("agua", 1000)).toBeNull();
  });
});

describe("lupulo (turbo)", () => {
  it("multiplies speed by TURBO_MULTIPLIER only while active", () => {
    const effect = makeEffect("lupulo", 1000)!;
    expect(effect.expiresAt).toBe(1000 + TURBO_MS);
    expect(speedMultiplier([effect], 1001)).toBe(TURBO_MULTIPLIER);
    expect(speedMultiplier([effect], effect.expiresAt)).toBe(1);
    expect(speedMultiplier([], 1001)).toBe(1);
  });
});

describe("levadura (growth x2)", () => {
  it("grows the truck x2 while active", () => {
    const effect = makeEffect("levadura", 0)!;
    expect(effect.expiresAt).toBe(GROWTH_MS);
    expect(GROWTH_FACTOR).toBe(2);
    expect(isGrown([effect], 1)).toBe(true);
    expect(isGrown(tickEffects([effect], effect.expiresAt), effect.expiresAt)).toBe(false);
  });

  it("tickEffects prunes only expired effects", () => {
    const turbo = makeEffect("lupulo", 0)!;
    const grow = makeEffect("levadura", 1000)!;
    const remaining = tickEffects([turbo, grow], turbo.expiresAt);
    expect(remaining).toEqual([grow]);
  });
});

describe("malta (bomb forward)", () => {
  it("moves straight along its velocity", () => {
    const pos = maltaStep({ x: 10, z: -5, vx: 0, vz: -MALTA_SPEED, bornAt: 0 }, 0.5);
    expect(pos.x).toBeCloseTo(10);
    expect(pos.z).toBeCloseTo(-5 - MALTA_SPEED * 0.5);
  });

  it("hits rivals inside the hit radius and misses outside", () => {
    expect(maltaHits({ x: 0, z: 0 }, { x: 1, z: 1 })).toBe(true);
    expect(maltaHits({ x: 0, z: 0 }, { x: 10, z: 0 })).toBe(false);
  });
});

describe("agua (slippery puddle)", () => {
  it("detects trucks inside an active puddle and ignores expired ones", () => {
    const puddles = [{ x: 5, z: 5, r: PUDDLE_RADIUS, until: 5000 }];
    expect(inPuddle(puddles, 6, 6, 1000)).toBe(true);
    expect(inPuddle(puddles, 20, 20, 1000)).toBe(false);
    expect(inPuddle(puddles, 6, 6, 5000)).toBe(false);
  });
});

describe("power-up definitions", () => {
  it("exposes a name, sprite and hint for all four", () => {
    for (const id of POWERUP_IDS) {
      expect(POWERUPS[id].name.length).toBeGreaterThan(0);
      expect(POWERUPS[id].sprite.startsWith("/")).toBe(true);
      expect(POWERUPS[id].hint.length).toBeGreaterThan(0);
    }
  });
});
