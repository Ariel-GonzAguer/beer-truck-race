import { describe, expect, it } from "vitest";

import { useGameStore } from "./use-game-store";

describe("useGameStore", () => {
  it("starts with zero speed and zero hops", () => {
    useGameStore.getState().reset();
    const state = useGameStore.getState();
    expect(state.speed).toBe(0);
    expect(state.hops).toBe(0);
  });

  it("setSpeed updates speed only", () => {
    useGameStore.getState().reset();
    useGameStore.getState().setSpeed(120);
    expect(useGameStore.getState().speed).toBe(120);
    expect(useGameStore.getState().hops).toBe(0);
  });

  it("collectHop increments hops by one", () => {
    useGameStore.getState().reset();
    useGameStore.getState().collectHop();
    expect(useGameStore.getState().hops).toBe(1);
  });
});
