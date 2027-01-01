/**
 * Declarative track data. Each track is fully described by data: asphalt
 * strips (optionally rotated for curves), physical walls, infield props,
 * checkpoint gates, jump ramps, bot racing line and power-up pads. The 3D
 * scene and the HUD minimap are generic renderers of this data.
 *
 * Coordinate system (matches World3D): x/z plane, y up, forward is -z at
 * heading 0. Spawn headings are axis-aligned (the start/finish arch crosses
 * the road perpendicular to the spawn direction).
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

/** A painted asphalt rectangle: axis-aligned or rotated around its center. */
export interface RoadStrip {
  /** Center of the strip. */
  x: number;
  z: number;
  /** Size along local x (long axis) and local z (across), world units. */
  w: number;
  d: number;
  /** Rotation around Y in radians (0 = local x along world +x). */
  angle?: number;
}

/** A floor chevron decal on the asphalt pointing along `angle`. */
export interface ChevronMark {
  x: number;
  z: number;
  /** Rotation around Y in radians (driving direction of the chevron). */
  angle: number;
}

/** Visual + collision description of a checkpoint gate on the asphalt. */
export interface CheckpointGate {
  /** Index into track.checkpoints. */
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

/** Visual theme of a track: floor/sky textures, lights and accent color. */
export interface TrackTheme {
  /** Texture key used in the scene for the floor (field) image. */
  floorKey: string;
  /** Public path of the floor texture (preloaded into `floorKey`). */
  floorSrc: string;
  /** Texture key used for the sky panorama. */
  skyKey: string;
  /** Public path of the sky texture (preloaded into `skyKey`). */
  skySrc: string;
  /** Floor texture repeat across x and z. */
  floorRepeat: [number, number];
  /** Ambient light color. */
  ambient: number;
  /** Directional light (sun/neon) color. */
  sun: number;
  /** Fog color. */
  fog: number;
  /** Accent color for HUD labels of this track. */
  accent: number;
}

export interface TrackData {
  /** Track id (matches races.trackId; getTrack falls back to the default). */
  id: TrackId;
  /** Visual theme (floor/sky textures, lights and HUD accent). */
  theme: TrackTheme;
  /** Outer bounds of the drivable floor (oak wall ring). */
  bounds: AABB;
  /** Asphalt width (world units), constant across the whole track. */
  roadWidth: number;
  /** Asphalt pieces (rects, optionally rotated for curves). */
  road: RoadStrip[];
  /** Physical walls off the asphalt (AABB chains along tight curve edges). */
  walls: AABB[];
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
  /** Closed racing line for bots (waypoints in driving order). */
  route: Vec2[];
  /** Power-up pad positions (paired by index with POWERUP_IDS). */
  pickups: Vec2[];
  /** Floor chevron decals (direction arrows), pre-ramp ones are derived. */
  chevrons: ChevronMark[];
  /**
   * Decorative 3D rows in the infield (e.g. hop vines). Off-asphalt, no hard
   * collision: trucks cross them but slow down heavily (see stepTruck).
   */
  rows?: AABB[];
  /**
   * Continuous painted edge lines derived from `route` (both sides of the
   * asphalt). Rendered by the scene as thin flat strips.
   */
  edgeLines: RoadStrip[];
}

/** The start/finish strip sits this many units past the spawn, forward. */
export const START_LINE_OFFSET = 6;
/** Post sizes (visual + collision), shared by every track. */
export const ARCH_POST_SIZE = 0.45;
export const CP_POST_SIZE = 0.36;
/** Extra clearance from the asphalt edge to the arch/gate posts. */
export const POST_CLEARANCE = 0.55;
/** Half width of the gate opening (asphalt half width + clearance). */
export function gateHalf(track: TrackData): number {
  return track.roadWidth / 2 + POST_CLEARANCE;
}

/** Build a square AABB centered on a point. */
function boxAround(x: number, z: number, size: number): AABB {
  const h = size / 2;
  return { minX: x - h, minZ: z - h, maxX: x + h, maxZ: z + h };
}

/* ------------------------------------------------------------------ */
/* shared geometry helpers                                             */
/* ------------------------------------------------------------------ */

/**
 * Emits waypoints along a straight from `from` to `to` (inclusive) every
 * `step` units.
 *
 * @example
 * linePoints({x:0,z:0}, {x:10,z:0}, 4); // (0,0) (4,0) (8,0) (10,0)
 */
function linePoints(from: Vec2, to: Vec2, step: number): Vec2[] {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const len = Math.hypot(dx, dz);
  if (len < 1e-6) return [{ ...from }];
  const ux = dx / len;
  const uz = dz / len;
  const out: Vec2[] = [];
  for (let d = 0; d < len - 1e-6; d += step) {
    out.push({ x: from.x + ux * d, z: from.z + uz * d });
  }
  out.push({ ...to });
  return out;
}

/**
 * Emits points along an arc of radius `r` centered at (cx, cz), sweeping
 * from angle `aFrom` to `aTo` (radians, both endpoints included, step ~
 * `arcStep` world units). Tangent direction along increasing angle.
 *
 * @example
 * arcPoints(0, 0, 10, -Math.PI / 2, 0, 5); // quarter arc
 */
function arcPoints(
  cx: number,
  cz: number,
  r: number,
  aFrom: number,
  aTo: number,
  arcStep: number,
): Vec2[] {
  const out: Vec2[] = [];
  const steps = Math.max(2, Math.ceil((Math.abs(aTo - aFrom) * r) / arcStep));
  for (let i = 0; i <= steps; i++) {
    const a = aFrom + ((aTo - aFrom) * i) / steps;
    out.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r });
  }
  return out;
}

/**
 * Chains square wall AABBs along a polyline `pts`, offset `offset` units
 * from the road centerline. `sides` picks which side(s): -1 left only,
 * +1 right only, 0 (default) both. The right side of a ccw arc is its
 * outer edge.
 *
 * @example
 * wallChain(hairpinArc, 8.1, 2.6, 1); // outer wall only
 */
