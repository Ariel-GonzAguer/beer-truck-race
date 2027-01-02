import { describe, expect, it } from "vitest";

import { computeClockOffset, serverNow } from "./server-clock";

describe("computeClockOffset", () => {
  it("measures the server clock at the request midpoint", () => {
    // Local request 1000 -> 1100 ms (midpoint 1050); server answered 5000.
    expect(computeClockOffset(5000, 1000, 1100)).toBe(3950);
    // Longer round trip 1000 -> 1400 ms (midpoint 1200); server answered 5000.
    expect(computeClockOffset(5000, 1000, 1400)).toBe(3800);
  });
});

describe("serverNow", () => {
  it("returns a finite epoch timestamp even before syncing", () => {
    expect(Number.isFinite(serverNow())).toBe(true);
    expect(serverNow()).toBeGreaterThan(0);
  });
});
