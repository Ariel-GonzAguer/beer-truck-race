import { describe, expect, it } from "vitest";

import { isNewerVersion } from "./version";

describe("isNewerVersion", () => {
  it("detects a strictly newer candidate", () => {
    expect(isNewerVersion("1.0.1", "1.0.0")).toBe(true);
    expect(isNewerVersion("1.1.0", "1.0.9")).toBe(true);
    expect(isNewerVersion("2.0.0", "1.99.99")).toBe(true);
  });

  it("rejects equal or older versions", () => {
    expect(isNewerVersion("1.0.0", "1.0.0")).toBe(false);
    expect(isNewerVersion("1.0.0", "1.0.1")).toBe(false);
    expect(isNewerVersion("0.9.9", "1.0.0")).toBe(false);
  });

  it("compares numerically, not lexicographically", () => {
    expect(isNewerVersion("1.0.10", "1.0.2")).toBe(true);
    expect(isNewerVersion("1.0.2", "1.0.10")).toBe(false);
  });

  it("treats missing segments as zero", () => {
    expect(isNewerVersion("1.0", "1.0.0")).toBe(false);
    expect(isNewerVersion("1.0.0", "1.0")).toBe(false);
    expect(isNewerVersion("1.1", "1.0.9")).toBe(true);
  });

  it("never breaks on malformed remote values", () => {
    expect(isNewerVersion("", "1.0.0")).toBe(false);
    expect(isNewerVersion("abc", "1.0.0")).toBe(false);
    expect(isNewerVersion("1.x.3", "1.0.0")).toBe(true); // x counts as 0, 1.0.3 > 1.0.0
  });
});
