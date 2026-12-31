import { describe, expect, it } from "vitest";

import { BREWERY_YARD, atCheckpoint, getTrack } from "./track";
import {
  checkpointReached,
  createLapTracker,
  finishGate,
  LAP_CHECKPOINT_RADIUS,
  LAPS_TO_FINISH,
  progressLap,
} from "./lap-tracker";

/** Advances a tracker through one lap: the 3 checkpoints + the finish gate. */
function completeLap(t: ReturnType<typeof createLapTracker>) {
  let state = t;
  for (const cp of BREWERY_YARD.checkpoints) {
    state = progressLap(state, cp, cp, BREWERY_YARD).tracker;
  }
  const gate = finishGate(BREWERY_YARD);
  const z = BREWERY_YARD.spawn.z - 1;
  const crossed = progressLap(state, { x: gate.x - 0.5, z }, { x: gate.x + 0.5, z }, BREWERY_YARD);
  return crossed.tracker;
}

describe("lap-tracker", () => {
  it("starts at lap 1 with no checkpoints", () => {
    const t = createLapTracker(BREWERY_YARD);
    expect(t.lap).toBe(1);
    expect(t.checkpointIndex).toBe(0);
    expect(t.finished).toBe(false);
  });

  it("awaits the gate after all checkpoints, then completes the lap crossing it", () => {
    let t = createLapTracker(BREWERY_YARD);
    for (const cp of BREWERY_YARD.checkpoints) {
      t = progressLap(t, cp, cp, BREWERY_YARD).tracker;
    }
    // All checkpoints visited: the lap is NOT complete yet.
    expect(t.checkpointIndex).toBe(3);
    expect(t.lap).toBe(1);
    // Crossing the start/finish strip forward completes the lap.
    const gate = finishGate(BREWERY_YARD);
    const z = BREWERY_YARD.spawn.z - 1;
    const res = progressLap(t, { x: gate.x - 0.5, z }, { x: gate.x + 0.5, z }, BREWERY_YARD);
    expect(res.lapCompleted).toBe(true);
    expect(res.tracker.lap).toBe(2);
    expect(res.tracker.checkpointIndex).toBe(0);
  });

  it("ignores out-of-order checkpoints (anti-cheat)", () => {
    let t = createLapTracker(BREWERY_YARD);
    // Skip checkpoint 0: go straight to checkpoint 1.
    const cp1 = BREWERY_YARD.checkpoints[1]!;
    t = progressLap(t, cp1, cp1, BREWERY_YARD).tracker;
    expect(t.checkpointIndex).toBe(0);
    expect(t.lap).toBe(1);
  });

  it("does not count a lap when crossing the gate with pending checkpoints", () => {
    const gate = finishGate(BREWERY_YARD);
    const z = BREWERY_YARD.spawn.z - 1;
    const t = createLapTracker(BREWERY_YARD);
    const res = progressLap(t, { x: gate.x - 0.5, z }, { x: gate.x + 0.5, z }, BREWERY_YARD);
    expect(res.lapCompleted).toBe(false);
    expect(res.tracker.lap).toBe(1);
  });

  it("ignores backward gate crossings", () => {
    let t = createLapTracker(BREWERY_YARD);
    for (const cp of BREWERY_YARD.checkpoints) {
      t = progressLap(t, cp, cp, BREWERY_YARD).tracker;
    }
    const gate = finishGate(BREWERY_YARD);
    const z = BREWERY_YARD.spawn.z - 1;
    const res = progressLap(t, { x: gate.x + 0.5, z }, { x: gate.x - 0.5, z }, BREWERY_YARD);
    expect(res.lapCompleted).toBe(false);
  });

  it("finishes after LAPS_TO_FINISH laps", () => {
    let t = createLapTracker(BREWERY_YARD);
    for (let lap = 0; lap < LAPS_TO_FINISH; lap++) {
      t = completeLap(t);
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
    expect(atCheckpoint({ x: 3, z: 1 }, cp, 2)).toBe(true);
  });

  it("getTrack returns brewery-yard", () => {
    expect(getTrack("brewery-yard").checkpoints).toHaveLength(3);
  });
});
