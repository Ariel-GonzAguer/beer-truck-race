import type { TrackData, Vec2 } from "./track";
import { stepTruck, TRUCK_MAX_SPEED, type TruckInput, type TruckState } from "./truck-physics";

/** Fraction of TRUCK_MAX_SPEED at which a bot cruises on straights. */
const CRUISE_MIN = 0.8;
const CRUISE_MAX = 0.95;
/** Slow-down factor when approaching a sharp turn. */
const TURN_SLOWDOWN = 0.55;
/** Lateral offset per bot slot (staggered racing line, in world units). */
const LANE_OFFSETS = [-1.5, 1.5, -3, 3, -4.5, 4.5];
/** Steering gain for the proportional controller. */
const STEER_GAIN = 2.2;
/** Distance at which the next checkpoint is considered reached (aim radius). */
const WAYPOINT_RADIUS = 5;

/**
 * Deterministic PRNG (mulberry32): identical seed => identical sequence.
 *
 * @example
 * const rnd = mulberry32(42);
 * rnd(); // 0.586...
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface BotDriver {
  state: TruckState;
  /** Target cruise speed in world units/s. */
  cruiseSpeed: number;
  /** Lateral lane offset. */
  laneOffset: number;
  lap: number;
  checkpointIndex: number;
  finished: boolean;
  lapStartMs: number;
  bestLapMs: number | null;
  totalTimeMs: number;
}

/**
 * Creates a bot driver from the shared race seed and grid slot.
 *
 * @example
 * const bot = createBot({ seed: 123, slot: 0, spawn: track.botSpawns[0] });
 */
export function createBot(args: {
  seed: number;
  slot: number;
  spawn: Vec2 & { heading: number };
}): BotDriver {
  const rnd = mulberry32(args.seed + args.slot * 7919);
  const cruise = TRUCK_MAX_SPEED * (CRUISE_MIN + rnd() * (CRUISE_MAX - CRUISE_MIN));
  const laneOffset = LANE_OFFSETS[args.slot % LANE_OFFSETS.length] ?? 0;
  return {
    state: { x: args.spawn.x, z: args.spawn.z, heading: args.spawn.heading, speed: 0 },
    cruiseSpeed: cruise,
    laneOffset,
    lap: 1,
    checkpointIndex: 0,
    finished: false,
    lapStartMs: 0,
    bestLapMs: null,
    totalTimeMs: 0,
  };
}

/** The waypoint the bot should aim at: next checkpoint offset to its lane. */
export function botWaypoint(bot: BotDriver, track: TrackData): Vec2 {
  const cp = track.checkpoints[bot.checkpointIndex] ?? track.checkpoints[0];
  if (!cp) return { x: bot.state.x, z: bot.state.z };
  // Perpendicular offset to the left of the driving direction.
  const dx = cp.x - bot.state.x;
  const dz = cp.z - bot.state.z;
  const dist = Math.max(Math.sqrt(dx * dx + dz * dz), 1e-6);
  // Left of direction (dx,dz) is (dz,-dx) normalized... for x/z plane with y up,
  // left of heading towards +x is -z; compute perpendicular:
  const px = dz / dist;
  const pz = -dx / dist;
  const aim = Math.min(WAYPOINT_RADIUS, dist * 0.5);
  return {
    x: cp.x + px * bot.laneOffset * (aim / WAYPOINT_RADIUS),
    z: cp.z + pz * bot.laneOffset * (aim / WAYPOINT_RADIUS),
  };
}

/** Sharpness of the upcoming turn: angle between current and next segment. */
function turnSharpness(bot: BotDriver, track: TrackData): number {
  const cp = track.checkpoints[bot.checkpointIndex] ?? track.checkpoints[0];
  if (!cp) return 0;
  const nextCp = track.checkpoints[(bot.checkpointIndex + 1) % track.checkpoints.length] ?? cp;
  const a1 = Math.atan2(cp.x - bot.state.x, cp.z - bot.state.z);
  const a2 = Math.atan2(nextCp.x - cp.x, nextCp.z - cp.z);
  let diff = Math.abs(a2 - a1);
  if (diff > Math.PI) diff = Math.PI * 2 - diff;
  return diff; // 0 straight, PI sharp turn
}

/**
 * Computes the bot control input for this step (pure).
 *
 * @example
 * const input = botInput(bot, track);
 */
export function botInput(bot: BotDriver, track: TrackData): TruckInput {
  const waypoint = botWaypoint(bot, track);
  // Desired heading towards the waypoint.
  const desired = Math.atan2(-(waypoint.x - bot.state.x), -(waypoint.z - bot.state.z));
  let error = desired - bot.state.heading;
  // Normalize to [-PI, PI].
  while (error > Math.PI) error -= Math.PI * 2;
  while (error < -Math.PI) error += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, error * STEER_GAIN));
  // Slow down for sharp turns.
  const sharp = turnSharpness(bot, track);
  const target = bot.cruiseSpeed * (1 - TURN_SLOWDOWN * Math.min(sharp / Math.PI, 1));
  const throttle = bot.state.speed > target ? -0.4 : 1;
  return { steer, throttle };
}

/**
 * Advances a bot one step and returns its progress events.
 *
 * @example
 * const { driver, lapCompleted, finished } = stepBot(bot, track, dt);
 */
export function stepBot(
  bot: BotDriver,
  track: TrackData,
  dt: number,
  elapsedMs: number,
): { driver: BotDriver; lapCompleted: boolean; finished: boolean } {
  if (bot.finished) {
    return { driver: bot, lapCompleted: false, finished: true };
  }
  const input = botInput(bot, track);
  const state = stepTruck(bot.state, input, track, dt);
  // Checkpoint in order (same rules as players).
  const next = track.checkpoints[bot.checkpointIndex] ?? track.checkpoints[0];
  if (!next) return { driver: bot, lapCompleted: false, finished: false };
  const dx = next.x - state.x;
  const dz = next.z - state.z;
  const lapCompleted = dx * dx + dz * dz <= 36; // radius 6
  let lap = bot.lap;
  let checkpointIndex = bot.checkpointIndex;
  let finished = false;
  let bestLapMs = bot.bestLapMs;
  if (lapCompleted) {
    checkpointIndex = (checkpointIndex + 1) % track.checkpoints.length;
    if (checkpointIndex === 0) {
      const lapMs = elapsedMs - bot.lapStartMs;
      if (bestLapMs === null || lapMs < bestLapMs) bestLapMs = lapMs;
      lap += 1;
      if (lap > 3) {
        finished = true;
        lap = 3;
      }
    }
  }
  return {
    driver: {
      ...bot,
      state,
      lap,
      checkpointIndex,
      finished,
      bestLapMs,
      totalTimeMs: elapsedMs,
    },
    lapCompleted,
    finished,
  };
}
