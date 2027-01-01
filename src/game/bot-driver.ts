import { progressLap, type LapState } from "./lap-tracker";
import { type TrackData, type Vec2 } from "./track";
import type { VehicleStats } from "./vehicles";
import { stepTruck, TRUCK_MAX_SPEED, type TruckInput, type TruckState } from "./truck-physics";

/** Fraction of TRUCK_MAX_SPEED at which a bot cruises on straights. */
const CRUISE_MIN = 0.84;
const CRUISE_MAX = 0.96;
/** Slow-down factor when approaching a sharp turn. */
const TURN_SLOWDOWN = 0.42;
/** Lateral lane offset per bot slot (staggered racing line, world units).
 *  4 lanes spaced 2.9 units so trucks in adjacent lanes never overlap
 *  (constant side-rubbing used to shove bots off the asphalt); slots beyond
 *  4 reuse a lane and just follow each other. */
const LANE_OFFSETS = [-4.4, -1.5, 1.5, 4.4];
/** Steering gain for the proportional controller. */
const STEER_GAIN = 2.4;
/** Distance along the route ahead of the bot used as steering target. */
const LOOKAHEAD = 10;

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

export interface BotDriver extends LapState {
  state: TruckState;
  /** Target cruise speed in world units/s. */
  cruiseSpeed: number;
  /** Lateral lane offset relative to the racing line. */
  laneOffset: number;
  /** Index of the next route waypoint the bot is advancing towards. */
  routeIndex: number;
  lapStartMs: number;
  bestLapMs: number | null;
  totalTimeMs: number;
  /**
   * Elapsed ms at which a finished bot parks (pulls off and stops). Cars must
   * never keep lapping beyond LAPS_TO_FINISH.
   */
  stopAtMs: number;
  /** Vehicle modifiers for this bot (Phase 12); defaults to the base truck. */
  vehicle: VehicleStats;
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
  /** Vehicle modifiers for this bot (Phase 12); defaults to the base truck. */
  vehicle?: VehicleStats;
}): BotDriver {
  const rnd = mulberry32(args.seed + args.slot * 7919);
  const cruise = TRUCK_MAX_SPEED * (CRUISE_MIN + rnd() * (CRUISE_MAX - CRUISE_MIN));
  const laneOffset = LANE_OFFSETS[args.slot % LANE_OFFSETS.length] ?? 0;
  return {
    state: { x: args.spawn.x, z: args.spawn.z, heading: args.spawn.heading, speed: 0 },
    cruiseSpeed: cruise,
    laneOffset,
    routeIndex: 0,
    lap: 1,
    checkpointIndex: 0,
    finished: false,
    lapStartMs: 0,
    bestLapMs: null,
    totalTimeMs: 0,
    stopAtMs: 0,
    vehicle: args.vehicle ?? { maxSpeed: 1, accel: 1, turn: 1 },
  };
}

/** Unit direction of a route segment a->b (fallback +x when degenerate). */
function segmentDir(a: Vec2, b: Vec2): Vec2 {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dz);
  return len > 1e-6 ? { x: dx / len, z: dz / len } : { x: 1, z: 0 };
}

/** Applies the bot lane offset perpendicular to the local route direction. */
function offsetPoint(p: Vec2, dir: Vec2, laneOffset: number): Vec2 {
  // Left normal of (dx, dz) in x/z driving frame: (dz, -dx) gives left side.
  return { x: p.x + dir.z * laneOffset, z: p.z - dir.x * laneOffset };
}

/**
 * Steering target on the track's racing line: advances `LOOKAHEAD` units
 * along `track.route` from the bot's projection, shifted to the bot's lane.
 *
 * @example
 * const aim = botWaypoint(bot, track);
 */