function wallChain(pts: Vec2[], offset: number, size = 2.6, sides: -1 | 0 | 1 = 0): AABB[] {
  const out: AABB[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    if (len < 1e-6) continue;
    const px = dz / len;
    const pz = -dx / len;
    const count = Math.max(1, Math.round(len / size));
    for (let k = 0; k < count; k++) {
      const t = (k + 0.5) / count;
      const x = a.x + dx * t;
      const z = a.z + dz * t;
      if (sides >= 0) out.push(boxAround(x + px * offset, z + pz * offset, size));
      if (sides <= 0) out.push(boxAround(x - px * offset, z - pz * offset, size));
    }
  }
  return out;
}

/**
 * Asphalt strips for a waypoint polyline: one (possibly rotated) strip per
 * consecutive pair, overlapping `overlap` units so joints read as one road.
 *
 * @example
 * roadFromRoute(route, 14); // strips covering the whole racing line
 */
function roadFromRoute(route: Vec2[], roadWidth: number, overlap = 5): RoadStrip[] {
  const out: RoadStrip[] = [];
  for (let i = 0; i < route.length - 1; i++) {
    const a = route[i]!;
    const b = route[i + 1]!;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.5) continue; // skip duplicate/joint points
    out.push({
      x: (a.x + b.x) / 2,
      z: (a.z + b.z) / 2,
      w: len + overlap,
      d: roadWidth,
      angle: Math.atan2(-dz, dx),
    });
  }
  return out;
}

/**
 * Keeps only the direction-changing waypoints of a closed polyline so derived
 * edge lines don't over-segment the long straights (collinear points dropped).
 *
 * @example
 * simplifyClosedPolyline(route); // corners + curve samples only
 */
function simplifyClosedPolyline(route: Vec2[], minAngle = 0.12): Vec2[] {
  const n = route.length;
  const out: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = route[(i - 1 + n) % n]!;
    const b = route[i]!;
    const c = route[(i + 1) % n]!;
    const d1x = b.x - a.x;
    const d1z = b.z - a.z;
    const d2x = c.x - b.x;
    const d2z = c.z - b.z;
    const cross = d1x * d2z - d1z * d2x;
    const dot = d1x * d2x + d1z * d2z;
    const angle = Math.atan2(Math.abs(cross), dot);
    if (angle > minAngle) out.push(b);
  }
  if (out.length < 4) return [...route];
  return out;
}

/**
 * Offsets every point of a closed polyline sideways (left normal) so edge
 * lines hug both borders of the asphalt.
 *
 * @example
 * offsetClosedPolyline(route, 6.5); // inner border of the asphalt
 */
function offsetClosedPolyline(route: Vec2[], offset: number): Vec2[] {
  const n = route.length;
  return route.map((p, i) => {
    const a = route[(i - 1 + n) % n]!;
    const b = route[(i + 1) % n]!;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;
    return { x: p.x + (dz / len) * offset, z: p.z - (dx / len) * offset };
  });
}

/**
 * Continuous painted edge lines for a track: the racing line simplified,
 * offset to both asphalt borders, then rendered as thin overlapping strips.
 *
 * @example
 * buildEdgeLines(GRAND_ROUTE, GRAND_ROAD); // RoadStrip[] for both borders
 */
function buildEdgeLines(route: Vec2[], roadWidth: number): RoadStrip[] {
  const simple = simplifyClosedPolyline(route);
  const lines: RoadStrip[] = [];
  for (const off of [roadWidth / 2 - 0.45, -(roadWidth / 2 - 0.45)]) {
    const edge = offsetClosedPolyline(simple, off);
    lines.push(...roadFromRoute([...edge, edge[0]!], 0.4, 1.6));
  }
  return lines;
}

/* ------------------------------------------------------------------ */
/* brewery-yard: the original rectangular ring                         */
/* ------------------------------------------------------------------ */

const YARD_ROAD = 12;
const YARD_HX = 80;
const YARD_HZ = 55;
/** Straight centerlines of the yard ring: x = ±70, z = ±45. */
const YARD_CX = YARD_HX - 4 - YARD_ROAD / 2;
const YARD_CZ = YARD_HZ - 4 - YARD_ROAD / 2;
const YARD_GAP = YARD_ROAD / 2 + POST_CLEARANCE;
const YARD_START_LINE = 6; // spawn.x + START_LINE_OFFSET

const YARD_GATES: CheckpointGate[] = [
  {
    cp: 0,
    color: 0xf5a623, // amber
    heading: Math.PI, // driving +z
    center: { x: YARD_CX, z: 0 },
    span: "x",
    posts: [
      { x: YARD_CX - YARD_GAP, z: 0 },
      { x: YARD_CX + YARD_GAP, z: 0 },
    ],
  },
  {
    cp: 1,
    color: 0x7aba6a, // green
    heading: Math.PI / 2, // driving -x
    center: { x: 0, z: YARD_CZ },
    span: "z",
    posts: [
      { x: 0, z: YARD_CZ - YARD_GAP },
      { x: 0, z: YARD_CZ + YARD_GAP },
    ],
  },
  {
    cp: 2,
    color: 0xd06845, // copper red
    heading: 0, // driving -z
    center: { x: -YARD_CX, z: 0 },
    span: "x",
    posts: [
      { x: -YARD_CX - YARD_GAP, z: 0 },
      { x: -YARD_CX + YARD_GAP, z: 0 },
    ],
  },
];

const YARD_ROUTE: Vec2[] = [
  { x: 22, z: -YARD_CZ },
  { x: 44, z: -YARD_CZ },
  { x: 62, z: -YARD_CZ },
  { x: YARD_CX, z: -34 },
  { x: YARD_CX, z: -16 },
  { x: YARD_CX, z: 0 }, // checkpoint 0
  { x: YARD_CX, z: 16 },
  { x: YARD_CX, z: 34 },
  { x: 62, z: YARD_CZ },
  { x: 42, z: YARD_CZ },
  { x: 20, z: YARD_CZ },
  { x: 0, z: YARD_CZ }, // checkpoint 1
  { x: -20, z: YARD_CZ },
  { x: -42, z: YARD_CZ },
  { x: -62, z: YARD_CZ },
  { x: -YARD_CX, z: 34 },
  { x: -YARD_CX, z: 16 },
  { x: -YARD_CX, z: 0 }, // checkpoint 2
  { x: -YARD_CX, z: -16 },
  { x: -YARD_CX, z: -34 },
  { x: -62, z: -YARD_CZ },
  { x: -42, z: -YARD_CZ },
  { x: -22, z: -YARD_CZ },
  { x: 0, z: -YARD_CZ },
  { x: 10, z: -YARD_CZ }, // across the finish strip
];

