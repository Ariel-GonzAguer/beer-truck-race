import { atCheckpoint, ROAD_W, START_LINE_OFFSET, type TrackData, type Vec2 } from "./track";

/** Checkpoints count within this radius of the truck center. */
export const LAP_CHECKPOINT_RADIUS = 6;
/** Laps needed to finish the race. */
export const LAPS_TO_FINISH = 3;
/** Asphalt half width around the spawn straight; posts stand outside it. */
const GATE_HALF_Z = ROAD_W / 2;

export interface LapState {
  /** Current lap, 1-based. */
  lap: number;
  /**
   * Next checkpoint index required (0..2); === checkpoints.length while the
   * truck is still missing the start/finish gate crossing.
   */
  checkpointIndex: number;
  /** True once lap > LAPS_TO_FINISH. */
  finished: boolean;
}

export interface FinishGate {
  x: number;
  zMin: number;
  zMax: number;
}

/**
 * The finish gate: crossing the start/finish strip forward (+x) on the spawn
 * straight completes a lap, matching the checkered strip on the road.
 *
 * @example
 * finishGate(BREWERY_YARD); // { x: 6, zMin: -51, zMax: -39 }
 */
export function finishGate(track: TrackData): FinishGate {
  return {
    x: track.spawn.x + START_LINE_OFFSET,
    zMin: track.spawn.z - GATE_HALF_Z,
    zMax: track.spawn.z + GATE_HALF_Z,
  };
}

/**
 * Creates the initial lap state for a track.
 *
 * @example
 * const t = createLapTracker(track); // { lap: 1, checkpointIndex: 0, finished: false }
 */
export function createLapTracker(_track: TrackData): LapState {
  return { lap: 1, checkpointIndex: 0, finished: false };
}

/**
 * Checks a point against the next required checkpoint.
 *
 * @example
 * checkpointReached({ x: 45, z: 0 }, track.checkpoints[0]); // true
 */
export function checkpointReached(point: Vec2, next: Vec2): boolean {
  return atCheckpoint(point, next, LAP_CHECKPOINT_RADIUS);
}

/** True when the segment prev->point crosses the gate line moving forward (+x). */
export function crossedGate(prev: Vec2, point: Vec2, gate: FinishGate): boolean {
  if (point.x < gate.x || prev.x >= gate.x) return false;
  const dx = point.x - prev.x;
  if (Math.abs(dx) < 1e-6) return false;
  const t = (gate.x - prev.x) / dx;
  const z = prev.z + (point.z - prev.z) * t;
  return z >= gate.zMin && z <= gate.zMax;
}

/**
 * Progresses the lap state. Checkpoints must be reached in order; the lap
 * completes when the start/finish gate is crossed forward afterwards (visual
 * and logic stay in sync at the arch). Out-of-order checkpoints are ignored
 * (anti-cheat).
 *
 * @example
 * const { tracker, lapCompleted } = progressLap(state, prev, point, track);
 */
export function progressLap(
  state: LapState,
  prev: Vec2,
  point: Vec2,
  track: TrackData,
): { tracker: LapState; lapCompleted: boolean } {
  if (state.finished) return { tracker: state, lapCompleted: false };
  if (state.checkpointIndex >= track.checkpoints.length) {
    if (!crossedGate(prev, point, finishGate(track))) {
      return { tracker: state, lapCompleted: false };
    }
    const lap = state.lap + 1;
    const finished = lap > LAPS_TO_FINISH;
    return {
      tracker: {
        lap: Math.min(lap, LAPS_TO_FINISH),
        checkpointIndex: finished ? track.checkpoints.length : 0,
        finished,
      },
      lapCompleted: true,
    };
  }
  const next = track.checkpoints[state.checkpointIndex];
  if (next && checkpointReached(point, next)) {
    return {
      tracker: { ...state, checkpointIndex: state.checkpointIndex + 1 },
      lapCompleted: false,
    };
  }
  return { tracker: state, lapCompleted: false };
}
