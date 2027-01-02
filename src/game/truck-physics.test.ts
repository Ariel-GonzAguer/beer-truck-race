import { describe, expect, it } from "vitest";

import { BREWERY_YARD, GRAND_CIRCUIT, HOPS_HILLS, getTrack } from "./track";
import { VEHICLES } from "./vehicles";
import {
  TRUCK_BRAKE,
  TRUCK_MAX_SPEED,
  TRUCK_PAIR_DAMP,
  TRUCK_RADIUS,
  resolveTruckPair,
  resolveTruckWithFixed,
  stepTruck,
  type TruckState,
} from "./truck-physics";

const DT = 1 / 60;
const START: TruckState = { x: 0, z: -30, heading: 0, speed: 0 };

function drive(
  state: TruckState,
  steer: number,
  throttle: number,
  seconds: number,
  options: Parameters<typeof stepTruck>[4] = {},
  track: Parameters<typeof stepTruck>[2] = BREWERY_YARD,
): TruckState {
  let s = state;
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) {
    s = stepTruck(s, { steer, throttle }, track, DT, options);
  }
  return s;
}

describe("stepTruck", () => {
  it("accelerates up to max speed", () => {
    const s = drive(START, 0, 1, 1);
    expect(s.speed).toBeGreaterThan(10);
    expect(s.z).toBeLessThan(START.z); // forward is -z
  });

  it("brakes to a stop (and reverses only if throttle is held)", () => {
    const moving: TruckState = { x: 0, z: -31, heading: 0, speed: 12 };
    // Brake for exactly the time needed to reach 0, then release.
    const brakeTime = 12 / TRUCK_BRAKE;
    const stopped = drive(moving, 0, -1, brakeTime - 0.01);
    expect(stopped.speed).toBeGreaterThan(0);
    const stopped2 = drive(stopped, 0, -1, 0.02);
    expect(stopped2.speed).toBeCloseTo(0, 1);
    // Holding continues into reverse.
    const reversing = drive(stopped2, 0, -1, 1);
    expect(reversing.speed).toBeLessThan(0);
  });

  it("reverses when throttle is negative at rest", () => {
    const s = drive(START, 0, -1, 1);
    expect(s.speed).toBeLessThan(0);
    expect(s.z).toBeGreaterThan(START.z); // backwards is +z
  });

  it("does not turn while stopped, turns while moving", () => {
    const stopped = drive(START, 1, 0, 0.5);
    expect(stopped.heading).toBeCloseTo(START.heading, 3);
    const moving = drive(START, 1, 1, 0.5);
    expect(moving.heading).toBeGreaterThan(START.heading);
  });

  it("cannot pass through the north wall and loses speed on collision", () => {
    // Drive straight north for long enough to cross the whole track.
    const s = drive(START, 0, 1, 20);
    expect(s.z - TRUCK_RADIUS).toBeGreaterThanOrEqual(BREWERY_YARD.bounds.minZ - 0.01);
    expect(s.speed).toBeLessThan(TRUCK_MAX_SPEED * 0.5); // damped by collision
  });

  it("solid obstacles, posts and barrels stop the truck on the ground", () => {
    // 1) Crate obstacle: spawn just east of obstacles[0] facing -x (heading PI/2).
    const obstacle = BREWERY_YARD.obstacles[0]!;
    const nearCrate: TruckState = {
      x: obstacle.maxX + 4,
      z: (obstacle.minZ + obstacle.maxZ) / 2,
      heading: Math.PI / 2,
      speed: 0,
    };
    const hitCrate = drive(nearCrate, 0, 1, 3);
    expect(hitCrate.x).toBeGreaterThanOrEqual(obstacle.maxX + TRUCK_RADIUS - 0.05);

    // 2) Arch post solid: drive along z from inside the road into the inner post.
    const post = BREWERY_YARD.solids[1]!; // inner start/finish post
    const nearPost: TruckState = {
      x: (post.minX + post.maxX) / 2,
      z: post.maxZ + 4,
      heading: 0, // forward is -z
      speed: 0,
    };
    const hitPost = drive(nearPost, 0, 1, 3);
    expect(hitPost.z).toBeGreaterThanOrEqual(post.maxZ + TRUCK_RADIUS - 0.05);

    // 3) Round barrel: drive straight into a barrel center from open grass.
    const barrel = BREWERY_YARD.barrels[0]!;
    const nearBarrel: TruckState = {
      x: barrel.x,
      z: barrel.z - 5,
      heading: Math.PI, // forward +z
      speed: 0,
    };
    const hitBarrel = drive(nearBarrel, 0, 1, 3);
    expect(Math.hypot(hitBarrel.x - barrel.x, hitBarrel.z - barrel.z)).toBeGreaterThanOrEqual(
      barrel.r + TRUCK_RADIUS - 0.05,
    );

    // 4) Airborne trucks fly over ground props.
    let airState: TruckState = {
      x: obstacle.maxX + 4,
      z: nearCrate.z,
      heading: Math.PI / 2,
      speed: 12,
    };
    for (let i = 0; i < 60; i++) {
      airState = stepTruck(airState, { steer: 0, throttle: 1 }, BREWERY_YARD, DT, {
        airborne: true,
      });
    }
    expect(airState.x).toBeLessThan(obstacle.minX);
  });

  it("keeps the truck inside bounds in every direction", () => {
    const s = drive(START, 0.6, 1, 30);
    expect(s.x).toBeGreaterThanOrEqual(BREWERY_YARD.bounds.minX - 0.01);
    expect(s.x).toBeLessThanOrEqual(BREWERY_YARD.bounds.maxX + 0.01);
    expect(s.z).toBeGreaterThanOrEqual(BREWERY_YARD.bounds.minZ - 0.01);
    expect(s.z).toBeLessThanOrEqual(BREWERY_YARD.bounds.maxZ + 0.01);
  });

  it("vehicle modifiers change top speed, accel and turn within ±10%", () => {
    const MAX = TRUCK_MAX_SPEED;
    // Heading PI drives +z: 75 free units so 2 s at top speed never hits a wall.
    const start = { ...START, heading: Math.PI };
    const base = drive({ ...start }, 0, 1, 2);

    // Beer car: +8% top speed.
    const car = drive({ ...start }, 0, 1, 2, { vehicle: VEHICLES["beer-car"].stats });
    expect(car.speed).toBeCloseTo(MAX * 1.08, 0);
    expect(car.speed).toBeGreaterThan(base.speed);

    // Delivery moto: -10% top speed but +10% accel (faster off the line).
    const moto = drive({ ...start }, 0, 1, 0.5, { vehicle: VEHICLES["delivery-moto"].stats });
    const baseHalf = drive({ ...start }, 0, 1, 0.5);
    expect(moto.speed).toBeGreaterThan(baseHalf.speed);

    // Delivery van: +5% top speed, -10% accel.
    const van = drive({ ...start }, 0, 1, 2, { vehicle: VEHICLES["delivery-van"].stats });
    expect(van.speed).toBeCloseTo(MAX * 1.05, 0);
    expect(van.speed).toBeGreaterThan(base.speed);
  });

  it("vehicle turn modifiers scale the steering rate", () => {
    // Kart turns ~8% faster than the truck over the same straight.
    const truckTurn = drive({ ...START, speed: 10 }, 1, 1, 0.5);
    const kartTurn = drive({ ...START, speed: 10 }, 1, 1, 0.5, {
      vehicle: VEHICLES["barrel-kart"].stats,
    });
    expect(Math.abs(kartTurn.heading - START.heading)).toBeGreaterThan(
      Math.abs(truckTurn.heading - START.heading),
    );
  });

  it("hops-hills rows slow the truck to a crawl but let it through", () => {
    // A synthetic single deep row keeps the truck inside it for the whole
    // simulation, isolating the drag from track props and bounds.
    const field = { ...HOPS_HILLS, rows: [{ minX: -60, minZ: -40, maxX: 60, maxZ: -10 }] };
    const row = field.rows[0]!;
    const on = field;

    // Full throttle inside a row: crawls at the equilibrium speed (~2.1 u/s).
    const inRow: TruckState = { x: 0, z: -25, heading: 0, speed: TRUCK_MAX_SPEED };
    const after = drive(inRow, 0, 1, 2, {}, on);
    expect(after.speed).toBeGreaterThan(0.3);
    expect(after.speed).toBeLessThan(4);
    expect(after.z).toBeGreaterThan(row.minZ); // still inside, moving slowly

    // Releasing the throttle inside a row nearly stops the truck.
    const coast = drive({ ...inRow }, 0, 0, 1, {}, on);
    expect(coast.speed).toBeLessThan(0.5);

    // Airborne trucks fly over the rows without drag.
    const flying = drive({ ...inRow }, 0, 1, 2, { airborne: true }, on);
    expect(flying.speed).toBeGreaterThan(TRUCK_MAX_SPEED - 1);

    // Outside the rows there is no drag: full throttle reaches cruise.
    const free = drive({ x: 0, z: -8, heading: Math.PI, speed: 0 }, 0, 1, 2, {}, on);
    expect(free.speed).toBeGreaterThan(TRUCK_MAX_SPEED - 2);
  });
});

