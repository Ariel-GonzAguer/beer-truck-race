import type { RaceState } from "../lib/pb";
import { DEFAULT_VEHICLE, type VehicleId } from "./vehicles";

/** Interpolation buffer delay (remote states are rendered this far in the past). */
export const INTERP_DELAY_MS = 100;
/** Deviation beyond which we snap instead of interpolating (world units). */
export const SNAP_THRESHOLD = 3;
/** Time after which a remote truck is considered disconnected (ms). */
export const DISCONNECT_MS = 5000;

export interface RemoteSample {
  x: number;
  z: number;
  heading: number;
  speed: number;
  lap: number;
  checkpointIndex: number;
  position: number;
  finished: boolean;
  /** Shared race clock at finish (ms); null while racing or when missing. */
  finishTimeMs: number | null;
  /** Vehicle id of the remote rider (Phase 12); defaults to the base truck. */
  vehicleId: VehicleId;
  /** Local receive time (performance.now-style ms). */
  t: number;
}

export interface RemoteView {
  x: number;
  z: number;
  heading: number;
  speed: number;
  lap: number;
  checkpointIndex: number;
  position: number;
  finished: boolean;
  /** Shared race clock at finish (ms); null while racing or when missing. */
  finishTimeMs: number | null;
  vehicleId: VehicleId;
  disconnected: boolean;
}

/**
 * Ring buffer of remote samples for one truck with interpolation.
 *
 * @example
 * const rt = createRemoteTruck();
 * rt.push({ x: 1, z: 2, ..., t: performance.now() });
 * rt.sample(performance.now()); // interpolated view
 */
export function createRemoteTruck() {
  const samples: RemoteSample[] = [];
  let lastSeen = 0;
  let last: RemoteView | null = null;

  const push = (s: Omit<RemoteSample, "t">) => {
    const now = Date.now();
    samples.push({ ...s, t: now });
    lastSeen = now;
    if (samples.length > 20) samples.shift();
  };

  const sample = (now = Date.now()): RemoteView | null => {
    if (samples.length === 0) return last ?? null;
    const target = now - INTERP_DELAY_MS;
    // Find the two samples surrounding the target time.
    let i = samples.length - 1;
    while (i > 0 && samples[i]!.t > target) i--;
    const a = samples[i]!;
    const b = samples[Math.min(i + 1, samples.length - 1)]!;
    let view: RemoteView;
    if (a === b) {
      view = { ...a, disconnected: now - lastSeen > DISCONNECT_MS };
    } else {
      const span = b.t - a.t;
      const f = span > 0 ? Math.min(Math.max((target - a.t) / span, 0), 1) : 1;
      // Angular interpolation via shortest arc.
      let dh = b.heading - a.heading;
      while (dh > Math.PI) dh -= Math.PI * 2;
      while (dh < -Math.PI) dh += Math.PI * 2;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const drift = Math.sqrt(dx * dx + dz * dz);
      if (drift > SNAP_THRESHOLD * 2) {
        // Network hiccup: snap to the latest sample.
        view = { ...b, disconnected: now - lastSeen > DISCONNECT_MS };
      } else {
        view = {
          x: a.x + dx * f,
          z: a.z + dz * f,
          heading: a.heading + dh * f,
          speed: a.speed + (b.speed - a.speed) * f,
          lap: b.lap,
          checkpointIndex: b.checkpointIndex,
          position: b.position,
          finished: b.finished,
          finishTimeMs: b.finishTimeMs,
          vehicleId: b.vehicleId,
          disconnected: now - lastSeen > DISCONNECT_MS,
        };
      }
    }
    last = view;
    // Position is intentionally interpolated in the past, but terminal race
    // metadata must not be delayed: a finisher stops publishing, so an older
    // racing sample could otherwise leave the final podium stuck on "Racing".
    const latest = samples[samples.length - 1]!;
    view.finished = latest.finished;
    view.finishTimeMs = latest.finishTimeMs;
    return view;
  };

  return { push, sample };
}

/** Builds the sample payload from a RaceState record. */
export function sampleFromState(state: RaceState): Omit<RemoteSample, "t"> {
  return {
    x: state.x,
    z: state.z,
    heading: state.heading,
    speed: state.speed,
    lap: state.lap,
    checkpointIndex: state.checkpointIndex,
    position: state.position,
    finished: state.finished,
    finishTimeMs:
      state.finished && typeof state.finishTimeMs === "number" && state.finishTimeMs > 0
        ? state.finishTimeMs
        : null,
    vehicleId: state.vehicleId ?? DEFAULT_VEHICLE,
  };
}
