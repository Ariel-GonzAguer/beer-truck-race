import { describe, expect, it } from "vitest";

import { DEFAULT_TRACK, TRACK_IDS } from "../game/track";
import { raceSchema, roomSchema, trackIdSchema } from "./pb";

const roomBase = {
  id: "room1",
  owner: "u1",
  name: "Friday race",
  status: "open" as const,
  maxPlayers: 8,
  botsFill: true,
  code: "ABC123",
  created: "2027-01-01 10:00:00.000Z",
  updated: "2027-01-01 10:00:00.000Z",
};

const raceBase = {
  id: "race1",
  room: "room1",
  status: "running" as const,
  created: "2027-01-01 10:00:00.000Z",
  updated: "2027-01-01 10:00:00.000Z",
};

describe("trackIdSchema", () => {
  it("accepts every known track id", () => {
    for (const id of TRACK_IDS) {
      expect(trackIdSchema.parse(id)).toBe(id);
    }
  });

  it("falls back to the default track on unknown or missing values", () => {
    expect(trackIdSchema.parse("nope")).toBe(DEFAULT_TRACK);
    expect(trackIdSchema.parse(undefined)).toBe(DEFAULT_TRACK);
    expect(trackIdSchema.parse("")).toBe(DEFAULT_TRACK);
  });
});

describe("roomSchema.trackId", () => {
  it("parses a room with a chosen track", () => {
    const parsed = roomSchema.safeParse({ ...roomBase, trackId: "neon-docks" });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.trackId).toBe("neon-docks");
  });

  it("parses a legacy room without trackId using the default", () => {
    const parsed = roomSchema.safeParse(roomBase);
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.trackId).toBe(DEFAULT_TRACK);
  });

  it("parses a room with an unknown trackId using the default", () => {
    const parsed = roomSchema.safeParse({ ...roomBase, trackId: "deleted-track" });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.trackId).toBe(DEFAULT_TRACK);
  });
});

describe("raceSchema.trackId", () => {
  it("parses a race with a known track", () => {
    const parsed = raceSchema.safeParse({ ...raceBase, trackId: "hops-hills" });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.trackId).toBe("hops-hills");
  });

  it("does not fail on unknown or missing trackId", () => {
    const unknown = raceSchema.safeParse({ ...raceBase, trackId: "nope" });
    const missing = raceSchema.safeParse(raceBase);
    expect(unknown.success).toBe(true);
    expect(missing.success).toBe(true);
    if (unknown.success) expect(unknown.data.trackId).toBe(DEFAULT_TRACK);
    if (missing.success) expect(missing.data.trackId).toBe(DEFAULT_TRACK);
  });
});
