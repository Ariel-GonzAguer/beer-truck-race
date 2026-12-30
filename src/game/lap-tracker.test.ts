import { describe, expect, it } from "vitest";

import { BREWERY_YARD, atCheckpoint, getTrack } from "./track";
import {
  checkpointReached,
  createLapTracker,
  LAP_CHECKPOINT_RADIUS,
  LAPS_TO_FINISH,
  progressLap,
} from "./lap-tracker";

describe("lap-tracker", () => {
  it("starts at lap 1 with no checkpoints", () => {
    const t = createLapTracker(BREWERY_YARD);
    expect(t.lap).toBe(1);
    expect(t.checkpointIndex).toBe(0);
    expect(t.finished).toBe(false);
  });

  it("advances checkpoints in order and completes a lap after all 3", () => {
    let t = createLapTracker(BREWERY_YARD);
    for (const cp of BREWERY_YARD.checkpoints as { x: number; z: number }[]) {
      t = progressLap(t, cp, BREWERY_YARD.checkpoints).tracker;
    }
    expect(t.lap).toBe(2);
    expect(t.checkpointIndex).toBe(0);
    expect(t.finished).toBe(false);
  });

  it("ignores out-of-order checkpoints (anti-cheat)", () => {
    let t = createLapTracker(BREWERY_YARD);
    // Skip checkpoint 0: go straight to checkpoint 1.
    const cp1 = BREWERY_YARD.checkpoints[1]!;
    t = progressLap(t, cp1, BREWERY_YARD.checkpoints).tracker;
    expect(t.checkpointIndex).toBe(0);
    expect(t.lap).toBe(1);
  });

  it("finishes after LAPS_TO_FINISH laps", () => {
    let t = createLapTracker(BREWERY_YARD);
    for (let lap = 0; lap < LAPS_TO_FINISH; lap++) {
      for (const cp of BREWERY_YARD.checkpoints as { x: number; z: number }[]) {
        t = progressLap(t, cp, BREWERY_YARD.checkpoints).tracker;
      }
    }
    expect(t.lap).toBe(LAPS_TO_FINISH);
    expect(t.finished).toBe(true);
  });

  it("checkpointReached uses the configured radius", () => {
    const cp = BREWERY_YARD.checkpoints[0]!;
    expect(checkpointReached({ x: cp.x, z: cp.z }, cp)).toBe(true);
    expect(checkpointReached({ x: cp.x + LAP_CHECKPOINT_RADIUS + 1, z: cp.z }, cp)).toBe(false);
  });

  it("atCheckpoint matches distance math", () => {
    const cp = { x: 1, z: 1 };
    expect(atCheckpoint({ x: 2, z: 1 }, cp, 1)).toBe(true);
    expect(atCheckpoint({ x: 3, z: 1 }, cp, 1)).toBe(false);
  });

  it("getTrack returns brewery-yard", () => {
    expect(getTrack("brewery-yard").checkpoints).toHaveLength(3);
  });
});
