/**
 * Declarative track data for brewery-yard: an axis-aligned rectangular
 * asphalt ring with walls, infield crate stacks, solid barrels, checkpoint
 * gates, jump ramps and 3 ordered checkpoints.
 *
 * Coordinate system (matches World3D): x/z plane, y up, forward is -z.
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

/** Round solid barrel (exact circle collision, matches rendered radius). */
export interface BarrelSpot extends Vec2 {
  r: number;
}

/** A jump ramp on the asphalt, aligned with a straight's driving direction. */
export interface Ramp {
  /** Center of the ramp footprint. */
  x: number;
  z: number;
  /** Half-extents of the footprint (along x and z). */
  halfLen: number;
  halfWid: number;
  /** Driving direction the ramp launches toward ("e"=+x, "w"=-x, "s"=+z, "n"=-z). */
  dir: "e" | "w" | "s" | "n";
  /** Surface height at the crest (exit lip) of the ramp, in world units. */
  height: number;
}

/** Visual + collision description of a checkpoint gate on the asphalt. */
export interface CheckpointGate {
  /** Index into track.checkpoints (0, 1, 2). */
  cp: number;
  /** Accent color shared by floor stripe, posts cap and beam. */
  color: number;
  /** Heading a truck driving through the gate forward has (radians). */
  heading: number;
  /** Center on the asphalt (equals track.checkpoints[cp]). */
  center: Vec2;
  /** Span axis of the overhead beam and floor stripe ("x" or "z"). */
  span: "x" | "z";
  /** The two solid post positions just outside the asphalt edges. */
  posts: [Vec2, Vec2];
}

export interface TrackData {
  /** Outer bounds of the drivable floor. */
  bounds: AABB;
  /** Solid crate stacks (AABB), placed off the asphalt. */
  obstacles: AABB[];
  /** Solid square posts (AABB): start/finish arch + checkpoint gates. */
  solids: AABB[];
  /** Solid round barrels (circle collision), placed off the asphalt. */
  barrels: BarrelSpot[];
  /** Jump ramps laid on the asphalt. */
  ramps: Ramp[];
  /** Ordered checkpoints; a lap needs all of them plus the finish gate. */
  checkpoints: Vec2[];
  /** Checkpoint gantry gates drawn over the track (posts are in `solids`). */
  checkpointGates: CheckpointGate[];
  /** Player spawn: position + initial heading in radians (0 = facing -z). */
  spawn: Vec2 & { heading: number };
  /** Grid spawn slots for rivals, behind the finish line. */
  botSpawns: Array<Vec2 & { heading: number }>;
}

/** Half extents of the brewery-yard circuit. */
export const BOUNDS_HALF_X = 80;
export const BOUNDS_HALF_Z = 55;
/** Wall thickness (visual and collision margin). */
export const WALL_H = 2;
/** The start/finish strip sits this many units past the spawn along +x. */
export const START_LINE_OFFSET = 6;
/** Asphalt width (world units) and distance of asphalt outer edge from walls. */
export const ROAD_W = 12;
export const ROAD_INSET = 4;
/** Straight centerlines of the rectangular asphalt ring: x = ±70, z = ±45. */
export const ROAD_CENTER_X = BOUNDS_HALF_X - ROAD_INSET - ROAD_W / 2;
export const ROAD_CENTER_Z = BOUNDS_HALF_Z - ROAD_INSET - ROAD_W / 2;

/** Start/finish line world coordinates and its two square arch posts. */
export const START_LINE_X = START_LINE_OFFSET;
export const START_LINE_Z = -ROAD_CENTER_Z;
export const POST_GAP_HALF = ROAD_W / 2 + 0.55;
export const ARCH_POST_SIZE = 0.45;
export const START_POST_ZS: [number, number] = [
  START_LINE_Z - POST_GAP_HALF,
  START_LINE_Z + POST_GAP_HALF,
];
export const CP_POST_SIZE = 0.36;

/** Build a square AABB centered on a point. */
function boxAround(x: number, z: number, size: number): AABB {
  const h = size / 2;
  return { minX: x - h, minZ: z - h, maxX: x + h, maxZ: z + h };
}

