import type Phaser from "phaser";

import { VEHICLES, type VehicleId } from "./vehicles";

/** Result of building a vehicle: the container plus its rolling wheels. */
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
 * Tints every part of a vehicle (multiplying each part's original tint) or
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
 * Fades every part of a vehicle (e.g. disconnected remote players), since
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

/** Adds 4 rolling wheels at the given spots (radius kept constant per ride). */
function addWheels(
  world: Phaser.GameObjects.World3D,
  container: Phaser.GameObjects.Mesh3D,
  spots: Array<[number, number]>,
  radius = 0.35,
  width = 0.28,
): Phaser.GameObjects.Mesh3D[] {
  const wheels: Phaser.GameObjects.Mesh3D[] = [];
  for (const [wx, wz] of spots) {
    const wheel = world.addContainer(wx, radius, wz);
    wheel.add(
      world
        .addCylinder(0, 0, 0, radius, width, undefined, undefined, 14)
        .setRotation(0, 0, Math.PI / 2)
        .setTint(0x1a1a1a),
    );
    wheel.add(
      world
        .addCylinder(0, -radius * 0.42, 0, radius * 0.34, width + 0.01, undefined, undefined, 10)
        .setRotation(0, 0, Math.PI / 2)
        .setTint(0x8a9bb0),
    );
    container.add(wheel);
    wheels.push(wheel);
  }
  return wheels;
}

/** Lights: white pair at the front, red pair at the rear (local z axis). */
function addLights(
  world: Phaser.GameObjects.World3D,
  container: Phaser.GameObjects.Mesh3D,
  frontZ: number,
  rearZ: number,
  halfW: number,
  y: number,
): void {
  container.add([
    world.addBox(-halfW, y, frontZ, 0.24, 0.16, 0.05).setTint(0xfff3c4).setLighting(false),
    world.addBox(halfW, y, frontZ, 0.24, 0.16, 0.05).setTint(0xfff3c4).setLighting(false),
    world.addBox(-halfW, y, rearZ, 0.24, 0.14, 0.05).setTint(0xd04545).setLighting(false),
    world.addBox(halfW, y, rearZ, 0.24, 0.14, 0.05).setTint(0xd04545).setLighting(false),
  ]);
}

/** The classic beer delivery truck (chassis, painted cab, oak barrel). */
function buildClassicTruck(world: Phaser.GameObjects.World3D, cabColor: number) {
  const container = world.addContainer(0, 0, 0);
  container.add([
    world.addBox(0, 0.5, 0, 1.8, 0.4, 3.6).setTint(0x5a5a66),
    world.addBox(0, 1.15, -1.1, 1.7, 1.2, 1.4).setTexture("tex-cab").setTint(cabColor),
    world.addBox(0, 1.78, -1.1, 1.75, 0.08, 1.45).setTint(0x2a2a30),
    world.addBox(0, 1.4, -1.82, 1.5, 0.55, 0.06).setTint(0x1c2e3a),
    world.addBox(0, 1.5, -1.83, 1.2, 0.18, 0.04).setTint(0x9ad0e8),
    world.addBox(-0.95, 1.45, -1.5, 0.1, 0.18, 0.22).setTint(0x2a2a30),
    world.addBox(0.95, 1.45, -1.5, 0.1, 0.18, 0.22).setTint(0x2a2a30),
    world.addCylinder(0, 1.05, 0.9, 0.55, 1.2, "tex-oak", undefined, 14).setTint(0xcfa05a),
    world.addCylinder(0, 1.68, 0.9, 0.45, 0.06, undefined, undefined, 14).setTint(0x8a9bb0),
    world.addBox(0, 0.35, -1.85, 1.7, 0.22, 0.12).setTint(0x8a9bb0),
    world.addBox(0, 0.35, 1.85, 1.7, 0.22, 0.12).setTint(0x8a9bb0),
  ]);
  addLights(world, container, -1.87, 1.87, 0.6, 0.75);
  const wheels = addWheels(world, container, [
    [-0.95, -1.2],
    [0.95, -1.2],
    [-0.95, 1.2],
    [0.95, 1.2],
  ]);
  return { container, wheels };
}

/** Beer car: low pickup with a copper brewing tank on the flatbed. */
function buildBeerCar(world: Phaser.GameObjects.World3D) {
  const container = world.addContainer(0, 0, 0);
  container.add([
    world.addBox(0, 0.45, 0, 1.7, 0.35, 3.4).setTint(0x5a5a66),
    // Cab: lower and further forward than the truck's.
    world.addBox(0, 1.0, -1.15, 1.6, 1.0, 1.2).setTexture("tex-cab").setTint(0xc0c8d4),
    world.addBox(0, 1.53, -1.15, 1.65, 0.07, 1.25).setTint(0x2a2a30),
    world.addBox(0, 1.15, -1.78, 1.4, 0.45, 0.06).setTint(0x1c2e3a),
    // Flatbed walls.
    world.addBox(-0.8, 0.75, 0.7, 0.1, 0.5, 1.9).setTint(0x6a5a3a),
    world.addBox(0.8, 0.75, 0.7, 0.1, 0.5, 1.9).setTint(0x6a5a3a),
    world.addBox(0, 0.75, 1.62, 1.7, 0.5, 0.1).setTint(0x6a5a3a),
    // Copper brewing tank lying along the flatbed.
    world
      .addCylinder(0, 1.0, 0.7, 0.42, 1.9, undefined, undefined, 14)
      .setRotation(Math.PI / 2, 0, 0)
      .setTint(0xc07a45),
    // Tank caps.
    world.addCylinder(0, 1.0, -0.28, 0.46, 0.08, undefined, undefined, 14).setTint(0x8a5a35),
    world.addCylinder(0, 1.0, 1.68, 0.46, 0.08, undefined, undefined, 14).setTint(0x8a5a35),
    world.addBox(0, 0.32, -1.75, 1.6, 0.2, 0.12).setTint(0x8a9bb0),
    world.addBox(0, 0.32, 1.72, 1.6, 0.2, 0.12).setTint(0x8a9bb0),
  ]);
  addLights(world, container, -1.79, 1.76, 0.55, 0.7);
  const wheels = addWheels(world, container, [
    [-0.88, -1.15],
    [0.88, -1.15],
    [-0.88, 1.15],
    [0.88, 1.15],
  ]);
  return { container, wheels };
}

/** Barrel kart: an oak barrel riding on a low kart frame. */
function buildBarrelKart(world: Phaser.GameObjects.World3D) {
  const container = world.addContainer(0, 0, 0);
  container.add([
    // Low frame.
    world.addBox(0, 0.32, 0, 1.1, 0.22, 2.6).setTint(0x5a5a66),
    // The barrel IS the cockpit: oak staves lying along z.
    world
      .addCylinder(0, 0.85, 0.15, 0.6, 1.9, "tex-oak", undefined, 14)
      .setRotation(Math.PI / 2, 0, 0)
      .setTint(0xcfa05a),
    // Openings cut illusion: dark front/rear caps with amber rim.
    world.addCylinder(0, 0.85, -0.83, 0.5, 0.06, undefined, undefined, 14).setTint(0x2a2118),
    world.addCylinder(0, 0.85, 1.13, 0.5, 0.06, undefined, undefined, 14).setTint(0x2a2118),
    // Steering column + wheel.
    world.addBox(0, 0.85, -1.15, 0.12, 0.55, 0.12).setTint(0x2a2a30),
    world
      .addCylinder(0, 1.08, -1.2, 0.24, 0.06, undefined, undefined, 12)
      .setRotation(Math.PI / 2.6, 0, 0)
      .setTint(0x1a1a1a),
    // Bumpers.
    world.addBox(0, 0.3, -1.38, 1.0, 0.16, 0.1).setTint(0x8a9bb0),
    world.addBox(0, 0.3, 1.38, 1.0, 0.16, 0.1).setTint(0x8a9bb0),
  ]);
  addLights(world, container, -1.41, 1.41, 0.38, 0.45);
  const wheels = addWheels(
    world,
    container,
    [
      [-0.72, -0.95],
      [0.72, -0.95],
      [-0.72, 1.0],
      [0.72, 1.0],
    ],
    0.3,
    0.24,
  );
  return { container, wheels };
}

/** Delivery van: boxy and heavy, crate-textured cargo box. */
function buildDeliveryVan(world: Phaser.GameObjects.World3D) {
  const container = world.addContainer(0, 0, 0);
  container.add([
    world.addBox(0, 0.5, 0, 1.9, 0.4, 3.8).setTint(0x5a5a66),
    // Van body: tall cargo box with the wooden crate texture.
    world.addBox(0, 1.35, 0.55, 1.9, 1.6, 2.5).setTexture("tex-crate").setTint(0xd8c8a8),
    // Cab in front of the box.
    world.addBox(0, 1.05, -1.35, 1.85, 1.1, 1.1).setTexture("tex-cab").setTint(0xd8c8a8),
    world.addBox(0, 1.63, -1.35, 1.9, 0.08, 1.15).setTint(0x2a2a30),
    world.addBox(0, 1.2, -1.93, 1.6, 0.5, 0.06).setTint(0x1c2e3a),
    world.addBox(0, 1.32, -1.94, 1.3, 0.16, 0.04).setTint(0x9ad0e8),
    world.addBox(0, 0.32, -1.95, 1.85, 0.2, 0.12).setTint(0x8a9bb0),
    world.addBox(0, 0.32, 1.95, 1.85, 0.2, 0.12).setTint(0x8a9bb0),
  ]);
  addLights(world, container, -1.97, 1.97, 0.62, 0.72);
  const wheels = addWheels(world, container, [
    [-0.95, -1.3],
    [0.95, -1.3],
    [-0.95, 1.3],
    [0.95, 1.3],
  ]);
  return { container, wheels };
}

/** Delivery moto: narrow bike with a crate box on the back. */
function buildDeliveryMoto(world: Phaser.GameObjects.World3D) {
  const container = world.addContainer(0, 0, 0);
  container.add([
    // Frame: slim spine.
    world.addBox(0, 0.55, -0.2, 0.34, 0.22, 2.1).setTint(0xb0483a),
    // Seat.
    world.addBox(0, 0.78, 0.35, 0.4, 0.12, 0.8).setTint(0x2a2a30),
    // Handlebar.
    world.addBox(0, 0.95, -0.85, 0.72, 0.07, 0.07).setTint(0x2a2a30),
    world.addBox(0, 0.85, -0.88, 0.1, 0.3, 0.1).setTint(0x2a2a30),
    // Front fork.
    world.addBox(0, 0.55, -0.95, 0.1, 0.5, 0.1).setTint(0x5a5a66),
    // Delivery crate on the back.
    world.addBox(0, 1.05, 0.95, 0.72, 0.6, 0.72).setTexture("tex-crate").setTint(0xd8c8a8),
    // Fender over the rear wheel.
    world.addBox(0, 0.62, 1.05, 0.4, 0.08, 0.7).setTint(0xb0483a),
  ]);
  addLights(world, container, -1.22, 1.28, 0.16, 0.7);
  // Two centered wheels (front + rear), slightly slimmer.
  const wheels = addWheels(
    world,
    container,
    [
      [0, -1.05],
      [0, 1.1],
    ],
    0.33,
    0.2,
  );
  return { container, wheels };
}

/**
 * Builds any of the five rides as a Mesh3D container on the given World3D.
 * Visual sizes vary per ride but the shared collision radius (TRUCK_RADIUS)
 * is untouched, so physics stays identical across vehicles.
 *
 * @example
 * const truck = buildVehicle(world, 0, 0, 0, "truck");
 * const kart = buildVehicle(world, 4, 0, 0, "barrel-kart", 0xd8b24a);
 */
export function buildVehicle(
  world: Phaser.GameObjects.World3D,
  x: number,
  z: number,
  heading: number,
  vehicleId: VehicleId = "truck",
  cabColor = 0xffffff,
): TruckMesh {
  let built: { container: Phaser.GameObjects.Mesh3D; wheels: Phaser.GameObjects.Mesh3D[] };
  switch (vehicleId) {
    case "beer-car":
      built = buildBeerCar(world);
      break;
    case "barrel-kart":
      built = buildBarrelKart(world);
      break;
    case "delivery-van":
      built = buildDeliveryVan(world);
      break;
    case "delivery-moto":
      built = buildDeliveryMoto(world);
      break;
    default:
      built = buildClassicTruck(world, cabColor);
  }
  built.container.x = x;
  built.container.z = z;
  built.container.rotationY = heading;
  const leaves: Phaser.GameObjects.Mesh3D[] = [];
  collectLeafMeshes(built.container, leaves);
  const parts = leaves.map((m) => ({ mesh: m, baseTint: m.tint }));
  return { container: built.container, wheels: built.wheels, parts };
}

/**
 * Back-compat alias: builds the classic beer delivery truck.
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
  return buildVehicle(world, x, z, heading, "truck", cabColor);
}

/** Ensures the vehicles registry stays the source of truth for names. */
export const VEHICLE_COUNT = Object.keys(VEHICLES).length;
