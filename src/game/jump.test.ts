import { describe, expect, it } from "vitest";

import { airHeightAt, createJumpTrack, insideRamp, rampSurfaceHeight, stepJumpTrack } from "./jump";
import { getTrack, type Ramp } from "./track";

const ramp: Ramp = { x: 42, z: -45, halfLen: 3, halfWid: 2.5, dir: "e", height: 2.4 };
const ramps = [ramp];

describe("jump", () => {
  it("ramps are placed on asphalt straights", () => {
    for (const r of getTrack("brewery-yard").ramps) {
      if (r.dir === "e" || r.dir === "w") expect(Math.abs(r.z)).toBe(45);
      else expect(Math.abs(r.x)).toBe(70);
    }
  });

  it("rampSurfaceHeight rises linearly from entry to crest along dir", () => {
    expect(rampSurfaceHeight(ramp, 42 - 3, -45)).toBeCloseTo(0, 5);
    expect(rampSurfaceHeight(ramp, 42, -45)).toBeCloseTo(1.2, 5);
    expect(rampSurfaceHeight(ramp, 42 + 3, -45)).toBeCloseTo(2.4, 5);
    const w: Ramp = { ...ramp, dir: "w" };
    expect(rampSurfaceHeight(w, 42 + 3, -45)).toBeCloseTo(0, 5);
    expect(rampSurfaceHeight(w, 42 - 3, -45)).toBeCloseTo(2.4, 5);
  });

  it("climbs the ramp surface then launches off the crest lip and lands", () => {
    let jt = createJumpTrack();
    // Approaching from behind the entry lip (x = 37).
    let res = stepJumpTrack(jt, ramps, 38, -45, 16, 0);
    expect(res.y).toBeCloseTo(0, 5);
    jt = res.track;
    // Mid-ramp: climbs surface, still not flying.
    res = stepJumpTrack(jt, ramps, 42, -45, 16, 100);
    expect(res.y).toBeCloseTo(1.2, 5);
    expect(res.track.air).toBeNull();
    jt = res.track;
    // Exit past crest lip (x = 45.3 > halfLen boundary 45): becomes airborne.
    res = stepJumpTrack(jt, ramps, 45.4, -45, 16, 200);
    expect(res.track.air).not.toBeNull();
    expect(res.y).toBeCloseTo(ramp.height, 1);
    jt = res.track;
    // Mid-flight: above ground, airborne.
    res = stepJumpTrack(jt, ramps, 53, -45, 16, 200 + 300);
    expect(res.y).toBeGreaterThan(0.3);
    jt = res.track;
    // After duration: lands back to y=0.
    res = stepJumpTrack(jt, ramps, 60, -45, 16, 200 + 2000);
    expect(res.track.air).toBeNull();
    expect(res.y).toBe(0);
    expect(airHeightAt(200 + 2000, { startedAt: 200, durationMs: 1000, height: 2.4 })).toBeNull();
  });

  it("leaving a ramp sideways or slowly does not launch a jump", () => {
    const jt = { air: null, ramp };
    // Side exit at x = 42 (u = 0 << halfLen).
    const res = stepJumpTrack(jt, ramps, 42, -45 + 3, 16, 100);
    expect(res.track.air).toBeNull();
    expect(res.y).toBe(0);
    // Slow reverse exit near crest.
    const slow = stepJumpTrack(jt, ramps, 45.2, -45, 1, 100);
    expect(slow.track.air).toBeNull();
  });

  it("insideRamp respects footprint bounds", () => {
    expect(insideRamp(ramps, 42, -45)).toBe(ramp);
    expect(insideRamp(ramps, 42, -45 + 3)).toBeNull();
  });

  it("insideRamp orients the footprint by dir for vertical ramps", () => {
    const east: Ramp = { ...ramp, x: 70, z: 26, dir: "s" };
    const rampsS = [east];
    // Along the driving direction (z): entry at 23, crest at 29.
    expect(insideRamp(rampsS, 70, 26)).toBe(east);
    expect(insideRamp(rampsS, 70, 23.4)).toBe(east);
    expect(insideRamp(rampsS, 70, 28.6)).toBe(east);
    expect(insideRamp(rampsS, 70, 29.2)).toBeNull();
    // Across the road (x): halfWid bound.
    expect(insideRamp(rampsS, 72.2, 26)).toBe(east);
    expect(insideRamp(rampsS, 73.5, 26)).toBeNull();
    const north: Ramp = { ...ramp, x: -70, z: -26, dir: "n" };
    expect(insideRamp([north], -70, -26)).toBe(north);
    expect(insideRamp([north], -70, -29.2)).toBeNull();
  });

  it("vertical ramp launches off the crest after climbing along z", () => {
    const east: Ramp = { ...ramp, x: 70, z: 26, dir: "s", height: 2.1 };
    const rampsS = [east];
    let jt = createJumpTrack();
    // Mid-ramp: surface height rises with z.
    let res = stepJumpTrack(jt, rampsS, 70, 26, 16, 0);
    expect(res.y).toBeCloseTo(1.05, 5);
    jt = res.track;
    // Exit past the crest lip (z > 29): airborne.
    res = stepJumpTrack(jt, rampsS, 70, 29.2, 16, 100);
    expect(res.track.air).not.toBeNull();
    expect(res.y).toBeGreaterThan(1.5);
  });
});
