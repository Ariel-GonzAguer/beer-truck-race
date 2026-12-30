import type Phaser from "phaser";

/** Result of building a truck: the container plus its rolling wheels. */
export interface TruckMesh {
  container: Phaser.GameObjects.Mesh3D;
  wheels: Phaser.GameObjects.Mesh3D[];
}

/**
 * Builds the beer delivery truck (chassis, cab, windshield, barrel and 4
 * rolling wheels) as a Mesh3D container on the given World3D.
 *
 * @example
 * const truck = buildTruck(world, 0, 0, 0, 0xd8b24a);
 */
export function buildTruck(
  world: Phaser.GameObjects.World3D,
  x: number,
  z: number,
  heading: number,
  cabColor = 0xd8b24a,
): TruckMesh {
  const container = world.addContainer(x, 0, z);
  container.add([
    // Chassis.
    world.addBox(0, 0.5, 0, 1.8, 0.4, 3.6).setTint(0x8a4a2a),
    // Cab (front is negative z).
    world.addBox(0, 1.15, -1.1, 1.7, 1.2, 1.4).setTint(cabColor),
    // Windshield.
    world.addBox(0, 1.4, -1.82, 1.5, 0.55, 0.05).setTint(0x9ad0e8),
    // Beer barrel on the back, standing upright.
    world.addCylinder(0, 1.05, 0.9, 0.55, 1.2, undefined, undefined, 12).setTint(0xb0893a),
  ]);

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
        .addCylinder(0, 0, 0, 0.35, 0.28, undefined, undefined, 12)
        .setRotation(0, 0, Math.PI / 2)
        .setTint(0x232323),
    );
    container.add(wheel);
    wheels.push(wheel);
  }

  container.rotationY = heading;
  return { container, wheels };
}
