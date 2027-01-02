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

/** Adds rolling wheels at the given spots (radius per ride, physics untouched). */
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
    // Hubcap.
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

/**
 * The classic beer delivery truck (Camión repartidor): two-tone cream/amber
 * cab with an amber hood, cream cargo box over a brown band, and a roof rack
 * with three strapped kegs.
 */
function buildClassicTruck(world: Phaser.GameObjects.World3D, cabColor: number) {
  const container = world.addContainer(0, 0, 0);
  container.add([
    // Chassis: dark painted steel.
    world.addBox(0, 0.5, 0, 1.8, 0.4, 3.6).setTint(0x5a5a66),
    // Hood: amber-brown nose in front of the cab.
    world.addBox(0, 0.85, -1.75, 1.7, 0.75, 0.85).setTexture("tex-cab").setTint(0xb0701e),
    // Cab: two-tone cream/amber painted metal.
    world.addBox(0, 1.2, -1.05, 1.7, 1.15, 1.35).setTexture("tex-cab").setTint(cabColor),
    world.addBox(0, 1.8, -1.05, 1.75, 0.08, 1.4).setTint(0x2a2a30),
    // Windshield + reflection band.
    world.addBox(0, 1.42, -1.76, 1.5, 0.5, 0.06).setTint(0x1c2e3a),
    world.addBox(0, 1.52, -1.77, 1.2, 0.16, 0.04).setTint(0x9ad0e8),
    // Mirrors.
    world.addBox(-0.95, 1.48, -1.45, 0.1, 0.18, 0.22).setTint(0x2a2a30),
    world.addBox(0.95, 1.48, -1.45, 0.1, 0.18, 0.22).setTint(0x2a2a30),
    // Cargo box: cream upper + brown lower band (HOP RUNNER look).
    world.addBox(0, 1.35, 0.95, 1.75, 1.45, 1.65).setTexture("tex-cab").setTint(0xf0e0c0),
    world.addBox(0, 0.78, 0.95, 1.78, 0.55, 1.7).setTint(0xa06828),
    // Roof rack: three small kegs strapped on top of the cab.
    world.addBox(0, 2.0, -1.05, 1.5, 0.08, 0.9).setTint(0x5a5a66),
    world.addCylinder(-0.5, 2.3, -1.05, 0.2, 0.52, undefined, undefined, 12).setTint(0xcfa05a),
    world.addCylinder(0, 2.3, -1.05, 0.2, 0.52, undefined, undefined, 12).setTint(0xcfa05a),
    world.addCylinder(0.5, 2.3, -1.05, 0.2, 0.52, undefined, undefined, 12).setTint(0xcfa05a),
    // Exhaust stack poking past the cargo box.
    world.addCylinder(0.75, 1.1, 1.7, 0.07, 1.3, undefined, undefined, 10).setTint(0x8a9bb0),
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

/**
 * Beer car (Carro con temática cervecera): golden GT with dark greenhouse,
 * side skirts, front splitter and a beer barrel mounted on the rear wing.
 */
function buildBeerCar(world: Phaser.GameObjects.World3D) {
  const container = world.addContainer(0, 0, 0);
  container.add([
    // Low wedge body: golden livery.
    world.addBox(0, 0.55, 0, 1.9, 0.5, 3.8).setTexture("tex-cab").setTint(0xd8a839),
    // Nose: slightly lower wedge tip.
    world.addBox(0, 0.42, -1.95, 1.8, 0.28, 0.5).setTint(0xc08f2c),
    // Cabin: dark greenhouse with golden roof.
    world.addBox(0, 1.05, 0.15, 1.5, 0.55, 1.6).setTint(0x1c2e3a),
    world.addBox(0, 1.36, 0.2, 1.55, 0.09, 1.5).setTint(0xd8a839),
    // Side skirts.
    world.addBox(-0.92, 0.32, 0, 0.1, 0.25, 3.2).setTint(0x8f6c1e),
    world.addBox(0.92, 0.32, 0, 0.1, 0.25, 3.2).setTint(0x8f6c1e),
    // Front splitter.
    world.addBox(0, 0.3, -1.95, 1.9, 0.14, 0.55).setTint(0x1c1c24),
    // Rear wing: supports + golden plane + beer barrel mounted on it.
    world.addBox(-0.7, 1.1, 1.75, 0.12, 0.5, 0.14).setTint(0x1c1c24),
    world.addBox(0.7, 1.1, 1.75, 0.12, 0.5, 0.14).setTint(0x1c1c24),
    world.addBox(0, 1.4, 1.8, 1.9, 0.1, 0.55).setTint(0xd8a839),
    world.addCylinder(0, 1.78, 1.8, 0.3, 0.6, "tex-oak", undefined, 14).setTint(0xcfa05a),
  ]);
  addLights(world, container, -1.98, 1.98, 0.62, 0.55);
  const wheels = addWheels(world, container, [
    [-0.92, -1.25],
    [0.92, -1.25],
    [-0.92, 1.25],
    [0.92, 1.25],
  ]);
  return { container, wheels };
}

/**
 * Keg rod (Carro Keg): a huge brushed-metal keg as the cockpit on a hot-rod
 * frame, with exposed engine, radiator grille, gold front wing and side
 * exhaust pipes.
 */
function buildBarrelKart(world: Phaser.GameObjects.World3D) {
  const container = world.addContainer(0, 0, 0);
  container.add([
    // Low hot-rod frame.
    world.addBox(0, 0.35, 0, 1.2, 0.24, 2.8).setTint(0x5a5a66),
    // THE keg: big brushed-metal cylinder as the cockpit.
    world
      .addCylinder(0, 1.0, 0.3, 0.72, 2.1, undefined, undefined, 16)
      .setRotation(Math.PI / 2, 0, 0)
      .setTint(0xb8bec8),
    // Keg hoops (darker bands).
    world
      .addCylinder(0, 1.0, -0.35, 0.75, 0.1, undefined, undefined, 16)
      .setRotation(Math.PI / 2, 0, 0)
      .setTint(0x7d838e),
    world
      .addCylinder(0, 1.0, 0.95, 0.75, 0.1, undefined, undefined, 16)
      .setRotation(Math.PI / 2, 0, 0)
      .setTint(0x7d838e),
    // Open cockpit rim facing forward.
    world.addCylinder(0, 1.0, -0.78, 0.6, 0.07, undefined, undefined, 16).setTint(0x2a2118),
    // Exposed engine block behind the front axle.
    world.addBox(0, 0.72, -0.95, 0.7, 0.45, 0.55).setTint(0x3a3a44),
    world.addBox(-0.18, 1.02, -0.95, 0.14, 0.22, 0.3).setTint(0xd04545),
    world.addBox(0.18, 1.02, -0.95, 0.14, 0.22, 0.3).setTint(0xd04545),
    // Vertical radiator grille at the nose.
    world.addBox(0, 0.72, -1.42, 1.15, 0.85, 0.16).setTint(0x8a9bb0),
    // Gold front wing + supports.
    world.addBox(0, 0.32, -1.8, 1.7, 0.1, 0.5).setTint(0xd8a839),
    world.addBox(-0.65, 0.2, -1.78, 0.1, 0.22, 0.3).setTint(0xd8a839),
    world.addBox(0.65, 0.2, -1.78, 0.1, 0.22, 0.3).setTint(0xd8a839),
    // Side exhaust pipes.
    world
      .addCylinder(-0.62, 0.55, 0.5, 0.08, 1.1, undefined, undefined, 10)
      .setRotation(Math.PI / 2, 0, 0)
      .setTint(0xc07a45),
    world
      .addCylinder(0.62, 0.55, 0.5, 0.08, 1.1, undefined, undefined, 10)
      .setRotation(Math.PI / 2, 0, 0)
      .setTint(0xc07a45),
  ]);
  addLights(world, container, -1.48, 1.45, 0.4, 0.5);
  const wheels = addWheels(
    world,
    container,
    [
      [-0.78, -1.05],
      [0.78, -1.05],
      [-0.78, 1.1],
      [0.78, 1.1],
    ],
    0.38,
    0.32,
  );
  return { container, wheels };
}

/**
 * Delivery van: boxy and heavy, crate-textured cargo box (kept from the first
 * pass; not part of the reference image but part of the fleet).
 */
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

/**
 * Delivery moto (Moto con cajón): sport bike with an amber fairing and a
 * wooden crate of bottles strapped on the back.
 */
function buildDeliveryMoto(world: Phaser.GameObjects.World3D) {
  const container = world.addContainer(0, 0, 0);
  container.add([
    // Sport fairing: amber body with a tapered nose.
    world.addBox(0, 0.62, -0.25, 0.42, 0.34, 1.7).setTexture("tex-cab").setTint(0xd89a3a),
    world.addBox(0, 0.78, -0.78, 0.34, 0.3, 0.55).setTexture("tex-cab").setTint(0xd89a3a),
    // Windscreen.
    world.addBox(0, 1.02, -0.95, 0.26, 0.22, 0.06).setTint(0x1c2e3a),
    // Seat + tail.
    world.addBox(0, 0.8, 0.42, 0.36, 0.12, 0.75).setTint(0x2a2a30),
    world.addBox(0, 0.86, 0.95, 0.32, 0.2, 0.5).setTint(0xd89a3a),
    // Handlebar.
    world.addBox(0, 1.0, -0.82, 0.7, 0.06, 0.06).setTint(0x2a2a30),
    world.addBox(0, 0.88, -0.86, 0.08, 0.3, 0.08).setTint(0x2a2a30),
    // Crate of bottles on the back.
    world.addBox(0, 1.18, 0.98, 0.66, 0.5, 0.66).setTexture("tex-crate").setTint(0xd8c8a8),
    world.addCylinder(-0.16, 1.55, 0.92, 0.06, 0.22, undefined, undefined, 8).setTint(0xc8a030),
    world.addCylinder(0, 1.55, 0.98, 0.06, 0.22, undefined, undefined, 8).setTint(0xc8a030),
    world.addCylinder(0.16, 1.55, 1.04, 0.06, 0.22, undefined, undefined, 8).setTint(0xc8a030),
    // Exhaust on the right side.
    world
      .addCylinder(0.2, 0.5, 0.62, 0.08, 0.95, undefined, undefined, 10)
      .setRotation(Math.PI / 2, 0, 0)
      .setTint(0xb8bec8),
  ]);
  addLights(world, container, -1.18, 1.24, 0.14, 0.68);
  const wheels = addWheels(
    world,
    container,
    [
      [0, -1.02],
      [0, 1.08],
    ],
    0.33,
    0.18,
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