/** Shared theme of the two original brewpub tracks (warm dusk yard). */
const DUSK_THEME: TrackTheme = {
  floorKey: "tex-grass",
  floorSrc: "/sprites/ground-grass.jpg",
  skyKey: "sky-dusk",
  skySrc: "/sprites/sky-dusk.jpg",
  floorRepeat: [10, 7],
  ambient: 0x4a3d2a,
  sun: 0xffd9a0,
  fog: 0x241c10,
  accent: 0xf5a623,
};

export const BREWERY_YARD: TrackData = {
  id: "brewery-yard",
  theme: DUSK_THEME,
  bounds: {
    minX: -YARD_HX,
    minZ: -YARD_HZ,
    maxX: YARD_HX,
    maxZ: YARD_HZ,
  },
  roadWidth: YARD_ROAD,
  edgeLines: buildEdgeLines(YARD_ROUTE, YARD_ROAD),
  // Four straight strips: north/south full width, east/west inner span.
  road: [
    { x: 0, z: -YARD_CZ, w: YARD_CX * 2 + YARD_ROAD, d: YARD_ROAD },
    { x: 0, z: YARD_CZ, w: YARD_CX * 2 + YARD_ROAD, d: YARD_ROAD },
    { x: -YARD_CX, z: 0, w: YARD_ROAD, d: YARD_CZ * 2 - YARD_ROAD },
    { x: YARD_CX, z: 0, w: YARD_ROAD, d: YARD_CZ * 2 - YARD_ROAD },
  ],
  walls: [],
  // Crate stacks only on the inner grass infield (asphalt inner edge is
  // |x| = 64 / |z| = 39), well clear of the racing surface.
  obstacles: [
    { minX: 51, minZ: 22, maxX: 55, maxZ: 26 },
    { minX: -55, minZ: 22, maxX: -51, maxZ: 26 },
    { minX: -55, minZ: -26, maxX: -51, maxZ: -22 },
    { minX: 51, minZ: -26, maxX: 55, maxZ: -22 },
  ],
  solids: [
    ...[-1, 1].map((sign) =>
      boxAround(YARD_START_LINE, -YARD_CZ + sign * YARD_GAP, ARCH_POST_SIZE),
    ),
    ...YARD_GATES.flatMap((g) => g.posts.map((p) => boxAround(p.x, p.z, CP_POST_SIZE))),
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
    { x: 42, z: -YARD_CZ, halfLen: 3, halfWid: 2.5, dir: "e", height: 2.4 },
    { x: -42, z: YARD_CZ, halfLen: 3, halfWid: 2.5, dir: "w", height: 2.4 },
    { x: YARD_CX, z: 26, halfLen: 3, halfWid: 2.5, dir: "s", height: 2.1 },
    { x: -YARD_CX, z: -26, halfLen: 3, halfWid: 2.5, dir: "n", height: 2.1 },
  ],
  checkpoints: YARD_GATES.map((g) => ({ ...g.center })),
  checkpointGates: YARD_GATES,
  // Spawn sits on the south asphalt straight, behind the start/finish strip.
  spawn: { x: 0, z: -YARD_CZ, heading: -Math.PI / 2 },
  // Grid slots all start BEHIND the finish line (x <= -4 < 6), staggered 2-wide.
  botSpawns: [
    { x: -4, z: -YARD_CZ + 2.5, heading: -Math.PI / 2 },
    { x: -4, z: -YARD_CZ - 2.5, heading: -Math.PI / 2 },
    { x: -8, z: -YARD_CZ + 2.5, heading: -Math.PI / 2 },
    { x: -8, z: -YARD_CZ - 2.5, heading: -Math.PI / 2 },
    { x: -12, z: -YARD_CZ + 2.5, heading: -Math.PI / 2 },
    { x: -12, z: -YARD_CZ - 2.5, heading: -Math.PI / 2 },
    { x: -16, z: -YARD_CZ + 2.5, heading: -Math.PI / 2 },
    { x: -16, z: -YARD_CZ - 2.5, heading: -Math.PI / 2 },
  ],
  route: YARD_ROUTE,
  pickups: [
    { x: 26, z: -YARD_CZ }, // south straight (lupulo)
    { x: YARD_CX, z: -14 }, // east straight (malta)
    { x: -24, z: YARD_CZ }, // north straight (agua)
    { x: -YARD_CX, z: 14 }, // west straight (levadura)
  ],
  chevrons: [
    { x: -32, z: -YARD_CZ, angle: -Math.PI / 2 }, // south +x
    { x: YARD_CX, z: -25, angle: Math.PI }, // east +z
    { x: 34, z: YARD_CZ, angle: Math.PI / 2 }, // north -x
    { x: -YARD_CX, z: -11, angle: 0 }, // west -z
  ],
};

/* ------------------------------------------------------------------ */
/* grand-circuit: the extensive curved circuit (Phase 9)               */
/* ------------------------------------------------------------------ */

const GRAND_ROAD = 14;
const GRAND_HX = 150;
const GRAND_HZ = 110;
const GRAND_GAP = GRAND_ROAD / 2 + POST_CLEARANCE;

/** Straight centerlines: south z=-85, east x=120, north z=55, west x=-98. */
const G_SOUTH_Z = -85;
const G_EAST_X = 120;
const G_NORTH_Z = 55;
const G_WEST_X = -98;

/**
 * Racing line, closed loop, driven: south (+x) -> east (+z) -> north (-x)
 * with an S dip into the infield -> hairpin NW -> west (-z) -> close.
 * Starts at (18,-85), just ahead of the start/finish line (x = 6), so bots
 * spawning behind the arch always have their first waypoint AHEAD of them.
 * The line crosses the finish gate between the last waypoints (0,-85) and
 * (15,-85) -> (18,-85) wrap.
 */
