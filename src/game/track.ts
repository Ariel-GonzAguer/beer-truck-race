/**
 * Declarative track data for brewery-yard: an axis-aligned rectangular
 * circuit with walls, obstacles and 3 ordered checkpoints.
 *
 * Coordinate system (matches World3D): x/z plane, y up, forward is -z.
 * Walls are axis-aligned rectangles (AABB) in the x/z plane.
 */

export interface AABB {
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
}

export interface Vec2 {
  x: number;
  z: number;
}

export interface TrackData {
  /** Outer bounds of the drivable floor. */
  bounds: AABB;
  /** Inner obstacles (crates), each an AABB. */
  obstacles: AABB[];
  /** Ordered checkpoints; lap completes when all are visited in order. */
  checkpoints: Vec2[];
  /** Player spawn: position + initial heading in radians (0 = facing -z). */
  spawn: Vec2 & { heading: number };
  /** Grid spawn slots for rivals, behind the player. */
  botSpawns: Array<Vec2 & { heading: number }>;
}

/** Half extents of the brewery-yard circuit. */
export const BOUNDS_HALF_X = 60;
export const BOUNDS_HALF_Z = 40;
/** Wall thickness (visual and collision margin). */
export const WALL_H = 2;

export const BREWERY_YARD: TrackData = {
  bounds: { minX: -BOUNDS_HALF_X, minZ: -BOUNDS_HALF_Z, maxX: BOUNDS_HALF_X, maxZ: BOUNDS_HALF_Z },
  obstacles: [
    { minX: -30, minZ: -20, maxX: -27, maxZ: -17 },
    { minX: 25, minZ: 12, maxX: 28, maxZ: 15 },
    { minX: -8, minZ: 25, maxX: -5, maxZ: 28 },
    { minX: 12, minZ: -32, maxX: 15, maxZ: -29 },
  ],
  checkpoints: [
    { x: 45, z: 0 },
    { x: 0, z: 32 },
    { x: -45, z: 0 },
  ],
  // Spawn sits on the south asphalt straight (z=-36, ROAD_W centered there).
  spawn: { x: 0, z: -36, heading: -Math.PI / 2 },
  botSpawns: [
    { x: 3, z: -34, heading: -Math.PI / 2 },
    { x: -3, z: -38, heading: -Math.PI / 2 },
    { x: 6, z: -38, heading: -Math.PI / 2 },
  ],
};

/** Track registry by id (race.trackId). */
export const TRACKS: Record<string, TrackData> = {
  "brewery-yard": BREWERY_YARD,
};

/** Returns a track by id, falling back to the default. */
export function getTrack(trackId: string | undefined | null): TrackData {
  return (trackId && TRACKS[trackId]) || BREWERY_YARD;
}

/** True when a circle (truck) at x/z with the given radius is inside bounds. */
export function circleInsideBounds(
  track: TrackData,
  x: number,
  z: number,
  radius: number,
): boolean {
  return (
    x - radius >= track.bounds.minX &&
    x + radius <= track.bounds.maxX &&
    z - radius >= track.bounds.minZ &&
    z + radius <= track.bounds.maxZ
  );
}

/** Minimal penetration vector of a circle against an AABB, or null. */
export function circleVsAabb(
  x: number,
  z: number,
  radius: number,
  box: AABB,
): { nx: number; nz: number; depth: number } | null {
  const closestX = Math.max(box.minX, Math.min(x, box.maxX));
  const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
  const dx = x - closestX;
  const dz = z - closestZ;
  const distSq = dx * dx + dz * dz;
  if (distSq >= radius * radius) return null;
  const dist = Math.sqrt(distSq);
  if (dist > 1e-6) {
    return { nx: dx / dist, nz: dz / dist, depth: radius - dist };
  }
  // Center inside the box: push out along the shallowest axis.
  const toLeft = x - box.minX;
  const toRight = box.maxX - x;
  const toTop = z - box.minZ;
  const toBottom = box.maxZ - z;
  const min = Math.min(toLeft, toRight, toTop, toBottom);
  if (min === toLeft) return { nx: -1, nz: 0, depth: radius + toLeft };
  if (min === toRight) return { nx: 1, nz: 0, depth: radius + toRight };
  if (min === toTop) return { nx: 0, nz: -1, depth: radius + toTop };
  return { nx: 0, nz: 1, depth: radius + toBottom };
}

/** True when the point is within radius of the checkpoint. */
export function atCheckpoint(point: Vec2, cp: Vec2, radius: number): boolean {
  const dx = point.x - cp.x;
  const dz = point.z - cp.z;
  return dx * dx + dz * dz <= radius * radius;
}
