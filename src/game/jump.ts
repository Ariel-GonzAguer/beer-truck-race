import type { Ramp } from "./track";

/** Active airborne state of a truck. */
export interface AirState {
  startedAt: number;
  durationMs: number;
  height: number;
}

/** Per-truck jump state (on a ramp surface or flying after leaving its lip). */
export interface JumpTrack {
  air: AirState | null;
  /** The ramp currently being climbed, or null when off any ramp. */
  ramp: Ramp | null;
}

/**
 * Creates the initial jump state for a truck.
 *
 * @example
 * const jt = createJumpTrack(); // { air: null, ramp: null }
 */
export function createJumpTrack(): JumpTrack {
  return { air: null, ramp: null };
}

/**
 * Returns the ramp under the point, or null. The detection box is oriented
 * along the ramp's driving direction: `halfLen` spans the approach and
 * `halfWid` the road width, for both horizontal ("e"/"w") and vertical
 * ("s"/"n") ramps.
 *
 * @example
 * insideRamp(ramps, 42, -45); // the south straight ramp
 * insideRamp(ramps, 70, 26); // the east straight ramp, dir "s"
 */
export function insideRamp(ramps: Ramp[], x: number, z: number): Ramp | null {
  for (const ramp of ramps) {
    const alongZ = ramp.dir === "s" || ramp.dir === "n";
    const along = alongZ ? Math.abs(z - ramp.z) : Math.abs(x - ramp.x);
    const across = alongZ ? Math.abs(x - ramp.x) : Math.abs(z - ramp.z);
    if (along <= ramp.halfLen && across <= ramp.halfWid) {
      return ramp;
    }
  }
  return null;
}

/** Signed longitudinal coordinate along the ramp's driving direction. */
function alongRamp(ramp: Ramp, x: number, z: number): number {
  switch (ramp.dir) {
    case "e":
      return x - ramp.x;
    case "w":
      return ramp.x - x;
    case "s":
      return z - ramp.z;
    case "n":
      return ramp.z - z;
  }
}

/**
 * Surface height of a ramp at world (x, z): 0 at the entry lip and
 * `ramp.height` at the exit lip. Matches the tilted slab drawn in 3D.
 *
 * @example
 * rampSurfaceHeight(ramp, ramp.x - ramp.halfLen, ramp.z); // ~0 for dir "e"
 */
export function rampSurfaceHeight(ramp: Ramp, x: number, z: number): number {
  const u = alongRamp(ramp, x, z);
  const t = Math.max(0, Math.min(1, (u + ramp.halfLen) / (2 * ramp.halfLen)));
  return ramp.height * t;
}

/**
 * Launches a jump off a ramp crest: parabolic free-fall from `height` with
 * air time scaling with forward speed (faster trucks fly farther).
 *
 * @example
 * launchJump(ramp, 18, 5000); // duration ~1000 ms, height = ramp.height
 */
export function launchJump(ramp: Ramp, speed: number, now: number): AirState {
  const s = Math.abs(speed);
  return {
    startedAt: now,
    durationMs: Math.min(Math.max(s * 58, 700), 1200),
    height: ramp.height,
  };
}

/**
 * Height (above ground y=0) of an airborne truck at `now`, or null once landed.
 *
 * @example
 * airHeightAt(5050, { startedAt: 5000, durationMs: 1000, height: 2.4 });
 */
export function airHeightAt(now: number, air: AirState): number | null {
  const t = (now - air.startedAt) / air.durationMs;
  if (t < 0 || t > 1) return null;
  // Free fall from the crest: starts flat (vy=0 at launch), accelerates down.
  return air.height * (1 - t * t);
}

/**
 * Advances one truck's jump state: climbs the ramp surface while inside it,
 * launches into free-fall when leaving through the exit lip (moving along the
 * ramp direction), and lands back on the ground when the flight ends.
 *
 * @example
 * const { track: next, y } = stepJumpTrack(jt, ramps, x, z, speed, now);
 */
export function stepJumpTrack(
  jt: JumpTrack,
  ramps: Ramp[],
  x: number,
  z: number,
  speed: number,
  now: number,
): { track: JumpTrack; y: number } {
  // Already airborne: fly until landing (landing mid-ramp snaps to its surface next frame).
  if (jt.air) {
    const y = airHeightAt(now, jt.air);
    if (y !== null) return { track: jt, y: Math.max(0, y) };
    const rampAfter = insideRamp(ramps, x, z);
    return {
      track: { air: null, ramp: rampAfter },
      y: rampAfter ? rampSurfaceHeight(rampAfter, x, z) : 0,
    };
  }

  const onRamp = insideRamp(ramps, x, z);
  if (onRamp) {
    return { track: { air: null, ramp: onRamp }, y: rampSurfaceHeight(onRamp, x, z) };
  }

  // Just left a ramp: launch only if we exited through its crest lip.
  if (jt.ramp) {
    const prevRamp = jt.ramp;
    const u = alongRamp(prevRamp, x, z);
    const exitedCrest = u >= prevRamp.halfLen - 0.35;
    if (exitedCrest && Math.abs(speed) > 2) {
      const air = launchJump(prevRamp, speed, now);
      return { track: { air, ramp: null }, y: airHeightAt(now, air) ?? prevRamp.height };
    }
  }
  return { track: createJumpTrack(), y: 0 };
}