const GRAND_ROUTE: Vec2[] = [
  // South straight after the arch, heading +x.
  ...linePoints({ x: 18, z: G_SOUTH_Z }, { x: 95, z: G_SOUTH_Z }, 15),
  // SE wide corner (r 25): heading +x -> +z.
  ...arcPoints(95, G_SOUTH_Z + 25, 25, -Math.PI / 2, 0, 5).slice(1),
  // East straight, heading +z.
  ...linePoints({ x: G_EAST_X, z: G_SOUTH_Z + 25 }, { x: G_EAST_X, z: 30 }, 15),
  // NE wide corner (r 25): heading +z -> -x.
  ...arcPoints(95, 30, 25, 0, Math.PI / 2, 5).slice(1),
  // North straight A, heading -x (dense so the S steering stays on the road).
  ...linePoints({ x: 95, z: G_NORTH_Z }, { x: -5, z: G_NORTH_Z }, 12),
  // S dip into the infield (dense samples, smooth chicane).
  { x: -14, z: 52 },
  { x: -26, z: 46 },
  { x: -38, z: 42 },
  { x: -50, z: 44 },
  { x: -62, z: 50 },
  { x: -74, z: G_NORTH_Z },
  // North straight B, heading -x, into the hairpin.
  ...linePoints({ x: -74, z: G_NORTH_Z }, { x: G_WEST_X + 16, z: G_NORTH_Z }, 8),
  // Hairpin (r 16): heading -x -> -z, the tightest corner (still bot-safe).
  ...arcPoints(G_WEST_X + 16, G_NORTH_Z - 16, 16, Math.PI / 2, Math.PI, 4).slice(1),
  // West straight, heading -z.
  ...linePoints({ x: G_WEST_X, z: G_NORTH_Z - 16 }, { x: G_WEST_X, z: -63 }, 15),
  // SW closing corner (r 22): heading -z -> +x.
  ...arcPoints(G_WEST_X + 22, G_SOUTH_Z + 22, 22, Math.PI, Math.PI * 1.5, 5).slice(1),
  // South straight before the arch (crosses the finish gate at x = 6).
  ...linePoints({ x: -60, z: G_SOUTH_Z }, { x: 15, z: G_SOUTH_Z }, 15),
];

/** Hairpin arc points (an outer wall chain + barrel line hug the edge). */
const G_HAIRPIN = arcPoints(G_WEST_X + 16, G_NORTH_Z - 16, 16, Math.PI / 2, Math.PI, 4);

const GRAND_GATES: CheckpointGate[] = [
  {
    cp: 0,
    color: 0xf5a623, // amber
    heading: Math.PI, // driving +z
    center: { x: G_EAST_X, z: -15 },
    span: "x",
    posts: [
      { x: G_EAST_X - GRAND_GAP, z: -15 },
      { x: G_EAST_X + GRAND_GAP, z: -15 },
    ],
  },
  {
    cp: 1,
    color: 0x7aba6a, // green
    heading: Math.PI / 2, // driving -x
    center: { x: 35, z: G_NORTH_Z },
    span: "z",
    posts: [
      { x: 35, z: G_NORTH_Z - GRAND_GAP },
      { x: 35, z: G_NORTH_Z + GRAND_GAP },
    ],
  },
  {
    cp: 2,
    color: 0xd06845, // copper red
    heading: 0, // driving -z
    center: { x: G_WEST_X, z: 20 },
    span: "x",
    posts: [
      { x: G_WEST_X - GRAND_GAP, z: 20 },
      { x: G_WEST_X + GRAND_GAP, z: 20 },
    ],
  },
  {
    cp: 3,
    color: 0x56b8e8, // steel blue
    heading: -Math.PI / 2, // driving +x
    // The 4th gate sits BEFORE the arch on the south straight, so the lap
    // completes crossing the arch with all checkpoints collected.
    center: { x: -30, z: G_SOUTH_Z },
    span: "z",
    posts: [
      { x: -30, z: G_SOUTH_Z - GRAND_GAP },
      { x: -30, z: G_SOUTH_Z + GRAND_GAP },
    ],
  },
];

