import type Phaser from "phaser";

/** Result of building a truck: the container plus its rolling wheels. */
export interface TruckMesh {
  container: Phaser.GameObjects.Mesh3D;
  wheels: Phaser.GameObjects.Mesh3D[];
  /** Leaf meshes with their original tint (needed because setTint is per-mesh). */
  parts: Array<{ mesh: Phaser.GameObjects.Mesh3D; baseTint: number }>;
}

/**
 * Recursively collects leaf meshes (those with geometry) under a container.
 */
function collectLeafMeshes(m: Phaser.GameObjects.Mesh3D, out: Phaser.GameObjects.Mesh3D[]): void {
  if (m.children.length === 0) {
    out.push(m);
    return;
  }
  for (const child of m.children) collectLeafMeshes(child, out);
}

/**
 * Tints every part of a truck (multiplying each part's original tint) or
 * restores its original colors when `tint` is null.
 * Phaser World3D `setTint` only affects one mesh, not a container's children.
 *
 * @example
 * tintTruck(truck, 0xffb020); // amber stun tint
 * tintTruck(truck, null); // restore normal colors
 */
export function tintTruck(truck: TruckMesh, tint: number | null): void {
  for (const part of truck.parts) {
    if (tint === null) {
      part.mesh.setTint(part.baseTint);
      continue;
    }
    const r = (((part.baseTint >> 16) & 0xff) * ((tint >> 16) & 0xff)) >> 8;
    const g = (((part.baseTint >> 8) & 0xff) * ((tint >> 8) & 0xff)) >> 8;
    const b = ((part.baseTint & 0xff) * (tint & 0xff)) >> 8;
    part.mesh.setTint((r << 16) | (g << 8) | b);
  }
}

/**
 * Fades every part of a truck (e.g. disconnected remote players), since
 * container alpha does not propagate to child meshes in World3D.
 *
 * @example
 * fadeTruck(truck, 0.35);
 */
export function fadeTruck(truck: TruckMesh, alpha: number): void {
  for (const part of truck.parts) {
    part.mesh.setAlpha(alpha);
    part.mesh.setTransparent(alpha < 0.999);
  }
}

/**
 * Builds the beer delivery truck (chassis, textured cab, windshield, oak
 * barrel and 4 rolling wheels) as a Mesh3D container on the given World3D.
 * The cab wears the painted-metal texture; the barrel uses oak staves.
 *
 * @example
 * const truck = buildTruck(world, 0, 0, 0, 0xd8b24a);
 */
export function buildTruck(
  world: Phaser.GameObjects.World3D,
  x: number,
  z: number,
  heading: number,
  cabColor = 0xffffff,
): TruckMesh {
  const container = world.addContainer(x, 0, z);
  container.add([
    // Chassis: dark painted steel.
    world.addBox(0, 0.5, 0, 1.8, 0.4, 3.6).setTint(0x5a5a66),
    // Cab: textured painted metal (golden-yellow fleet paint).
    world.addBox(0, 1.15, -1.1, 1.7, 1.2, 1.4).setTexture("tex-cab").setTint(cabColor),
    // Cab roof (slightly darker cap).
    world.addBox(0, 1.78, -1.1, 1.75, 0.08, 1.45).setTint(0x2a2a30),
    // Windshield: dark glass with a lighter reflection band.
    world.addBox(0, 1.4, -1.82, 1.5, 0.55, 0.06).setTint(0x1c2e3a),
    world.addBox(0, 1.5, -1.83, 1.2, 0.18, 0.04).setTint(0x9ad0e8),
    // Side mirrors.
    world.addBox(-0.95, 1.45, -1.5, 0.1, 0.18, 0.22).setTint(0x2a2a30),
    world.addBox(0.95, 1.45, -1.5, 0.1, 0.18, 0.22).setTint(0x2a2a30),
    // Beer barrel on the back: oak staves with hoops (lathe profile as cylinder).
    world.addCylinder(0, 1.05, 0.9, 0.55, 1.2, "tex-oak", undefined, 14).setTint(0xcfa05a),
    // Barrel top cap.
    world.addCylinder(0, 1.68, 0.9, 0.45, 0.06, undefined, undefined, 14).setTint(0x8a9bb0),
  ]);

  // Bumpers + lights.
  container.add([
    world.addBox(0, 0.35, -1.85, 1.7, 0.22, 0.12).setTint(0x8a9bb0),
    world.addBox(0, 0.35, 1.85, 1.7, 0.22, 0.12).setTint(0x8a9bb0),
  ]);
  // Headlights (front) and taillights (rear).
  container.add([
    world.addBox(-0.6, 0.75, -1.87, 0.24, 0.16, 0.05).setTint(0xfff3c4).setLighting(false),
    world.addBox(0.6, 0.75, -1.87, 0.24, 0.16, 0.05).setTint(0xfff3c4).setLighting(false),
    world.addBox(-0.6, 0.75, 1.87, 0.24, 0.14, 0.05).setTint(0xd04545).setLighting(false),
    world.addBox(0.6, 0.75, 1.87, 0.24, 0.14, 0.05).setTint(0xd04545).setLighting(false),
  ]);

  // Wheels: cylinders rolled on their side, in rolling containers.
  const wheels: Phaser.GameObjects.Mesh3D[] = [];
  const spots: Array<[number, number]> = [
    [-0.95, -1.2],
    [0.95, -1.2],
    [-0.95, 1.2],
    [0.95, 1.2],
  ];
  for (const [wx, wz] of spots) {
    const wheel = world.addContainer(wx, 0.35, wz);
    wheel.add(
      world
        .addCylinder(0, 0, 0, 0.35, 0.28, undefined, undefined, 14)
        .setRotation(0, 0, Math.PI / 2)
        .setTint(0x1a1a1a),
    );
    // Hubcap.
    wheel.add(
      world
        .addCylinder(0, -0.15, 0, 0.12, 0.29, undefined, undefined, 10)
        .setRotation(0, 0, Math.PI / 2)
        .setTint(0x8a9bb0),
    );
    container.add(wheel);
    wheels.push(wheel);
  }

  container.rotationY = heading;
  const leaves: Phaser.GameObjects.Mesh3D[] = [];
  collectLeafMeshes(container, leaves);
  const parts = leaves.map((m) => ({ mesh: m, baseTint: m.tint }));
  return { container, wheels, parts };
}