describe("getTrack", () => {
  it("falls back to grand-circuit for unknown ids", () => {
    expect(getTrack("nope")).toBe(GRAND_CIRCUIT);
    expect(getTrack(undefined)).toBe(GRAND_CIRCUIT);
    expect(getTrack("brewery-yard")).toBe(BREWERY_YARD);
  });
});

describe("resolveTruckPair", () => {
  it("separates overlapping trucks along the contact normal", () => {
    const a: TruckState = { x: 0, z: 0, heading: 0, speed: 10 };
    const b: TruckState = { x: 1, z: 0, heading: 0, speed: -10 };
    expect(resolveTruckPair(a, b)).toBe(true);
    expect(b.x).toBeCloseTo(1 + (2 * TRUCK_RADIUS - 1) / 2, 5);
    expect(a.x).toBeCloseTo(-(2 * TRUCK_RADIUS - 1) / 2, 5);
    expect(a.speed).toBeCloseTo(10 * TRUCK_PAIR_DAMP, 5);
    expect(b.speed).toBeCloseTo(-10 * TRUCK_PAIR_DAMP, 5);
  });

  it("leaves apart trucks alone", () => {
    const a: TruckState = { x: 0, z: 0, heading: 0, speed: 5 };
    const b: TruckState = { x: 10, z: 0, heading: 0, speed: 5 };
    expect(resolveTruckPair(a, b)).toBe(false);
    expect(a.x).toBe(0);
    expect(b.x).toBe(10);
  });

  it("damps rear-end impacts", () => {
    const a: TruckState = { x: 0, z: 0, heading: -Math.PI / 2, speed: 6 };
    const b: TruckState = { x: -2.2, z: 0, heading: -Math.PI / 2, speed: 16 };
    expect(resolveTruckPair(a, b)).toBe(true);
    expect(a.speed).toBeCloseTo(6 * TRUCK_PAIR_DAMP, 5);
    expect(b.speed).toBeCloseTo(16 * TRUCK_PAIR_DAMP, 5);
  });

  it("does not damp constant side-by-side rubbing (bots glued bug)", () => {
    const a: TruckState = { x: 0, z: 0, heading: -Math.PI / 2, speed: 16 };
    const b: TruckState = { x: 0, z: 2.2, heading: -Math.PI / 2, speed: 16 };
    expect(resolveTruckPair(a, b)).toBe(true);
    expect(a.speed).toBe(16);
    expect(b.speed).toBe(16);
    // Still separated positionally.
    expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeGreaterThanOrEqual(2 * TRUCK_RADIUS - 0.01);
  });

  it("handles coincident trucks without NaN", () => {
    const a: TruckState = { x: 5, z: 5, heading: 0, speed: 0 };
    const b: TruckState = { x: 5, z: 5, heading: 0, speed: 0 };
    expect(resolveTruckPair(a, b)).toBe(true);
    expect(Number.isFinite(a.x)).toBe(true);
    expect(Number.isFinite(b.x)).toBe(true);
  });
});

describe("resolveTruckWithFixed", () => {
  it("moves only the mover and leaves the fixed bot untouched", () => {
    const mover: TruckState = { x: 0, z: 0, heading: 0, speed: 10 };
    const fixed: TruckState = { x: 1, z: 0, heading: 0, speed: 0 };
    const snapshot = { ...fixed };
    expect(resolveTruckWithFixed(mover, fixed)).toBe(true);
    // The whole separation goes to the mover.
    expect(mover.x).toBeCloseTo(-(2 * TRUCK_RADIUS - 1), 5);
    expect(mover.speed).toBeCloseTo(10 * TRUCK_PAIR_DAMP, 5);
    expect(fixed).toEqual(snapshot);
  });

  it("leaves apart trucks alone", () => {
    const mover: TruckState = { x: 0, z: 0, heading: 0, speed: 5 };
    const fixed: TruckState = { x: 10, z: 0, heading: 0, speed: 0 };
    expect(resolveTruckWithFixed(mover, fixed)).toBe(false);
    expect(mover.x).toBe(0);
  });
});