export const GRAND_CIRCUIT: TrackData = {
  id: "grand-circuit",
  theme: DUSK_THEME,
  bounds: {
    minX: -GRAND_HX,
    minZ: -GRAND_HZ,
    maxX: GRAND_HX,
    maxZ: GRAND_HZ,
  },
  roadWidth: GRAND_ROAD,
  edgeLines: buildEdgeLines(GRAND_ROUTE, GRAND_ROAD),
  // Asphalt strips derived from the racing line: every consecutive pair of
  // waypoints becomes one (possibly rotated) strip with a small overlap;
  // the first waypoint is appended so the loop closes.
  road: roadFromRoute([...GRAND_ROUTE, GRAND_ROUTE[0]!], GRAND_ROAD),
  // Physical wall hugs the OUTER edge of the tight hairpin only (an inner
  // wall would trap bots against the corner apex).
  walls: [...wallChain(G_HAIRPIN, GRAND_ROAD / 2 + 1.1, 2.6, 1)],
  // Crate stacks scattered on the infield, clear of the racing surface.
  obstacles: [
    { minX: 68, minZ: -47, maxX: 72, maxZ: -43 },
    { minX: 68, minZ: 43, maxX: 72, maxZ: 47 },
    { minX: -4, minZ: -44, maxX: 0, maxZ: -40 },
    { minX: -72, minZ: -44, maxX: -68, maxZ: -40 },
    { minX: 18, minZ: 18, maxX: 22, maxZ: 22 },
    { minX: -36, minZ: 8, maxX: -32, maxZ: 12 },
  ],
  solids: [
    ...[-1, 1].map((sign) => boxAround(6, G_SOUTH_Z + sign * GRAND_GAP, ARCH_POST_SIZE)),
    ...GRAND_GATES.flatMap((g) => g.posts.map((p) => boxAround(p.x, p.z, CP_POST_SIZE))),
  ],
  // Barrels: a line hugging the hairpin outer wall (just outside it) so the
  // physical chain reads visually + pairs beside the infield stacks.
  barrels: [
    ...G_HAIRPIN.flatMap((p) => {
      const dx = p.x - (G_WEST_X + 16);
      const dz = p.z - (G_NORTH_Z - 16);
      const len = Math.hypot(dx, dz) || 1;
      // Radial direction (perpendicular to the road at an arc point).
      const ux = dx / len;
      const uz = dz / len;
      const off = GRAND_ROAD / 2 + 2.4;
      return [{ x: p.x + ux * off, z: p.z + uz * off, r: 0.62 }];
    }),
    { x: 64.2, z: -45.4, r: 0.62 },
    { x: 64.2, z: -42.6, r: 0.62 },
    { x: 64.2, z: 43.4, r: 0.62 },
    { x: 64.2, z: 46.2, r: 0.62 },
    { x: -67.8, z: -45.4, r: 0.62 },
    { x: -67.8, z: -42.6, r: 0.62 },
    { x: 14.2, z: 18.6, r: 0.62 },
    { x: 14.2, z: 21.4, r: 0.62 },
    { x: -39.8, z: 8.6, r: 0.62 },
    { x: -39.8, z: 11.4, r: 0.62 },
  ],
  ramps: [
    { x: 60, z: G_SOUTH_Z, halfLen: 3, halfWid: 2.5, dir: "e", height: 2.4 },
    { x: G_EAST_X, z: -45, halfLen: 3, halfWid: 2.5, dir: "s", height: 2.1 },
    { x: 60, z: G_NORTH_Z, halfLen: 3, halfWid: 2.5, dir: "w", height: 2.4 },
    { x: G_WEST_X, z: -35, halfLen: 3, halfWid: 2.5, dir: "n", height: 2.1 },
  ],
  checkpoints: GRAND_GATES.map((g) => ({ ...g.center })),
  checkpointGates: GRAND_GATES,
  // Spawn on the south straight, behind the start/finish strip (x = 6).
  spawn: { x: 0, z: G_SOUTH_Z, heading: -Math.PI / 2 },
  // Grid slots staggered 2-wide behind the finish line.
  botSpawns: [
    { x: -4, z: G_SOUTH_Z + 2.5, heading: -Math.PI / 2 },
    { x: -4, z: G_SOUTH_Z - 2.5, heading: -Math.PI / 2 },
    { x: -8, z: G_SOUTH_Z + 2.5, heading: -Math.PI / 2 },
    { x: -8, z: G_SOUTH_Z - 2.5, heading: -Math.PI / 2 },
    { x: -12, z: G_SOUTH_Z + 2.5, heading: -Math.PI / 2 },
    { x: -12, z: G_SOUTH_Z - 2.5, heading: -Math.PI / 2 },
    { x: -16, z: G_SOUTH_Z + 2.5, heading: -Math.PI / 2 },
    { x: -16, z: G_SOUTH_Z - 2.5, heading: -Math.PI / 2 },
  ],
  route: GRAND_ROUTE,
  pickups: [
    { x: 25, z: G_SOUTH_Z }, // south straight (lupulo)
    { x: G_EAST_X, z: 10 }, // east straight (malta)
    { x: 10, z: G_NORTH_Z }, // north straight (agua)
    { x: G_WEST_X, z: -10 }, // west straight (levadura)
  ],
  chevrons: [
    { x: -45, z: G_SOUTH_Z, angle: -Math.PI / 2 }, // south +x (before CP4 gate)
    { x: G_EAST_X, z: -75, angle: Math.PI }, // east +z
    { x: 75, z: G_NORTH_Z, angle: Math.PI / 2 }, // north -x
    { x: G_WEST_X, z: 35, angle: 0 }, // west -z
    { x: -25, z: 47, angle: Math.PI / 4 }, // S dip approach (-x,-z)
    { x: -80, z: 50, angle: Math.PI / 2 }, // hairpin approach (-x)
  ],
};

/* ------------------------------------------------------------------ */
/* neon-docks: cyberpunk harbour ring (Phase 10)                       */
/* ------------------------------------------------------------------ */

const NEON_ROAD = 14;
const NEON_GAP = NEON_ROAD / 2 + POST_CLEARANCE;

/** Straight centerlines: south z=-60, east x=80, north z=30, west x=-80. */
const N_SOUTH_Z = -60;
const N_EAST_X = 80;
const N_NORTH_Z = 30;
const N_WEST_X = -80;

/**
 * Racing line, closed loop, driven: south (+x) -> east (+z) -> north (-x)
 * with an S dip into the infield -> west (-z) -> close. Starts at (18,-60),
 * ahead of the start/finish line (x = 6).
 */
const NEON_ROUTE: Vec2[] = [
  ...linePoints({ x: 18, z: N_SOUTH_Z }, { x: 60, z: N_SOUTH_Z }, 14),
  // SE corner (r 20): heading +x -> +z.
  ...arcPoints(60, N_SOUTH_Z + 20, 20, -Math.PI / 2, 0, 5).slice(1),
  ...linePoints({ x: N_EAST_X, z: -40 }, { x: N_EAST_X, z: N_NORTH_Z - 20 }, 14),
  // NE corner (r 20): heading +z -> -x.
  ...arcPoints(N_EAST_X - 20, N_NORTH_Z - 20, 20, 0, Math.PI / 2, 5).slice(1),
  ...linePoints({ x: N_EAST_X - 20, z: N_NORTH_Z }, { x: 20, z: N_NORTH_Z }, 10),
  // S dip into the infield (dense samples, opposite-sense curves).
  { x: 12, z: 26 },
  { x: 4, z: 21 },
  { x: -6, z: 19 },
  { x: -16, z: 21 },
  { x: -24, z: 26 },
  { x: -32, z: N_NORTH_Z },
  ...linePoints({ x: -32, z: N_NORTH_Z }, { x: N_WEST_X + 20, z: N_NORTH_Z }, 9),
  // NW corner (r 20): heading -x -> -z.
  ...arcPoints(N_WEST_X + 20, N_NORTH_Z - 20, 20, Math.PI / 2, Math.PI, 5).slice(1),
  ...linePoints({ x: N_WEST_X, z: 10 }, { x: N_WEST_X, z: -40 }, 14),
  // SW closing corner (r 20): heading -z -> +x.
  ...arcPoints(N_WEST_X + 20, N_SOUTH_Z + 20, 20, Math.PI, Math.PI * 1.5, 5).slice(1),
  ...linePoints({ x: -60, z: N_SOUTH_Z }, { x: 15, z: N_SOUTH_Z }, 14),
];