/** Shared post layout for the three checkpoint gantries. */
const GATES: CheckpointGate[] = [
  {
    cp: 0,
    color: 0xf5a623, // amber
    heading: Math.PI, // driving +z
    center: { x: ROAD_CENTER_X, z: 0 },
    span: "x",
    posts: [
      { x: ROAD_CENTER_X - POST_GAP_HALF, z: 0 },
      { x: ROAD_CENTER_X + POST_GAP_HALF, z: 0 },
    ],
  },
  {
    cp: 1,
    color: 0x7aba6a, // green
    heading: Math.PI / 2, // driving -x
    center: { x: 0, z: ROAD_CENTER_Z },
    span: "z",
    posts: [
      { x: 0, z: ROAD_CENTER_Z - POST_GAP_HALF },
      { x: 0, z: ROAD_CENTER_Z + POST_GAP_HALF },
    ],
  },
  {
    cp: 2,
    color: 0xd06845, // copper red
    heading: 0, // driving -z
    center: { x: -ROAD_CENTER_X, z: 0 },
    span: "x",
    posts: [
      { x: -ROAD_CENTER_X - POST_GAP_HALF, z: 0 },
      { x: -ROAD_CENTER_X + POST_GAP_HALF, z: 0 },
    ],
  },
];

/** Ordered racing line along the asphalt ring (closed loop). */
export const BOT_ROUTE: Vec2[] = [
  { x: 22, z: -ROAD_CENTER_Z },
  { x: 44, z: -ROAD_CENTER_Z },
  { x: 62, z: -ROAD_CENTER_Z },
  { x: ROAD_CENTER_X, z: -34 },
  { x: ROAD_CENTER_X, z: -16 },
  { x: ROAD_CENTER_X, z: 0 }, // checkpoint 0
  { x: ROAD_CENTER_X, z: 16 },
  { x: ROAD_CENTER_X, z: 34 },
  { x: 62, z: ROAD_CENTER_Z },
  { x: 42, z: ROAD_CENTER_Z },
  { x: 20, z: ROAD_CENTER_Z },
  { x: 0, z: ROAD_CENTER_Z }, // checkpoint 1
  { x: -20, z: ROAD_CENTER_Z },
  { x: -42, z: ROAD_CENTER_Z },
  { x: -62, z: ROAD_CENTER_Z },
  { x: -ROAD_CENTER_X, z: 34 },
  { x: -ROAD_CENTER_X, z: 16 },
  { x: -ROAD_CENTER_X, z: 0 }, // checkpoint 2
  { x: -ROAD_CENTER_X, z: -16 },
  { x: -ROAD_CENTER_X, z: -34 },
  { x: -62, z: -ROAD_CENTER_Z },
  { x: -42, z: -ROAD_CENTER_Z },
  { x: -22, z: -ROAD_CENTER_Z },
  { x: 0, z: -ROAD_CENTER_Z },
  { x: START_LINE_X + 4, z: -ROAD_CENTER_Z }, // across the finish strip
];

/** Checkpoint positions derived from the gates (single source of truth). */
const CHECKPOINTS: Vec2[] = GATES.map((g) => ({ ...g.center }));

export const BREWERY_YARD: TrackData = {
  bounds: {
    minX: -BOUNDS_HALF_X,
    minZ: -BOUNDS_HALF_Z,
    maxX: BOUNDS_HALF_X,
    maxZ: BOUNDS_HALF_Z,
  },
  // Crate stacks only on the inner grass infield (asphalt inner edge is
  // |x| = 64 / |z| = 39), well clear of the racing surface.
  obstacles: [
    { minX: 51, minZ: 22, maxX: 55, maxZ: 26 },
    { minX: -55, minZ: 22, maxX: -51, maxZ: 26 },
    { minX: -55, minZ: -26, maxX: -51, maxZ: -22 },
    { minX: 51, minZ: -26, maxX: 55, maxZ: -22 },
  ],
  solids: [
    ...START_POST_ZS.map((z) => boxAround(START_LINE_X, z, ARCH_POST_SIZE)),
    ...GATES.flatMap((g) => g.posts.map((p) => boxAround(p.x, p.z, CP_POST_SIZE))),
  ],
  // Round barrels beside the infield crate stacks (solid, exact circle hitbox).
  barrels: [
    { x: 48.2, z: 22.6, r: 0.62 },
    { x: 48.2, z: 25.4, r: 0.62 },
    { x: -48.2, z: 22.6, r: 0.62 },
    { x: -48.2, z: 25.4, r: 0.62 },
    { x: -48.2, z: -25.4, r: 0.62 },
    { x: -48.2, z: -22.6, r: 0.62 },
    { x: 48.2, z: -25.4, r: 0.62 },
    { x: 48.2, z: -22.6, r: 0.62 },
  ],
  ramps: [
    { x: 42, z: -45, halfLen: 3, halfWid: 2.5, dir: "e", height: 2.4 },
    { x: -42, z: 45, halfLen: 3, halfWid: 2.5, dir: "w", height: 2.4 },
    { x: 70, z: 26, halfLen: 3, halfWid: 2.5, dir: "s", height: 2.1 },
    { x: -70, z: -26, halfLen: 3, halfWid: 2.5, dir: "n", height: 2.1 },
  ],
  checkpoints: CHECKPOINTS,
  checkpointGates: GATES,
  // Spawn sits on the south asphalt straight, behind the start/finish strip.
  spawn: { x: 0, z: -ROAD_CENTER_Z, heading: -Math.PI / 2 },
  // Grid slots all start BEHIND the finish line (x <= -4 < 6), staggered 2-wide.
  botSpawns: [
    { x: -4, z: -42.5, heading: -Math.PI / 2 },
    { x: -4, z: -47.5, heading: -Math.PI / 2 },
    { x: -8, z: -42.5, heading: -Math.PI / 2 },
    { x: -8, z: -47.5, heading: -Math.PI / 2 },
    { x: -12, z: -42.5, heading: -Math.PI / 2 },
    { x: -12, z: -47.5, heading: -Math.PI / 2 },
    { x: -16, z: -42.5, heading: -Math.PI / 2 },
    { x: -16, z: -47.5, heading: -Math.PI / 2 },
  ],
};

