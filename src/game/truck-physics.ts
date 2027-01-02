import { circleVsAabb, circleVsCircle, getTrack, type TrackData, type Vec2 } from "./track";
import type { VehicleStats } from "./vehicles";
import { PUDDLE_SPEED_KEEP, PUDDLE_STEER_BOOST } from "./powerups";

/** Tunable truck physics constants (world units, seconds). */
export const TRUCK_ACCEL = 14;
export const TRUCK_MAX_SPEED = 18;
export const TRUCK_MAX_REVERSE = -6;
export const TRUCK_BRAKE = 22;
export const TRUCK_FRICTION = 2.2;
export const TRUCK_TURN_RATE = 1.8;
/** Turn effectiveness drops at near-zero speed (no turning while stopped). */
export const TRUCK_MIN_TURN_SPEED = 0.5;
/** Collision damp: speed kept after hitting a wall/obstacle. */
export const TRUCK_COLLISION_KEEP = 0.3;
/** Collision damp between two trucks (softer than walls, still a bonk). */
export const TRUCK_PAIR_DAMP = 0.85;
/** Collision radius of the truck body. */
export const TRUCK_RADIUS = 1.2;
/**
 * Speed kept per physics step while inside a hop row (Phase 10 change log v2):
 * with full throttle the equilibrium is ~2.1 u/s (~12% of max), so rows are
 * passable but crossing them is very slow.
 */
export const ROW_SPEED_KEEP = 0.9;

export interface TruckInput {
  /** -1..1 (left negative, right positive). */
  steer: number;
  /** -1..1 (accelerate positive, brake/reverse negative). */
  throttle: number;
}

export interface TruckState {
  x: number;
  z: number;
  heading: number;
  speed: number;
}

/** Options for one physics step (power-up modifiers). */
export interface StepOptions {
  /** Max-speed multiplier (turbo = 1.5). */
  maxSpeedMultiplier?: number;
  /** True while the truck is airborne over a ramp: ground props are passed over. */
  airborne?: boolean;
  /** True on a slippery puddle: steering amplifies and the speed damps. */
  slip?: boolean;
  /** Vehicle stat modifiers (Phase 12): multiplicative over the base constants. */
  vehicle?: VehicleStats;
}

/**
 * Advances the truck state one step (dt seconds) with arcade physics:
 * acceleration, friction, speed-dependent turning and circle-vs-AABB
 * collisions against the track walls and obstacles.
 *
 * @example
 * const s = { x: 0, z: -30, heading: 0, speed: 0 };
 * stepTruck(s, { steer: 0, throttle: 1 }, getTrack("brewery-yard"), 1 / 60);
 */
export function stepTruck(
  state: TruckState,
  input: TruckInput,
  track: TrackData,
  dt: number,
  options: StepOptions = {},
): TruckState {
  let { speed } = state;
  const vehicle = options.vehicle;
  const maxSpeed = TRUCK_MAX_SPEED * (options.maxSpeedMultiplier ?? 1) * (vehicle?.maxSpeed ?? 1);

  // Longitudinal forces.
  if (input.throttle > 0) {
    speed = Math.min(speed + TRUCK_ACCEL * (vehicle?.accel ?? 1) * input.throttle * dt, maxSpeed);
  } else if (input.throttle < 0) {
    if (speed > 0) {
      speed = Math.max(speed - TRUCK_BRAKE * -input.throttle * dt, 0);
    } else {
      speed = Math.max(speed + TRUCK_ACCEL * input.throttle * dt, TRUCK_MAX_REVERSE);
    }
  } else {
    // Coast to zero.
    const drop = TRUCK_FRICTION * dt;
    if (speed > 0) speed = Math.max(speed - drop, 0);
    else speed = Math.min(speed + drop, 0);
  }

  // Turning: rate scales with speed sign and magnitude (no spin while stopped).
  // On a slippery puddle the steering amplifies and the speed damps.
  const speedFactor = Math.min(Math.abs(speed) / 8, 1);
  const dir = speed >= 0 ? 1 : -1;
  const steerBoost = options.slip ? PUDDLE_STEER_BOOST : 1;
  const heading =
    state.heading +
    input.steer * TRUCK_TURN_RATE * (vehicle?.turn ?? 1) * speedFactor * dir * steerBoost * dt;
  if (options.slip) speed *= Math.pow(PUDDLE_SPEED_KEEP, dt * 60);

  // Integrate position along the heading. Forward is -z at heading 0.
  const sin = Math.sin(heading);
  const cos = Math.cos(heading);
  let x = state.x - sin * speed * dt;
  let z = state.z - cos * speed * dt;

  // Collisions: bounds walls always block; obstacles and solid props stop the
  // truck on the ground (they are passed over while airborne).
  let collided = false;
  const resolve = (result: { nx: number; nz: number; depth: number }) => {
    x += result.nx * result.depth;
    z += result.nz * result.depth;
    collided = true;
  };

  if (x - TRUCK_RADIUS < track.bounds.minX) {
    resolve({ nx: 1, nz: 0, depth: track.bounds.minX - (x - TRUCK_RADIUS) });
  }
  if (x + TRUCK_RADIUS > track.bounds.maxX) {
    resolve({ nx: -1, nz: 0, depth: x + TRUCK_RADIUS - track.bounds.maxX });
  }
  if (z - TRUCK_RADIUS < track.bounds.minZ) {
    resolve({ nx: 0, nz: 1, depth: track.bounds.minZ - (z - TRUCK_RADIUS) });
  }
  if (z + TRUCK_RADIUS > track.bounds.maxZ) {
    resolve({ nx: 0, nz: -1, depth: z + TRUCK_RADIUS - track.bounds.maxZ });
  }
  if (!options.airborne) {
    for (const wall of track.walls) {
      const hit = circleVsAabb(x, z, TRUCK_RADIUS, wall);
      if (hit) resolve(hit);
    }
    for (const obstacle of track.obstacles) {
      const hit = circleVsAabb(x, z, TRUCK_RADIUS, obstacle);
      if (hit) resolve(hit);
    }
    for (const solid of track.solids) {
      const hit = circleVsAabb(x, z, TRUCK_RADIUS, solid);
      if (hit) resolve(hit);
    }
    for (const barrel of track.barrels ?? []) {
      const hit = circleVsCircle(x, z, TRUCK_RADIUS, barrel);
      if (hit) resolve(hit);
    }
  }

  let finalSpeed = collided ? speed * TRUCK_COLLISION_KEEP : speed;

  // Hop rows (Phase 10): passable but heavily slowing. Only on the ground;
  // airborne trucks (ramps) fly over them. Applied after collisions so the
  // row drag never masks a wall bonk.
  if (!options.airborne && track.rows?.length) {
    const inRow = track.rows.some((row) => circleVsAabb(x, z, TRUCK_RADIUS * 0.5, row));
    if (inRow) finalSpeed *= Math.pow(ROW_SPEED_KEEP, dt * 60);
  }

  return { x, z, heading, speed: finalSpeed };
}