const NEON_GATES: CheckpointGate[] = [
  {
    cp: 0,
    color: 0xff3ea5, // magenta neon
    heading: Math.PI, // driving +z
    center: { x: N_EAST_X, z: -15 },
    span: "x",
    posts: [
      { x: N_EAST_X - NEON_GAP, z: -15 },
      { x: N_EAST_X + NEON_GAP, z: -15 },
    ],
  },
  {
    cp: 1,
    color: 0x38e8ff, // cyan neon
    heading: Math.PI / 2, // driving -x
    center: { x: 50, z: N_NORTH_Z },
    span: "z",
    posts: [
      { x: 50, z: N_NORTH_Z - NEON_GAP },
      { x: 50, z: N_NORTH_Z + NEON_GAP },
    ],
  },
  {
    cp: 2,
    color: 0xb46bff, // violet neon
    heading: 0, // driving -z
    center: { x: N_WEST_X, z: -32 },
    span: "x",
    posts: [
      { x: N_WEST_X - NEON_GAP, z: -32 },
      { x: N_WEST_X + NEON_GAP, z: -32 },
    ],
  },
  {
    cp: 3,
    color: 0xffd23e, // sodium yellow
    heading: -Math.PI / 2, // driving +x
    // Last gate sits BEFORE the arch so the lap completes crossing the arch.
    center: { x: -30, z: N_SOUTH_Z },
    span: "z",
    posts: [
      { x: -30, z: N_SOUTH_Z - NEON_GAP },
      { x: -30, z: N_SOUTH_Z + NEON_GAP },
    ],
  },
];

export const NEON_DOCKS: TrackData = {
  id: "neon-docks",
  theme: {
    floorKey: "tex-floor-neon",
    floorSrc: "/sprites/neon-floor.jpg",
    skyKey: "sky-neon",
    skySrc: "/sprites/neon-sky.jpg",
    floorRepeat: [12, 8],
    ambient: 0x232a44,
    sun: 0x7fe6ff,
    fog: 0x0b0f1c,
    accent: 0xff3ea5,
  },
  bounds: { minX: -96, minZ: -76, maxX: 96, maxZ: 48 },
  roadWidth: NEON_ROAD,
  edgeLines: buildEdgeLines(NEON_ROUTE, NEON_ROAD),
  road: roadFromRoute([...NEON_ROUTE, NEON_ROUTE[0]!], NEON_ROAD),
  // No tight hairpin on this layout: bounds block the truck, so no wall chains.
  walls: [],
  obstacles: [
    { minX: 10, minZ: -20, maxX: 14, maxZ: -16 },
    { minX: -36, minZ: -26, maxX: -32, maxZ: -22 },
    { minX: -12, minZ: -46, maxX: -8, maxZ: -42 },
    { minX: 38, minZ: -20, maxX: 42, maxZ: -16 },
    { minX: -52, minZ: -10, maxX: -48, maxZ: -6 },
  ],
  solids: [
    ...[-1, 1].map((sign) => boxAround(6, N_SOUTH_Z + sign * NEON_GAP, ARCH_POST_SIZE)),
    ...NEON_GATES.flatMap((g) => g.posts.map((p) => boxAround(p.x, p.z, CP_POST_SIZE))),
  ],
  barrels: [
    { x: 6.2, z: -16.6, r: 0.62 },
    { x: 6.2, z: -19.4, r: 0.62 },
    { x: -39.8, z: -25.4, r: 0.62 },
    { x: -39.8, z: -22.6, r: 0.62 },
    { x: -15.8, z: -45.4, r: 0.62 },
    { x: -15.8, z: -42.6, r: 0.62 },
    { x: 34.2, z: -16.6, r: 0.62 },
    { x: 34.2, z: -19.4, r: 0.62 },
    { x: -55.8, z: -7.4, r: 0.62 },
    { x: -55.8, z: -4.6, r: 0.62 },
  ],
  ramps: [
    { x: 45, z: N_SOUTH_Z, halfLen: 3, halfWid: 2.5, dir: "e", height: 2.4 },
    { x: N_EAST_X, z: -28, halfLen: 3, halfWid: 2.5, dir: "s", height: 2.1 },
    { x: 34, z: N_NORTH_Z, halfLen: 3, halfWid: 2.5, dir: "w", height: 2.4 },
    { x: N_WEST_X, z: -16, halfLen: 3, halfWid: 2.5, dir: "n", height: 2.1 },
  ],
  checkpoints: NEON_GATES.map((g) => ({ ...g.center })),
  checkpointGates: NEON_GATES,
  spawn: { x: 0, z: N_SOUTH_Z, heading: -Math.PI / 2 },
  botSpawns: [
    { x: -4, z: N_SOUTH_Z + 2.5, heading: -Math.PI / 2 },
    { x: -4, z: N_SOUTH_Z - 2.5, heading: -Math.PI / 2 },
    { x: -8, z: N_SOUTH_Z + 2.5, heading: -Math.PI / 2 },
    { x: -8, z: N_SOUTH_Z - 2.5, heading: -Math.PI / 2 },
    { x: -12, z: N_SOUTH_Z + 2.5, heading: -Math.PI / 2 },
    { x: -12, z: N_SOUTH_Z - 2.5, heading: -Math.PI / 2 },
    { x: -16, z: N_SOUTH_Z + 2.5, heading: -Math.PI / 2 },
    { x: -16, z: N_SOUTH_Z - 2.5, heading: -Math.PI / 2 },
  ],
  route: NEON_ROUTE,
  pickups: [
    { x: 28, z: N_SOUTH_Z }, // south straight (lupulo)
    { x: N_EAST_X, z: 4 }, // east straight (malta)
    { x: -46, z: N_NORTH_Z }, // north straight B (agua)
    { x: N_WEST_X, z: -2 }, // west straight (levadura)
  ],
  chevrons: [
    { x: -45, z: N_SOUTH_Z, angle: -Math.PI / 2 }, // south +x (before CP4 gate)
    { x: N_EAST_X, z: -34, angle: Math.PI }, // east +z
    { x: 56, z: N_NORTH_Z, angle: Math.PI / 2 }, // north -x
    { x: N_WEST_X, z: 2, angle: 0 }, // west -z
    { x: 14, z: 26, angle: 1.06 }, // S dip approach (+x, +z)
    { x: -24, z: 25, angle: 2.03 }, // S dip exit (-x, +z)
  ],
};

