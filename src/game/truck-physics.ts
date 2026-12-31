import { circleVsAabb, getTrack, type TrackData, type Vec2 } from "./track";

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
/** Collision radius of the truck body. */
export const TRUCK_RADIUS = 1.2;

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
  const maxSpeed = TRUCK_MAX_SPEED * (options.maxSpeedMultiplier ?? 1);

  // Longitudinal forces.
  if (input.throttle > 0) {
    speed = Math.min(speed + TRUCK_ACCEL * input.throttle * dt, maxSpeed);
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
  const speedFactor = Math.min(Math.abs(speed) / 8, 1);
  const dir = speed >= 0 ? 1 : -1;
  const heading = state.heading + input.steer * TRUCK_TURN_RATE * speedFactor * dir * dt;

  // Integrate position along the heading. Forward is -z at heading 0.
  const sin = Math.sin(heading);
  const cos = Math.cos(heading);
  let x = state.x - sin * speed * dt;
  let z = state.z - cos * speed * dt;

  // Collisions against walls (bounds) and obstacles.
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
  for (const obstacle of track.obstacles) {
    const hit = circleVsAabb(x, z, TRUCK_RADIUS, obstacle);
    if (hit) resolve(hit);
  }

  const finalSpeed = collided ? speed * TRUCK_COLLISION_KEEP : speed;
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

/** Default race track accessor re-exported for convenience. */
export { getTrack };
