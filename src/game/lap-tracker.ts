import { atCheckpoint, type TrackData, type Vec2 } from "./track";

/** Checkpoints count within this radius of the truck center. */
export const LAP_CHECKPOINT_RADIUS = 6;
/** Laps needed to finish the race. */
export const LAPS_TO_FINISH = 3;

export interface LapState {
  /** Current lap, 1-based. */
  lap: number;
  /** Next checkpoint index required (0..2). */
  checkpointIndex: number;
  /** True once lap > LAPS_TO_FINISH. */
  finished: boolean;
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

/**
 * Progresses the lap state if the point reaches the next checkpoint in
 * order. Out-of-order checkpoints are ignored (anti-cheat).
 *
 * @example
 * const { tracker, lapCompleted } = progressLap(state, point, track.checkpoints);
 */
export function progressLap(
  state: LapState,
  point: Vec2,
  checkpoints: Vec2[],
): { tracker: LapState; lapCompleted: boolean } {
  if (state.finished) return { tracker: state, lapCompleted: false };
  const next = checkpoints[state.checkpointIndex];
  if (!next || !checkpointReached(point, next)) {
    return { tracker: state, lapCompleted: false };
  }
  const nextIndex = state.checkpointIndex + 1;
  if (nextIndex < checkpoints.length) {
    return { tracker: { ...state, checkpointIndex: nextIndex }, lapCompleted: false };
  }
  const lap = state.lap + 1;
  const finished = lap > LAPS_TO_FINISH;
  return {
    tracker: { lap: Math.min(lap, LAPS_TO_FINISH), checkpointIndex: 0, finished },
    lapCompleted: true,
  };
}