export function botWaypoint(bot: BotDriver, track: TrackData): Vec2 {
  const route = track.route;
  const n = route.length;
  if (n === 0) return { x: bot.state.x, z: bot.state.z };

  // Find the closest point on the polyline (starting search near routeIndex so
  // we never snap backwards to another part of the loop).
  let bestSeg = bot.routeIndex % n;
  let bestT = 0;
  let bestDistSq = Infinity;
  const startSeg = (bot.routeIndex - 2 + 2 * n) % n;
  for (let k = 0; k < 5; k++) {
    const i = (startSeg + k) % n;
    const a = route[i]!;
    const b = route[(i + 1) % n]!;
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const lenSq = abx * abx + abz * abz || 1;
    const t = Math.max(
      0,
      Math.min(1, ((bot.state.x - a.x) * abx + (bot.state.z - a.z) * abz) / lenSq),
    );
    const px = a.x + abx * t;
    const pz = a.z + abz * t;
    const dSq = (bot.state.x - px) ** 2 + (bot.state.z - pz) ** 2;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestSeg = i;
      bestT = t;
    }
  }

  // Walk forward LOOKAHEAD units along the polyline from that projection.
  let seg = bestSeg;
  let t = bestT;
  let remaining = LOOKAHEAD;
  for (let guard = 0; guard < n + 2 && remaining > 0; guard++) {
    const a = route[seg % n]!;
    const b = route[(seg + 1) % n]!;
    const segLen = Math.hypot(b.x - a.x, b.z - a.z);
    const leftInSeg = (1 - t) * segLen;
    if (leftInSeg >= remaining && segLen > 0) {
      t += remaining / segLen;
      remaining = 0;
    } else {
      remaining -= leftInSeg;
      seg = (seg + 1) % n;
      t = 0;
    }
  }
  const a = route[seg % n]!;
  const b = route[(seg + 1) % n]!;
  const base = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
  const dir = segmentDir(route[(seg + n - 1) % n]!, route[seg % n]!);
  // Use current segment direction when moving (smooth enough on straights/corners).
  const curDir = segmentDir(a, b);
  const blendDir: Vec2 = {
    x: dir.x * 0.35 + curDir.x * 0.65,
    z: dir.z * 0.35 + curDir.z * 0.65,
  };
  const norm = Math.hypot(blendDir.x, blendDir.z) || 1;
  return offsetPoint(base, { x: blendDir.x / norm, z: blendDir.z / norm }, bot.laneOffset);
}

/**
 * Advances routeIndex past waypoints the bot has already passed (projection
 * along segment or close proximity), pure and deterministic. When the bot
 * was pushed far off-course (spin in the infield), it re-anchors to the
 * globally nearest waypoint so the steering target points back to the road.
 */
function advanceRouteIndex(bot: BotDriver, track: TrackData): number {
  const route = track.route;
  const n = route.length;
  // Recovery: how far is the bot from its tracked waypoint?
  const tracked = route[bot.routeIndex % n]!;
  const trackedDist = Math.hypot(bot.state.x - tracked.x, bot.state.z - tracked.z);
  if (trackedDist > 20) {
    let nearest = 0;
    let nearestDist = Infinity;
    for (let i = 0; i < n; i++) {
      const d = Math.hypot(bot.state.x - route[i]!.x, bot.state.z - route[i]!.z);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = i;
      }
    }
    return nearest;
  }
  let idx = bot.routeIndex;
  for (let guard = 0; guard < n; guard++) {
    const prev = route[(idx - 1 + n) % n]!;
    const cur = route[idx % n]!;
    const segDir = segmentDir(prev, cur);
    const toBot = (bot.state.x - cur.x) * segDir.x + (bot.state.z - cur.z) * segDir.z;
    const dist = Math.hypot(bot.state.x - cur.x, bot.state.z - cur.z);
    if (toBot > 0 || dist < 4) idx = (idx + 1) % n;
    else break;
  }
  return idx;
}

/** Sharpness of the upcoming turn from current segment to next segment (0..PI). */
function turnSharpness(bot: BotDriver, track: TrackData): number {
  const route = track.route;
  const n = route.length;
  const cur = route[bot.routeIndex % n]!;
  const next = route[(bot.routeIndex + 1) % n]!;
  const after = route[(bot.routeIndex + 2) % n]!;
  const d1 = segmentDir(cur, next);
  const d2 = segmentDir(next, after);
  // Angle between segments: 0 straight, ~1.57 right-angle corner.
  const dot = Math.max(-1, Math.min(1, d1.x * d2.x + d1.z * d2.z));
  return Math.acos(dot);
}