/** Returns the track by id (only brewery-yard exists today). */
export function getTrack(_id?: string): TrackData {
  return BREWERY_YARD;
}

/**
 * Power-up pad positions on the asphalt (paired by index with POWERUP_IDS:
 * lupulo, malta, agua, levadura). Shared by the 3D scene and the HUD minimap.
 *
 * @example
 * PICKUP_SPOTS[0]; // { x: 26, z: -45 }
 */
export const PICKUP_SPOTS: Vec2[] = [
  { x: 26, z: -ROAD_CENTER_Z }, // south straight (lupulo)
  { x: ROAD_CENTER_X, z: -14 }, // east straight (malta)
  { x: -24, z: ROAD_CENTER_Z }, // north straight (agua)
  { x: -ROAD_CENTER_X, z: 14 }, // west straight (levadura)
];

/** Signed push-out normal + depth to separate a circle from an AABB. */
export function circleVsAabb(
  x: number,
  z: number,
  radius: number,
  box: AABB,
): { nx: number; nz: number; depth: number } | null {
  const cx = Math.max(box.minX, Math.min(x, box.maxX));
  const cz = Math.max(box.minZ, Math.min(z, box.maxZ));
  const dx = x - cx;
  const dz = z - cz;
  const distSq = dx * dx + dz * dz;
  if (distSq >= radius * radius) return null;
  const dist = Math.sqrt(distSq);
  if (dist > 1e-6) {
    return { nx: dx / dist, nz: dz / dist, depth: radius - dist };
  }
  // Center inside the box: push out along the shallowest axis (all d >= 0).
  const dLeft = x - box.minX;
  const dRight = box.maxX - x;
  const dTop = z - box.minZ;
  const dBottom = box.maxZ - z;
  const min = Math.min(dLeft, dRight, dTop, dBottom);
  if (min === dLeft) return { nx: -1, nz: 0, depth: radius + dLeft };
  if (min === dRight) return { nx: 1, nz: 0, depth: radius + dRight };
  if (min === dTop) return { nx: 0, nz: -1, depth: radius + dTop };
  return { nx: 0, nz: 1, depth: radius + dBottom };
}

/** Signed push-out normal + depth to separate two circles. */
export function circleVsCircle(
  x: number,
  z: number,
  radius: number,
  c: BarrelSpot,
): { nx: number; nz: number; depth: number } | null {
  const dx = x - c.x;
  const dz = z - c.z;
  const minDist = radius + c.r;
  const distSq = dx * dx + dz * dz;
  if (distSq >= minDist * minDist) return null;
  const dist = Math.sqrt(distSq);
  if (dist < 1e-6) return { nx: 1, nz: 0, depth: minDist };
  return { nx: dx / dist, nz: dz / dist, depth: minDist - dist };
}

/** True when the point is within radius of the checkpoint. */
export function atCheckpoint(point: Vec2, cp: Vec2, radius: number): boolean {
  const dx = point.x - cp.x;
  const dz = point.z - cp.z;
  return dx * dx + dz * dz <= radius * radius;
}