/**
 * Distance (2D) from the truck to a point.
 *
 * @example
 * distTo({ x: 0, z: 0 }, { x: 3, z: 4 }); // 5
 */
export function distTo(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

/**
 * Resolves overlap between two trucks: splits the push along the contact
 * normal (half to each), damps both speeds, and returns true when they were
 * touching. Mutates both states in place.
 *
 * @example
 * const bumped = resolveTruckPair(a, b); // separate the two trucks
 */
export function resolveTruckPair(a: TruckState, b: TruckState): boolean {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const dist = Math.hypot(dx, dz);
  const minDist = TRUCK_RADIUS * 2;
  if (dist >= minDist) return false;
  const nx = dist > 0 ? dx / dist : 1;
  const nz = dist > 0 ? dz / dist : 0;
  // Overlapping on the exact same spot: push along +x to avoid a NaN split.
  const push = (minDist - dist) / 2;
  a.x -= nx * push;
  a.z -= nz * push;
  b.x += nx * push;
  b.z += nz * push;
  // Damp only on real impacts. A constant side-by-side rub (two bots in
  // adjacent lanes) has ~zero closing speed: damping every frame glued
  // pairs at 0.8 u/s for the whole race (yard + grand grid bug).
  const avx = -Math.sin(a.heading) * a.speed;
  const avz = -Math.cos(a.heading) * a.speed;
  const bvx = -Math.sin(b.heading) * b.speed;
  const bvz = -Math.cos(b.heading) * b.speed;
  if (Math.hypot(avx - bvx, avz - bvz) > 2.5) {
    a.speed *= TRUCK_PAIR_DAMP;
    b.speed *= TRUCK_PAIR_DAMP;
  }
  return true;
}

/**
 * Separates `mover` from an immovable `fixed` truck: only `mover` is pushed
 * and damped. Bots use this path so a local human can never alter the
 * deterministic bot simulation (every client must simulate identical bots).
 *
 * @example
 * resolveTruckWithFixed(localTruck, bot.state);
 */
export function resolveTruckWithFixed(mover: TruckState, fixed: TruckState): boolean {
  const dx = fixed.x - mover.x;
  const dz = fixed.z - mover.z;
  const dist = Math.hypot(dx, dz);
  const minDist = TRUCK_RADIUS * 2;
  if (dist >= minDist) return false;
  const nx = dist > 0 ? dx / dist : 1;
  const nz = dist > 0 ? dz / dist : 0;
  const push = minDist - dist;
  mover.x -= nx * push;
  mover.z -= nz * push;
  const mvx = -Math.sin(mover.heading) * mover.speed;
  const mvz = -Math.cos(mover.heading) * mover.speed;
  const fvx = -Math.sin(fixed.heading) * fixed.speed;
  const fvz = -Math.cos(fixed.heading) * fixed.speed;
  if (Math.hypot(mvx - fvx, mvz - fvz) > 2.5) {
    mover.speed *= TRUCK_PAIR_DAMP;
  }
  return true;
}

/** Default race track accessor re-exported for convenience. */
export { getTrack };
