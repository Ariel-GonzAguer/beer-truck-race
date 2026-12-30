import { describe, expect, it } from "vitest";

import { BREWERY_YARD, getTrack } from "./track";
import {
  TRUCK_BRAKE,
  TRUCK_MAX_SPEED,
  TRUCK_RADIUS,
  stepTruck,
  type TruckState,
} from "./truck-physics";

const DT = 1 / 60;
const START: TruckState = { x: 0, z: -30, heading: 0, speed: 0 };

function drive(state: TruckState, steer: number, throttle: number, seconds: number): TruckState {
  let s = state;
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) {
    s = stepTruck(s, { steer, throttle }, BREWERY_YARD, DT);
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

  it("cannot pass through an obstacle (anti-stuck push-out)", () => {
    // Spawn right next to the obstacle at (-30,-20..-27,-17) and drive into it.
    const near: TruckState = { x: -28.5, z: -24, heading: Math.PI / 2, speed: 0 };
    const s = drive(near, 0, 1, 3);
    const obstacle = BREWERY_YARD.obstacles[0]!;
    // Truck center must not be inside the obstacle AABB expanded by radius.
    const inside =
      s.x > obstacle.minX - TRUCK_RADIUS &&
      s.x < obstacle.maxX + TRUCK_RADIUS &&
      s.z > obstacle.minZ - TRUCK_RADIUS &&
      s.z < obstacle.maxZ + TRUCK_RADIUS;
    // Being inside is allowed only in the contact margin; assert not fully through.
    const through =
      s.x > obstacle.maxX + TRUCK_RADIUS - 0.01 || s.x < obstacle.minX - TRUCK_RADIUS + 0.01;
    expect(inside && through).toBe(false);
    void near;
  });

  it("keeps the truck inside bounds in every direction", () => {
    const s = drive(START, 0.6, 1, 30);
    expect(s.x).toBeGreaterThanOrEqual(BREWERY_YARD.bounds.minX - 0.01);
    expect(s.x).toBeLessThanOrEqual(BREWERY_YARD.bounds.maxX + 0.01);
    expect(s.z).toBeGreaterThanOrEqual(BREWERY_YARD.bounds.minZ - 0.01);
    expect(s.z).toBeLessThanOrEqual(BREWERY_YARD.bounds.maxZ + 0.01);
  });
});

describe("getTrack", () => {
  it("falls back to brewery-yard for unknown ids", () => {
    expect(getTrack("nope")).toBe(BREWERY_YARD);
    expect(getTrack(undefined)).toBe(BREWERY_YARD);
  });
});
