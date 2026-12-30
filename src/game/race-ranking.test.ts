import { describe, expect, it } from "vitest";

import { positionOf, rankRacers, type RankEntry } from "./race-ranking";

function entry(overrides: Partial<RankEntry> & { id: string }): RankEntry {
  return {
    name: overrides.id,
    finished: false,
    lap: 1,
    checkpointIndex: 0,
    point: { x: 0, z: 0 },
    nextCheckpoint: { x: 10, z: 0 },
    totalTimeMs: 0,
    bestLapMs: null,
    ...overrides,
  };
}

describe("rankRacers", () => {
  it("finished racers rank first by total time", () => {
    const ranked = rankRacers([
      entry({ id: "a", finished: true, totalTimeMs: 60000 }),
      entry({ id: "b", finished: true, totalTimeMs: 55000 }),
      entry({ id: "c" }),
    ]);
    expect(ranked.map((r) => r.id)).toEqual(["b", "a", "c"]);
  });

  it("ranks by lap, then checkpoint, then distance to next checkpoint", () => {
    const ranked = rankRacers([
      entry({
        id: "behind",
        lap: 1,
        checkpointIndex: 2,
        point: { x: 50, z: 0 },
        nextCheckpoint: { x: 0, z: 32 },
      }),
      entry({
        id: "mid",
        lap: 2,
        checkpointIndex: 0,
        point: { x: 0, z: 0 },
        nextCheckpoint: { x: 45, z: 0 },
      }),
      entry({
        id: "ahead",
        lap: 2,
        checkpointIndex: 1,
        point: { x: 0, z: 0 },
        nextCheckpoint: { x: 0, z: 32 },
      }),
      entry({
        id: "closest",
        lap: 2,
        checkpointIndex: 0,
        point: { x: 40, z: 0 },
        nextCheckpoint: { x: 45, z: 0 },
      }),
    ]);
    expect(ranked.map((r) => r.id)).toEqual(["ahead", "closest", "mid", "behind"]);
  });

  it("positionOf returns 1-based ranking", () => {
    const entries = [
      entry({ id: "first", lap: 3, checkpointIndex: 2 }),
      entry({ id: "second", lap: 2 }),
      entry({ id: "third", lap: 1 }),
    ];
    expect(positionOf(entries, "first")).toBe(1);
    expect(positionOf(entries, "second")).toBe(2);
    expect(positionOf(entries, "third")).toBe(3);
  });
});