/* ------------------------------------------------------------------ */
/* hops-hills: sunset hop fields with a wide hairpin (Phase 10)        */
/* ------------------------------------------------------------------ */

const HOPS_ROAD = 14;
const HOPS_GAP = HOPS_ROAD / 2 + POST_CLEARANCE;

/** Straight centerlines: south z=-55, east x=75, north z=35, west x=-75. */
const H_SOUTH_Z = -55;
const H_EAST_X = 75;
const H_NORTH_Z = 35;
const H_WEST_X = -75;

/**
 * Racing line, closed loop, driven: south (+x) -> east (+z) -> north (-x)
 * with an S dip -> wide hairpin NW (r 20) -> west (-z) -> close.
 */
const HOPS_ROUTE: Vec2[] = [
  ...linePoints({ x: 18, z: H_SOUTH_Z }, { x: 55, z: H_SOUTH_Z }, 14),
  // SE corner (r 20): heading +x -> +z.
  ...arcPoints(55, H_SOUTH_Z + 20, 20, -Math.PI / 2, 0, 5).slice(1),
  ...linePoints({ x: H_EAST_X, z: -35 }, { x: H_EAST_X, z: H_NORTH_Z - 20 }, 14),
  // NE corner (r 20): heading +z -> -x.
  ...arcPoints(H_EAST_X - 20, H_NORTH_Z - 20, 20, 0, Math.PI / 2, 5).slice(1),
  ...linePoints({ x: 55, z: H_NORTH_Z }, { x: 20, z: H_NORTH_Z }, 10),
  // S dip into the infield.
  { x: 10, z: 31 },
  { x: 0, z: 27 },
  { x: -10, z: 27 },
  { x: -20, z: 32 },
  { x: -26, z: H_NORTH_Z },
  ...linePoints({ x: -26, z: H_NORTH_Z }, { x: H_WEST_X + 20, z: H_NORTH_Z }, 9),
  // Wide hairpin (r 20): heading -x -> -z.
  ...arcPoints(H_WEST_X + 20, H_NORTH_Z - 20, 20, Math.PI / 2, Math.PI, 4).slice(1),
  ...linePoints({ x: H_WEST_X, z: 15 }, { x: H_WEST_X, z: -35 }, 12),
  // SW closing corner (r 20): heading -z -> +x.
  ...arcPoints(H_WEST_X + 20, H_SOUTH_Z + 20, 20, Math.PI, Math.PI * 1.5, 5).slice(1),
  ...linePoints({ x: -55, z: H_SOUTH_Z }, { x: 15, z: H_SOUTH_Z }, 14),
];

/** Hairpin arc points (outer wall chain + barrel line hug the edge). */
const H_HOPS_HAIRPIN = arcPoints(H_WEST_X + 20, H_NORTH_Z - 20, 20, Math.PI / 2, Math.PI, 4);

const HOPS_GATES: CheckpointGate[] = [
  {
    cp: 0,
    color: 0xf5a623, // amber
    heading: Math.PI, // driving +z
    center: { x: H_EAST_X, z: -5 },
    span: "x",
    posts: [
      { x: H_EAST_X - HOPS_GAP, z: -5 },
      { x: H_EAST_X + HOPS_GAP, z: -5 },
    ],
  },
  {
    cp: 1,
    color: 0x9ad14b, // hop green
    heading: Math.PI / 2, // driving -x
    center: { x: 40, z: H_NORTH_Z },
    span: "z",
    posts: [
      { x: 40, z: H_NORTH_Z - HOPS_GAP },
      { x: 40, z: H_NORTH_Z + HOPS_GAP },
    ],
  },
  {
    cp: 2,
    color: 0xd06845, // copper red
    heading: 0, // driving -z
    center: { x: H_WEST_X, z: -8 },
    span: "x",
    posts: [
      { x: H_WEST_X - HOPS_GAP, z: -8 },
      { x: H_WEST_X + HOPS_GAP, z: -8 },
    ],
  },
  {
    cp: 3,
    color: 0x56b8e8, // steel blue
    heading: -Math.PI / 2, // driving +x
    center: { x: -30, z: H_SOUTH_Z },
    span: "z",
    posts: [
      { x: -30, z: H_SOUTH_Z - HOPS_GAP },
      { x: -30, z: H_SOUTH_Z + HOPS_GAP },
    ],
  },
];