/**
 * Computes the bot control input for this step (pure).
 *
 * @example
 * const input = botInput(bot, track);
 */
export function botInput(bot: BotDriver, track: TrackData): TruckInput {
  const waypoint = botWaypoint(bot, track);
  // Desired heading towards the waypoint (forward = -z at heading 0).
  const desired = Math.atan2(-(waypoint.x - bot.state.x), -(waypoint.z - bot.state.z));
  let error = desired - bot.state.heading;
  while (error > Math.PI) error -= Math.PI * 2;
  while (error < -Math.PI) error += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, error * STEER_GAIN));
  // Slow down for sharp turns so bots stay on the asphalt through corners.
  const sharp = turnSharpness(bot, track);
  const target = bot.cruiseSpeed * (1 - TURN_SLOWDOWN * Math.min(sharp / 1.6, 1));
  const throttle = bot.state.speed > target + 0.4 ? -0.35 : 1;
  return { steer, throttle };
}

/**
 * Advances a bot one step. Lap and finish rules are SHARED with the human
 * player via `progressLap`: 3 ordered checkpoints plus crossing the painted
 * finish strip forward. Deterministic for a given seed and inputs.
 *
 * @example
 * const { driver, lapCompleted, finished } = stepBot(bot, track, dt, ms);
 */
export function stepBot(
  bot: BotDriver,
  track: TrackData,
  dt: number,
  elapsedMs: number,
  airborne = false,
): { driver: BotDriver; lapCompleted: boolean; finished: boolean } {
  if (bot.finished) {
    if (elapsedMs >= bot.stopAtMs) {
      // Parked: frozen state. Finished cars never keep lapping beyond
      // LAPS_TO_FINISH (bug reported by Ariel: extra laps were visible).
      const parked: BotDriver = { ...bot, state: { ...bot.state, speed: 0 } };
      return { driver: parked, lapCompleted: false, finished: true };
    }
    // Coast away from the finish line towards the infield for a moment so the
    // gate stays clear, then park. No lap progress in either branch.
    const toCenter = Math.atan2(bot.state.x, bot.state.z);
    let err = toCenter - bot.state.heading;
    while (err > Math.PI) err -= Math.PI * 2;
    while (err < -Math.PI) err += Math.PI * 2;
    const steer = Math.max(-1, Math.min(1, err * 2));
    const state = stepTruck(bot.state, { steer, throttle: 0 }, track, dt, { airborne });
    const moved: BotDriver = { ...bot, state };
    moved.routeIndex = advanceRouteIndex(moved, track);
    return { driver: moved, lapCompleted: false, finished: true };
  }
  const input = botInput(bot, track);
  const state = stepTruck(bot.state, input, track, dt, { airborne, vehicle: bot.vehicle });

  const prevLap: LapState = {
    lap: bot.lap,
    checkpointIndex: bot.checkpointIndex,
    finished: bot.finished,
  };
  const lapRes = progressLap(
    prevLap,
    { x: bot.state.x, z: bot.state.z },
    { x: state.x, z: state.z },
    track,
  );

  let bestLapMs = bot.bestLapMs;
  let lapStartMs = bot.lapStartMs;
  if (lapRes.lapCompleted) {
    const lapMs = elapsedMs - bot.lapStartMs;
    if (bestLapMs === null || lapMs < bestLapMs) bestLapMs = lapMs;
    lapStartMs = elapsedMs;
  }

  const next: BotDriver = {
    ...bot,
    state,
    lap: lapRes.tracker.lap,
    checkpointIndex: lapRes.tracker.checkpointIndex,
    finished: lapRes.tracker.finished,
    lapStartMs,
    bestLapMs,
    totalTimeMs: elapsedMs,
    stopAtMs: lapRes.tracker.finished ? elapsedMs + 2000 : bot.stopAtMs,
  };
  next.routeIndex = advanceRouteIndex(next, track);

  return { driver: next, lapCompleted: lapRes.lapCompleted, finished: next.finished };
}
