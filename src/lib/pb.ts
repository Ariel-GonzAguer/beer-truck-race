import PocketBase from "pocketbase";
import { z } from "zod";

import { DEFAULT_TRACK, TRACK_IDS } from "../game/track";
import { DEFAULT_VEHICLE, VEHICLE_IDS } from "../game/vehicles";

/**
 * Central PocketBase client for beer-truck-race.
 * The base URL comes from the environment (Vite-style env vars in Waku).
 *
 * @example
 * import { pb } from './lib/pb';
 * const health = await pb.health.check();
 */
export const pb = new PocketBase(
  import.meta.env.VITE_POCKETBASE_URL ?? "https://pb-beer-race.gatorojolab.com",
);
// Race states publish at ~12 Hz with the same endpoint; the SDK's
// auto-cancellation would kill every repeat request.
pb.autoCancellation(false);

/** Public shape of a game user (subset of the auth record). */
export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string(),
  /** Chosen ride (Phase 12); optional text with a safe fallback. */
  vehicleId: z.enum(VEHICLE_IDS).catch(DEFAULT_VEHICLE),
  created: z.string(),
  updated: z.string(),
});
export type GameUser = z.infer<typeof userSchema>;

/**
 * Track id accepted from API/realtime records: known ids pass through,
 * unknown or missing values fall back to the default track instead of
 * failing the whole record parse.
 *
 * @example
 * trackIdSchema.parse("neon-docks"); // "neon-docks"
 * trackIdSchema.parse("nope"); // "grand-circuit"
 */
export const trackIdSchema = z.enum(TRACK_IDS).catch(DEFAULT_TRACK);

/** A racing room created by a host. */
export const roomSchema = z.object({
  id: z.string(),
  owner: z.string(),
  name: z.string(),
  status: z.enum(["open", "started", "closed"]),
  maxPlayers: z.number().int().min(2).max(8),
  botsFill: z.boolean(),
  code: z.string().length(6).optional(),
  trackId: trackIdSchema,
  created: z.string(),
  updated: z.string(),
});
export type Room = z.infer<typeof roomSchema>;

/** A player's seat in a room. */
export const roomPlayerSchema = z.object({
  id: z.string(),
  room: z.string(),
  user: z.string(),
  ready: z.boolean(),
  created: z.string(),
  updated: z.string(),
});
export type RoomPlayer = z.infer<typeof roomPlayerSchema>;

/** A race instance spawned from a room. */
export const raceSchema = z.object({
  id: z.string(),
  room: z.string(),
  trackId: trackIdSchema,
  status: z.enum(["pending", "running", "finished"]),
  botSeed: z.number().int().min(0).optional(),
  botCount: z.number().int().min(0).max(7).optional(),
  /** Shared race start instant (epoch ms) written by the host on creation. */
  startAt: z.number().min(0).optional(),
  created: z.string(),
  updated: z.string(),
});
export type Race = z.infer<typeof raceSchema>;

/** Live truck state published by each human racer (~12 Hz). */
export const raceStateSchema = z.object({
  id: z.string(),
  race: z.string(),
  user: z.string(),
  x: z.number(),
  z: z.number(),
  heading: z.number(),
  speed: z.number(),
  lap: z.number().int().min(1).max(3),
  checkpointIndex: z.number().int().min(0).max(7),
  position: z.number().int().min(1).max(8),
  finished: z.boolean(),
  /**
   * Shared race clock (ms since the common start instant) at which the racer
   * crossed the finish line. Only meaningful when `finished` is true; other
   * clients use it instead of their own clock to rank finished racers.
   */
  finishTimeMs: z.number().min(0).optional(),
  /** Rider's vehicle (Phase 12); optional text with a safe fallback. */
  vehicleId: z.enum(VEHICLE_IDS).catch(DEFAULT_VEHICLE),
  updated: z.string(),
});
export type RaceState = z.infer<typeof raceStateSchema>;

/** Per-player result of a race. */
export const raceResultSchema = z.object({
  id: z.string(),
  race: z.string(),
  user: z.string(),
  position: z.number().int().min(1).max(8),
  timeMs: z.number().int().min(0),
  created: z.string(),
  updated: z.string(),
});
export type RaceResult = z.infer<typeof raceResultSchema>;

/** Aggregated stats for a player profile. */
export const playerStatsSchema = z.object({
  id: z.string(),
  user: z.string(),
  races: z.number().int().min(0),
  wins: z.number().int().min(0),
  podiums: z.number().int().min(0),
  bestTimeMs: z.number().int().min(0),
  created: z.string(),
  updated: z.string(),
});
export type PlayerStats = z.infer<typeof playerStatsSchema>;

/** Payload of a realtime record event, validated before touching stores. */
export const recordEventSchema = z.object({
  action: z.enum(["create", "update", "delete"]),
  record: z.record(z.string(), z.unknown()),
});
export type RecordEvent = z.infer<typeof recordEventSchema>;
