import { describe, expect, it } from "vitest";

import { GRAND_CIRCUIT, HOPS_HILLS, NEON_DOCKS, getTrack, type TrackData } from "./track";
import { botInput, createBot, mulberry32, stepBot } from "./bot-driver";

const DT = 1 / 60;
const track = getTrack("brewery-yard");

describe("mulberry32", () => {
  it("is deterministic for the same seed", () => {
    const a = mulberry32(123);
    const b = mulberry32(123);
    for (let i = 0; i < 10; i++) {
      expect(a()).toBe(b());
    }
  });

  it("differs across seeds", () => {
    const a = mulberry32(1);
    const b = mulberry32(2);
    const av = [a(), a(), a()];
    const bv = [b(), b(), b()];
    expect(av).not.toEqual(bv);
  });
});

describe("createBot", () => {
  it("staggered cruise speeds from the seed", () => {
    const bot0 = createBot({ seed: 42, slot: 0, spawn: track.botSpawns[0]! });
    const bot1 = createBot({ seed: 42, slot: 1, spawn: track.botSpawns[1]! });
    expect(bot0.cruiseSpeed).not.toBe(bot1.cruiseSpeed);
    expect(bot0.laneOffset).not.toBe(bot1.laneOffset);
  });

  it("same seed and slot produce identical bots", () => {
    const a = createBot({ seed: 7, slot: 2, spawn: track.botSpawns[2]! });
    const b = createBot({ seed: 7, slot: 2, spawn: track.botSpawns[2]! });
    expect(a.cruiseSpeed).toBe(b.cruiseSpeed);
    expect(a.laneOffset).toBe(b.laneOffset);
  });
});

describe("botInput", () => {
  it("steers towards the next checkpoint", () => {
    const bot = createBot({ seed: 1, slot: 0, spawn: track.spawn });
    const input = botInput(bot, track);
    expect(Math.abs(input.steer)).toBeGreaterThan(0);
    expect(input.throttle).toBe(1); // from a stop, accelerate
  });
});