export const HOPS_HILLS: TrackData = {
  id: "hops-hills",
  theme: {
    floorKey: "tex-floor-hops",
    floorSrc: "/sprites/hops-floor.jpg",
    skyKey: "sky-hops",
    skySrc: "/sprites/hops-sky.jpg",
    floorRepeat: [9, 7],
    ambient: 0x5a4630,
    sun: 0xffb066,
    fog: 0x3a2a18,
    accent: 0x9ad14b,
  },
  bounds: { minX: -90, minZ: -72, maxX: 90, maxZ: 50 },
  roadWidth: HOPS_ROAD,
  edgeLines: buildEdgeLines(HOPS_ROUTE, HOPS_ROAD),
  // Decorative hop-vine rows: 3D boxes running along z, evenly spaced in x.
  // The floor texture no longer paints rows: every visible row of the field
  // is one of these boxes (hop foliage, passable with heavy slowdown, see
  // ROW_SPEED_KEEP in stepTruck), kept clear of every road strip and the dip.
  rows: [-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50].map((x) => ({
    minX: x - 1.1,
    minZ: -44,
    maxX: x + 1.1,
    maxZ: 18,
  })),
  road: roadFromRoute([...HOPS_ROUTE, HOPS_ROUTE[0]!], HOPS_ROAD),
  // Wall hugs the OUTER edge of the wide hairpin only (inner walls trap bots).
  walls: [...wallChain(H_HOPS_HAIRPIN, HOPS_ROAD / 2 + 1.6, 2.6, 1)],
  obstacles: [
    { minX: 10, minZ: -24, maxX: 14, maxZ: -20 },
    { minX: -36, minZ: -14, maxX: -32, maxZ: -10 },
    { minX: 34, minZ: -8, maxX: 38, maxZ: -4 },
    { minX: -12, minZ: -38, maxX: -8, maxZ: -34 },
  ],
  solids: [
    ...[-1, 1].map((sign) => boxAround(6, H_SOUTH_Z + sign * HOPS_GAP, ARCH_POST_SIZE)),
    ...HOPS_GATES.flatMap((g) => g.posts.map((p) => boxAround(p.x, p.z, CP_POST_SIZE))),
  ],
  barrels: [
    ...H_HOPS_HAIRPIN.flatMap((p) => {
      const dx = p.x - (H_WEST_X + 20);
      const dz = p.z - (H_NORTH_Z - 20);
      const len = Math.hypot(dx, dz) || 1;
      const off = HOPS_ROAD / 2 + 2.4;
      return [{ x: p.x + (dx / len) * off, z: p.z + (dz / len) * off, r: 0.62 }];
    }),
    { x: 6.2, z: -23.4, r: 0.62 },
    { x: 6.2, z: -20.6, r: 0.62 },
    { x: -39.8, z: -13.4, r: 0.62 },
    { x: -39.8, z: -10.6, r: 0.62 },
    { x: 30.2, z: -7.4, r: 0.62 },
    { x: 30.2, z: -4.6, r: 0.62 },
    { x: -15.8, z: -37.4, r: 0.62 },
    { x: -15.8, z: -34.6, r: 0.62 },
  ],
  ramps: [
    { x: 40, z: H_SOUTH_Z, halfLen: 3, halfWid: 2.5, dir: "e", height: 2.4 },
    { x: H_EAST_X, z: -22, halfLen: 3, halfWid: 2.5, dir: "s", height: 2.1 },
    { x: -42, z: H_NORTH_Z, halfLen: 3, halfWid: 2.5, dir: "w", height: 2.4 },
    { x: H_WEST_X, z: -22, halfLen: 3, halfWid: 2.5, dir: "n", height: 2.1 },
  ],
  checkpoints: HOPS_GATES.map((g) => ({ ...g.center })),
  checkpointGates: HOPS_GATES,
  spawn: { x: 0, z: H_SOUTH_Z, heading: -Math.PI / 2 },
  botSpawns: [
    { x: -4, z: H_SOUTH_Z + 2.5, heading: -Math.PI / 2 },
    { x: -4, z: H_SOUTH_Z - 2.5, heading: -Math.PI / 2 },
    { x: -8, z: H_SOUTH_Z + 2.5, heading: -Math.PI / 2 },
    { x: -8, z: H_SOUTH_Z - 2.5, heading: -Math.PI / 2 },
    { x: -12, z: H_SOUTH_Z + 2.5, heading: -Math.PI / 2 },
    { x: -12, z: H_SOUTH_Z - 2.5, heading: -Math.PI / 2 },
    { x: -16, z: H_SOUTH_Z + 2.5, heading: -Math.PI / 2 },
    { x: -16, z: H_SOUTH_Z - 2.5, heading: -Math.PI / 2 },
  ],
  route: HOPS_ROUTE,
  pickups: [
    { x: 30, z: H_SOUTH_Z }, // south straight (lupulo)
    { x: H_EAST_X, z: 8 }, // east straight (malta)
    { x: -32, z: H_NORTH_Z }, // north straight B (agua)
    { x: H_WEST_X, z: 4 }, // west straight (levadura)
  ],
  chevrons: [
    { x: -40, z: H_SOUTH_Z, angle: -Math.PI / 2 }, // south +x (before CP4 gate)
    { x: H_EAST_X, z: -30, angle: Math.PI }, // east +z
    { x: 50, z: H_NORTH_Z, angle: Math.PI / 2 }, // north -x
    { x: H_WEST_X, z: 10, angle: 0 }, // west -z
    { x: 16, z: 33, angle: 1.19 }, // S dip approach (+x, +z)
    { x: -23, z: 32, angle: 2.03 }, // S dip exit (-x, +z)
    { x: -50, z: H_NORTH_Z, angle: Math.PI / 2 }, // hairpin approach (-x)
  ],
};

/** Track ids accepted by the UI/query params (zod stays lenient with fallback). */
export const TRACK_IDS = ["grand-circuit", "neon-docks", "hops-hills", "brewery-yard"] as const;
export type TrackId = (typeof TRACK_IDS)[number];
export const DEFAULT_TRACK: TrackId = "grand-circuit";
/** Tracks offered to the host when creating a room (brewery-yard is QA only). */
export const SELECTABLE_TRACK_IDS = ["grand-circuit", "neon-docks", "hops-hills"] as const;
/** Human-readable names for HUD, minimap and room labels. */
export const TRACK_NAMES: Record<TrackId, string> = {
  "grand-circuit": "Grand Circuit",
  "neon-docks": "Neon Docks",
  "hops-hills": "Hops Hills",
  "brewery-yard": "Brewery Yard",
};

/**
 * Returns true when `id` is one of the known track ids.
 *
 * @example
 * isTrackId("neon-docks"); // true
 * isTrackId("nope"); // false
 */
export function isTrackId(id: unknown): id is TrackId {
  return typeof id === "string" && (TRACK_IDS as readonly string[]).includes(id);
}

/**
 * Returns the track by id, falling back to the default when unknown.
 *
 * @example
 * getTrack("brewery-yard").id; // "brewery-yard"
 * getTrack("neon-docks").id; // "neon-docks"
 * getTrack("nope").id; // "grand-circuit"
 */
export function getTrack(id?: string): TrackData {
  switch (id) {
    case "brewery-yard":
      return BREWERY_YARD;
    case "neon-docks":
      return NEON_DOCKS;
    case "hops-hills":
      return HOPS_HILLS;
    default:
      return GRAND_CIRCUIT;
  }
}

/* ------------------------------------------------------------------ */
/* Collision helpers (unchanged API)                                   */
/* ------------------------------------------------------------------ */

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
