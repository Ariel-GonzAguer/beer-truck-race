import { describe, expect, it } from "vitest";

import {
  BREWERY_YARD,
  DEFAULT_TRACK,
  GRAND_CIRCUIT,
  HOPS_HILLS,
  NEON_DOCKS,
  SELECTABLE_TRACK_IDS,
  START_LINE_OFFSET,
  TRACK_IDS,
  TRACK_NAMES,
  getTrack,
  isTrackId,
  type TrackData,
} from "./track";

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
trackInvariants(NEON_DOCKS);
trackInvariants(HOPS_HILLS);

describe("phase 10 tracks geometry", () => {
  for (const t of [NEON_DOCKS, HOPS_HILLS]) {
    describe(t.id, () => {
      it("has an 8-slot grid behind the finish strip", () => {
        expect(t.botSpawns).toHaveLength(8);
        expect(t.botSpawns.every((s) => s.heading === t.spawn.heading)).toBe(true);
      });

      it("has at least 3 ordered checkpoint gates matching checkpoints", () => {
        expect(t.checkpointGates.length).toBeGreaterThanOrEqual(3);
        expect(t.checkpointGates.map((g) => g.cp)).toEqual(t.checkpointGates.map((_, i) => i));
        for (const gate of t.checkpointGates) {
          expect(gate.center).toEqual(t.checkpoints[gate.cp]);
        }
      });

      it("has ramps and power-up pads on the asphalt", () => {
        expect(t.ramps.length).toBeGreaterThanOrEqual(3);
        expect(t.pickups.length).toBeGreaterThanOrEqual(4);
        for (const r of t.ramps) expect(onRoad(t, r.x, r.z)).toBe(true);
        for (const p of t.pickups) expect(onRoad(t, p.x, p.z)).toBe(true);
      });

      it("keeps walls, obstacles, barrels and gate posts off the asphalt", () => {
        const corners = (b: { minX: number; minZ: number; maxX: number; maxZ: number }) => [
          { x: b.minX, z: b.minZ },
          { x: b.maxX, z: b.minZ },
          { x: b.minX, z: b.maxZ },
          { x: b.maxX, z: b.maxZ },
        ];
        // Wall AABBs are square boxes hugging rotated curves: their corners
        // may graze the road edge, so check the wall center instead.
        for (const w of t.walls)
          expect(onRoad(t, (w.minX + w.maxX) / 2, (w.minZ + w.maxZ) / 2)).toBe(false);
        for (const o of t.obstacles)
          for (const c of corners(o)) expect(onRoad(t, c.x, c.z)).toBe(false);
        for (const b of t.barrels) expect(onRoad(t, b.x, b.z)).toBe(false);
        for (const s of t.solids)
          for (const c of corners(s)) expect(onRoad(t, c.x, c.z)).toBe(false);
        // Hop rows (hops-hills) sit in the infield, clear of the asphalt.
        for (const row of t.rows ?? []) {
          for (const c of corners(row)) expect(onRoad(t, c.x, c.z)).toBe(false);
          expect(onRoad(t, (row.minX + row.maxX) / 2, (row.minZ + row.maxZ) / 2)).toBe(false);
        }
      });

      it("derives continuous edge lines inside the bounds", () => {
        expect(t.edgeLines.length).toBeGreaterThan(10);
        const b = t.bounds;
        for (const s of t.edgeLines) {
          expect(s.x).toBeGreaterThan(b.minX - 2);
          expect(s.x).toBeLessThan(b.maxX + 2);
          expect(s.z).toBeGreaterThan(b.minZ - 2);
          expect(s.z).toBeLessThan(b.maxZ + 2);
        }
      });

      it("has its own theme textures", () => {
        expect(t.theme.floorSrc).not.toBe(BREWERY_YARD.theme.floorSrc);
        expect(t.theme.skySrc).not.toBe(BREWERY_YARD.theme.skySrc);
        expect(NEON_DOCKS.theme.skySrc).not.toBe(HOPS_HILLS.theme.skySrc);
      });
    });
  }

  it("neon-docks and hops-hills have distinct layouts", () => {
    expect(NEON_DOCKS.bounds).not.toEqual(HOPS_HILLS.bounds);
    expect(NEON_DOCKS.route).not.toEqual(HOPS_HILLS.route);
  });
});

describe("track contract (Phase 10)", () => {
  it("TRACK_IDS lists the four playable tracks", () => {
    expect([...TRACK_IDS]).toEqual(
      expect.arrayContaining(["grand-circuit", "neon-docks", "hops-hills", "brewery-yard"]),
    );
    for (const id of TRACK_IDS) {
      expect(getTrack(id).id).toBe(id);
      expect(TRACK_NAMES[id].length).toBeGreaterThan(0);
    }
  });

  it("getTrack falls back to the default for unknown or empty ids", () => {
    expect(DEFAULT_TRACK).toBe("grand-circuit");
    expect(getTrack("nope")).toBe(GRAND_CIRCUIT);
    expect(getTrack(undefined)).toBe(GRAND_CIRCUIT);
    expect(getTrack("")).toBe(GRAND_CIRCUIT);
  });

  it("isTrackId accepts known ids and rejects anything else", () => {
    expect(isTrackId("neon-docks")).toBe(true);
    expect(isTrackId("hops-hills")).toBe(true);
    expect(isTrackId("nope")).toBe(false);
    expect(isTrackId(undefined)).toBe(false);
    expect(isTrackId(42)).toBe(false);
  });

  it("the lobby selector offers the three public tracks (no QA-only track)", () => {
    expect([...SELECTABLE_TRACK_IDS]).toEqual(["grand-circuit", "neon-docks", "hops-hills"]);
    expect(SELECTABLE_TRACK_IDS as readonly string[]).not.toContain("brewery-yard");
  });
});