describe("stepBot (determinism + completion)", () => {
  it("identical seed produces identical trajectories after 60 s", () => {
    const run = () => {
      let bot = createBot({ seed: 99, slot: 0, spawn: track.spawn });
      let ms = 0;
      for (let i = 0; i < 3600; i++) {
        ms += DT * 1000;
        bot = stepBot(bot, track, DT, ms).driver;
      }
      return bot;
    };
    const a = run();
    const b = run();
    expect(a.state.x).toBeCloseTo(b.state.x, 6);
    expect(a.state.z).toBeCloseTo(b.state.z, 6);
    expect(a.state.heading).toBeCloseTo(b.state.heading, 6);
  });

  it("different seeds produce different trajectories", () => {
    const run = (seed: number, slot: number) => {
      let bot = createBot({ seed, slot, spawn: track.botSpawns[slot] ?? track.spawn });
      let ms = 0;
      for (let i = 0; i < 60 * 60 * 3; i++) {
        ms += DT * 1000;
        bot = stepBot(bot, track, DT, ms).driver;
      }
      return bot;
    };
    // Two bots racing in different lanes (as in a real grid).
    const a = run(1, 0);
    const b = run(2, 1);
    const dist = Math.hypot(a.state.x - b.state.x, a.state.z - b.state.z);
    expect(dist).toBeGreaterThan(1);
  });

  it("a bot finishes the 3 laps in reasonable time", () => {
    let bot = createBot({ seed: 5, slot: 0, spawn: track.spawn });
    let ms = 0;
    let steps = 0;
    while (!bot.finished && steps < 60 * 60 * 15) {
      // up to 15 min
      ms += DT * 1000;
      bot = stepBot(bot, track, DT, ms).driver;
      steps++;
    }
    expect(bot.finished).toBe(true);
    expect(bot.lap).toBe(3);
    expect(ms).toBeLessThan(60 * 1000 * 8); // under 8 minutes
  });

  it("stays inside the track bounds", () => {
    let bot = createBot({ seed: 3, slot: 1, spawn: track.botSpawns[1]! });
    let ms = 0;
    for (let i = 0; i < 60 * 60 * 2; i++) {
      ms += DT * 1000;
      bot = stepBot(bot, track, DT, ms).driver;
      expect(bot.state.x).toBeGreaterThanOrEqual(track.bounds.minX - 0.01);
      expect(bot.state.x).toBeLessThanOrEqual(track.bounds.maxX + 0.01);
      expect(bot.state.z).toBeGreaterThanOrEqual(track.bounds.minZ - 0.01);
      expect(bot.state.z).toBeLessThanOrEqual(track.bounds.maxZ + 0.01);
    }
  });

  it("follows the asphalt ring and completes laps by crossing the finish gate", () => {
    // Grid start behind the finish strip, like a real race.
    let bot = createBot({ seed: 42, slot: 0, spawn: track.botSpawns[0]! });
    let ms = 0;
    let lapsCounted = 0;
    let roadSteps = 0;
    let steps = 0;
    const onRoad = (x: number, z: number) =>
      Math.abs(x) <= 76.5 && Math.abs(z) <= 51.5 && (Math.abs(x) >= 63 || Math.abs(z) >= 38);

    while (!bot.finished && steps < 60 * 60 * 8) {
      ms += DT * 1000;
      const res = stepBot(bot, track, DT, ms);
      bot = res.driver;
      if (res.lapCompleted) lapsCounted++;
      if (onRoad(bot.state.x, bot.state.z)) roadSteps++;
      steps++;
    }
    expect(bot.finished).toBe(true);
    expect(lapsCounted).toBe(3);
    expect(bot.bestLapMs).not.toBeNull();
    // At least 85% of the race driven on the asphalt ring (not cutting the infield).
    expect(roadSteps / steps).toBeGreaterThan(0.85);
  });

  it("every bot slot on the grid reaches the finish without getting stuck", () => {
    for (let slot = 0; slot < 8; slot++) {
      let bot = createBot({ seed: 7, slot, spawn: track.botSpawns[slot]! });
      let ms = 0;
      let steps = 0;
      while (!bot.finished && steps < 60 * 60 * 8) {
        ms += DT * 1000;
        bot = stepBot(bot, track, DT, ms).driver;
        steps++;
      }
      expect(bot.finished).toBe(true);
    }
  });

  it("grand circuit: a bot finishes the 3 laps mostly on the asphalt", () => {
    const gt = GRAND_CIRCUIT;
    const onRoad = (x: number, z: number) =>
      gt.road.some((strip) => {
        const a = strip.angle ?? 0;
        const dx = x - strip.x;
        const dz = z - strip.z;
        const lx = dx * Math.cos(a) - dz * Math.sin(a);
        const lz = dx * Math.sin(a) + dz * Math.cos(a);
        return Math.abs(lx) <= strip.w / 2 && Math.abs(lz) <= strip.d / 2;
      });
    let bot = createBot({ seed: 42, slot: 0, spawn: gt.botSpawns[0]! });
    let ms = 0;
    let lapsCounted = 0;
    let roadSteps = 0;
    let steps = 0;
    while (!bot.finished && steps < 60 * 60 * 8) {
      ms += DT * 1000;
      const res = stepBot(bot, gt, DT, ms);
      bot = res.driver;
      if (res.lapCompleted) lapsCounted++;
      if (onRoad(bot.state.x, bot.state.z)) roadSteps++;
      steps++;
    }
    expect(bot.finished).toBe(true);
    expect(lapsCounted).toBe(3);
    // At least 85% of the race on the asphalt (the S dip / hairpin stay on road).
    expect(roadSteps / steps).toBeGreaterThan(0.85);
  });

  /** True when the point lies inside a road strip (rotated rect). */
  function onAnyRoad(t: TrackData, x: number, z: number): boolean {
    return t.road.some((strip) => {
      const a = strip.angle ?? 0;
      const dx = x - strip.x;
      const dz = z - strip.z;
      const lx = dx * Math.cos(a) - dz * Math.sin(a);
      const lz = dx * Math.sin(a) + dz * Math.cos(a);
      return Math.abs(lx) <= strip.w / 2 && Math.abs(lz) <= strip.d / 2;
    });
  }

  for (const t of [NEON_DOCKS, HOPS_HILLS]) {
    it(`${t.id}: a bot finishes the 3 laps mostly on the asphalt`, () => {
      let bot = createBot({ seed: 42, slot: 0, spawn: t.botSpawns[0]! });
      let ms = 0;
      let lapsCounted = 0;
      let roadSteps = 0;
      let steps = 0;
      while (!bot.finished && steps < 60 * 60 * 8) {
        ms += DT * 1000;
        const res = stepBot(bot, t, DT, ms);
        bot = res.driver;
        if (res.lapCompleted) lapsCounted++;
        if (onAnyRoad(t, bot.state.x, bot.state.z)) roadSteps++;
        steps++;
      }
      expect(bot.finished).toBe(true);
      expect(lapsCounted).toBe(3);
      expect(roadSteps / steps).toBeGreaterThan(0.85);
    });

    it(`${t.id}: every bot slot on the grid reaches the finish without getting stuck`, () => {
      for (let slot = 0; slot < 8; slot++) {
        let bot = createBot({ seed: 7, slot, spawn: t.botSpawns[slot]! });
        let ms = 0;
        let steps = 0;
        while (!bot.finished && steps < 60 * 60 * 8) {
          ms += DT * 1000;
          bot = stepBot(bot, t, DT, ms).driver;
          steps++;
        }
        expect(bot.finished, `${t.id} slot ${slot} stuck`).toBe(true);
      }
    });
  }

  it("finished bots pull off, park and never keep lapping", () => {
    let bot = createBot({ seed: 5, slot: 0, spawn: track.spawn });
    let ms = 0;
    let steps = 0;
    while (!bot.finished && steps < 60 * 60 * 15) {
      ms += DT * 1000;
      bot = stepBot(bot, track, DT, ms).driver;
      steps++;
    }
    expect(bot.finished).toBe(true);
    expect(bot.lap).toBe(3);
    // Coast window: allowed to keep rolling (no input), lap stays frozen.
    while (ms < bot.stopAtMs) {
      ms += DT * 1000;
      bot = stepBot(bot, track, DT, ms).driver;
      expect(bot.lap).toBe(3);
    }
    // Parked: frozen state forever, speed forced to 0.
    const parkedSpot = { x: bot.state.x, z: bot.state.z };
    for (let i = 0; i < 60 * 30; i++) {
      ms += DT * 1000;
      bot = stepBot(bot, track, DT, ms).driver;
      expect(bot.state.speed).toBe(0);
      expect(bot.lap).toBe(3);
      expect(bot.state.x).toBeCloseTo(parkedSpot.x, 9);
      expect(bot.state.z).toBeCloseTo(parkedSpot.z, 9);
    }
  });
});
