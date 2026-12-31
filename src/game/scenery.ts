import type Phaser from "phaser";

import type { TrackData } from "./track";

/** Floodlight towers around the circuit with warm point lights. */
export function buildLightTowers(world: Phaser.GameObjects.World3D, track: TrackData): void {
  const b = track.bounds;
  const spots: Array<[number, number]> = [
    [b.minX - 9, b.minZ - 9],
    [b.maxX + 9, b.minZ - 9],
    [b.minX - 9, b.maxZ + 9],
    [b.maxX + 9, b.maxZ + 9],
  ];
  for (const [x, z] of spots) {
    // Mast.
    world.addBox(x, 4, z, 0.4, 8, 0.4).setTint(0x3a3a40).setCastShadow(true);
    // Head: two lamps facing the track.
    world.addBox(x, 8.4, z, 1.2, 0.5, 0.5).setTint(0x2a2a30);
    world
      .addBox(x, 8.3, z + 0.3, 1, 0.35, 0.08)
      .setTint(0xfff0c8)
      .setLighting(false)
      .setGlow(0.8);
    world.addLight(x, 8.2, z, 30, 0xffd9a0, 0.55);
  }
}

/** Corner flag bunting along the walls (small colored quads). */
export function buildBunting(world: Phaser.GameObjects.World3D, track: TrackData): void {
  const colors = [0xf5a623, 0x7aba6a, 0xd06845, 0xf5f1e8];
  const b = track.bounds;
  const step = 12;
  // Along north and south walls, poles OUTSIDE the drivable bounds so no
  // decorative pole can ever touch a truck (all props inside stop the truck).
  for (let x = b.minX + 6; x < b.maxX - 4; x += step) {
    for (const z of [b.minZ - 0.6, b.maxZ + 0.6]) {
      const flag = world.addQuad(x, 3.4, z, 1.4, 0.9, undefined, undefined);
      const ci = ((Math.round(x / step) % colors.length) + colors.length) % colors.length;
      flag.setTint(colors[ci] ?? 0xf5a623);
      flag.setDoubleSided();
      flag.setLighting(false);
      // Pole outside the walls (z = ±55.6, bounds are ±55).
      world.addBox(x, 1.7, z, 0.08, 3.4, 0.08).setTint(0x8a9bb0);
    }
  }
}

/**
 * Stacked beer crates contained strictly inside the solid AABB `o` so what
 * you see is exactly what blocks the truck (no rotated corners sticking out).
 *
 * @example
 * buildCrateStack(world, { minX: 51, minZ: 22, maxX: 55, maxZ: 26 });
 */
export function buildCrateStack(
  world: Phaser.GameObjects.World3D,
  o: { minX: number; minZ: number; maxX: number; maxZ: number },
): void {
  const w = o.maxX - o.minX;
  const d = o.maxZ - o.minZ;
  const cx = (o.minX + o.maxX) / 2;
  const cz = (o.minZ + o.maxZ) / 2;
  const h0 = Math.min(w, d) * 0.55;
  // Base row: two crates side by side filling the exact AABB footprint.
  const baseA = world.addBox(cx, h0 / 2, o.minZ + d / 4, w, h0, d / 2);
  const baseB = world.addBox(cx, h0 / 2, o.minZ + (3 * d) / 4, w, h0, d / 2);
  baseA.setTexture("tex-crate").setCastShadow(true);
  baseB.setTexture("tex-crate").setCastShadow(true);
  // Upper crate: smaller, unrotated, centered well inside the footprint.
  const w1 = w * 0.62;
  const d1 = d * 0.62;
  const h1 = h0 * 0.85;
  world
    .addBox(cx, h0 + h1 / 2, cz, w1, h1, d1)
    .setTexture("tex-crate")
    .setCastShadow(true);
  // Small keg on top, also strictly inside the AABB footprint.
  const kr = Math.min(w, d) * 0.16;
  const kh = kr * 2.2;
  world
    .addCylinder(cx, h0 + h1 + kh / 2, cz, kr, kh, "tex-oak", undefined, 12)
    .setTint(0xcfa05a)
    .setCastShadow(true);
}
