import { describe, expect, it } from "vitest";

import { generateRoomCode, normalizeRoomCode } from "./room-code";

describe("generateRoomCode", () => {
  it("returns a 6-character code", () => {
    expect(generateRoomCode()).toHaveLength(6);
  });

  it("only uses unambiguous characters", () => {
    const ambiguous = /[01OIL]/;
    for (let i = 0; i < 50; i++) {
      const code = generateRoomCode();
      expect(code).not.toMatch(ambiguous);
      expect(code).toMatch(/^[23456789A-HJ-NP-Z]+$/);
    }
  });
});

describe("normalizeRoomCode", () => {
  it("trims, uppercases and strips non-alphabet characters", () => {
    expect(normalizeRoomCode("  k7t2xw ")).toBe("K7T2XW");
    expect(normalizeRoomCode("ab-cd-ef")).toBe("ABCDEF");
  });

  it("caps at 6 characters", () => {
    expect(normalizeRoomCode("ABCDEFGH")).toBe("ABCDEF");
  });
});
