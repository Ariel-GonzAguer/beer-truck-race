import type Phaser from "phaser";

import type { TrackData } from "./track";

/** Finish-line arch: two posts OUTSIDE the road + checkered banner spanning it. */
export function buildFinishArch(world: Phaser.GameObjects.World3D, track: TrackData): void {
  const z = track.spawn.z;
  const left = track.bounds.minX + 2.5;
  const right = track.bounds.maxX - 2.5;
  const postH = 6;
  // Posts (steel).
  world
    .addBox(left, postH / 2, z, 0.5, postH, 0.5)
    .setTint(0x8a9bb0)
    .setCastShadow(true);
  world
    .addBox(right, postH / 2, z, 0.5, postH, 0.5)
    .setTint(0x8a9bb0)
    .setCastShadow(true);
  // Banner: checkered slats across the top (alternating light/dark quads).
  const span = right - left;
  const slats = 10;
  const slatW = span / slats;
  for (let i = 0; i < slats; i++) {
    const x = left + slatW * (i + 0.5);
    const light = i % 2 === 0;
    const banner = world.addQuad(x, postH - 0.6, z, slatW, 1.2, undefined, undefined);
    banner.setTint(light ? 0xf5f1e8 : 0x1a1612);
    banner.setDoubleSided();
    banner.setLighting(false);
  }
  // Amber lamps on top of each post.
  const lampL = world.addBox(left, postH + 0.35, z, 0.45, 0.45, 0.45);
  lampL.setTint(0xf5a623).setLighting(false).setGlow(0.6);
  const lampR = world.addBox(right, postH + 0.35, z, 0.45, 0.45, 0.45);
  lampR.setTint(0xf5a623).setLighting(false).setGlow(0.6);
  world.addLight(left, postH + 0.6, z, 8, 0xf5a623, 1.2);
  world.addLight(right, postH + 0.6, z, 8, 0xf5a623, 1.2);
}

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
  // Along north and south walls, inside the track.
  for (let x = b.minX + 6; x < b.maxX - 4; x += step) {
    for (const z of [b.minZ + 1.2, b.maxZ - 1.2]) {
      const flag = world.addQuad(x, 3.4, z, 1.4, 0.9, undefined, undefined);
      flag.setTint(colors[Math.floor(x / step) % colors.length] ?? 0xf5a623);
      flag.setDoubleSided();
      flag.setLighting(false);
      // Pole.
      world.addBox(x, 1.7, z, 0.08, 3.4, 0.08).setTint(0x8a9bb0);
    }
  }
}

/** Stacked beer crates replacing the flat obstacle boxes. */
export function buildCrateStack(
  world: Phaser.GameObjects.World3D,
  o: { minX: number; minZ: number; maxX: number; maxZ: number },
): void {
  const w = o.maxX - o.minX;
  const cx = (o.minX + o.maxX) / 2;
  const cz = (o.minZ + o.maxZ) / 2;
  const crate = (x: number, y: number, z: number, size: number) => {
    const box = world.addBox(x, y + size / 2, z, size, size, size);
    box.setTexture("tex-crate").setCastShadow(true);
    return box;
  };
  // Base row: two full crates.
  crate(cx - w / 4, 0, cz, w);
  crate(cx + w / 4, 0, cz, w);
  // Second row: one centered, slightly rotated.
  const top = crate(cx, w, cz, w);
  top.rotationY = 0.35;
  // Third: small keg on top.
  world.addCylinder(cx, w * 2 + 0.45, cz, 0.45, 0.9, "tex-oak", undefined, 12).setTint(0xcfa05a);
}
