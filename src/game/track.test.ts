import { describe, expect, it } from "vitest";

import { BREWERY_YARD, GRAND_CIRCUIT, START_LINE_OFFSET, type TrackData } from "./track";

/** True when the point lies inside a road strip (rotated rect). */
function onRoad(track: TrackData, x: number, z: number): boolean {
  return track.road.some((strip) => {
    const a = strip.angle ?? 0;
    const dx = x - strip.x;
    const dz = z - strip.z;
    const lx = dx * Math.cos(a) - dz * Math.sin(a);
    const lz = dx * Math.sin(a) + dz * Math.cos(a);
    return Math.abs(lx) <= strip.w / 2 && Math.abs(lz) <= strip.d / 2;
  });
}

/** Structural invariants every track must satisfy. */
function trackInvariants(t: TrackData): void {
  describe(`${t.id} geometry`, () => {
    it("route is a closed loop", () => {
      const first = t.route[0]!;
      const last = t.route[t.route.length - 1]!;
      expect(Math.hypot(first.x - last.x, first.z - last.z)).toBeLessThan(25);
    });

    it("every checkpoint gate sits on the racing line", () => {
      for (const gate of t.checkpointGates) {
        const d = Math.min(
          ...t.route.map((p) => Math.hypot(p.x - gate.center.x, p.z - gate.center.z)),
        );
        expect(d).toBeLessThanOrEqual(8);
      }
    });

    it("road strips cover the whole racing line", () => {
      for (let i = 0; i < t.route.length; i++) {
        const p = t.route[i]!;
        expect(onRoad(t, p.x, p.z), `waypoint ${i} (${p.x}, ${p.z}) uncovered`).toBe(true);
      }
    });

    it("spawn and finish strip sit on the asphalt", () => {
      expect(onRoad(t, t.spawn.x, t.spawn.z)).toBe(true);
      const fx = t.spawn.x + START_LINE_OFFSET;
      expect(onRoad(t, fx, t.spawn.z)).toBe(true);
    });

    it("bot spawns sit on the asphalt behind the finish strip", () => {
      for (const s of t.botSpawns) {
        expect(onRoad(t, s.x, s.z), `bot spawn (${s.x}, ${s.z}) off road`).toBe(true);
        expect(s.x).toBeLessThan(t.spawn.x + START_LINE_OFFSET);
      }
    });

    it("power-up pads sit on the asphalt", () => {
      for (const p of t.pickups) {
        expect(onRoad(t, p.x, p.z), `pickup (${p.x}, ${p.z}) off road`).toBe(true);
      }
    });

    it("ramps sit on the asphalt", () => {
      for (const r of t.ramps) {
        expect(onRoad(t, r.x, r.z), `ramp (${r.x}, ${r.z}) off road`).toBe(true);
      }
    });
  });
}

trackInvariants(BREWERY_YARD);
trackInvariants(GRAND_CIRCUIT);
