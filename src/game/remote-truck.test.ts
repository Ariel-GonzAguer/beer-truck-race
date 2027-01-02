import { describe, expect, it } from "vitest";

import type { RaceState } from "../lib/pb";
import { createRemoteTruck, sampleFromState } from "./remote-truck";

function state(overrides: Partial<RaceState> = {}): RaceState {
  return {
    id: "s1",
    race: "r1",
    user: "u1",
    x: 0,
    z: 0,
    heading: 0,
    speed: 0,
    lap: 1,
    checkpointIndex: 0,
    position: 1,
    finished: false,
    updated: "2027-01-02 00:00:00.000Z",
    vehicleId: "truck",
    ...overrides,
  } as RaceState;
}

describe("sampleFromState", () => {
  it("carries the shared finishTimeMs of a finished racer", () => {
    const sample = sampleFromState(
      state({ finished: true, lap: 3, finishTimeMs: 122903, position: 1 }),
    );
    expect(sample.finished).toBe(true);
    expect(sample.finishTimeMs).toBe(122903);
  });

  it("ignores finishTimeMs while the racer is still racing", () => {
    expect(sampleFromState(state({ finished: false, finishTimeMs: 0 })).finishTimeMs).toBeNull();
    expect(sampleFromState(state({ finished: false })).finishTimeMs).toBeNull();
  });
});

describe("createRemoteTruck", () => {
  it("does not lose the terminal fields behind older racing samples", () => {
    const remote = createRemoteTruck();
    remote.push(sampleFromState(state({ x: 0, finished: false })));
    remote.push(sampleFromState(state({ x: 0.1, finished: false })));
    remote.push(
      sampleFromState(state({ x: 1, finished: true, finishTimeMs: 214006, position: 2 })),
    );

    const view = remote.sample();
    expect(view?.x).toBeLessThan(1);
    expect(view?.finished).toBe(true);
    expect(view?.finishTimeMs).toBe(214006);
  });

  it("keeps the latest finishTimeMs when interpolating a finished racer", () => {
    const remote = createRemoteTruck();
    remote.push(sampleFromState(state({ x: 0, finished: false })));
    remote.push(sampleFromState(state({ x: 1, finished: true, finishTimeMs: 90000, position: 1 })));
    const view = remote.sample();
    expect(view?.finished).toBe(true);
    expect(view?.finishTimeMs).toBe(90000);
  });
});
