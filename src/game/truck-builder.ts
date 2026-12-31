import type Phaser from "phaser";

/** Result of building a truck: the container plus its rolling wheels. */
export interface TruckMesh {
  container: Phaser.GameObjects.Mesh3D;
  wheels: Phaser.GameObjects.Mesh3D[];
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
  return { container, wheels };
}
