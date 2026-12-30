import Phaser from "phaser";

import { useGameStore } from "../stores/use-game-store";
import { useRaceStore } from "../stores/use-race-store";
import { createLapTracker, progressLap, type LapState } from "./lap-tracker";
import { getTrack, type TrackData, type Vec2 } from "./track";
import { buildTruck, type TruckMesh } from "./truck-builder";
import { distTo, stepTruck, type TruckInput, type TruckState } from "./truck-physics";

/** Total race time for results, in ms. */
export interface RaceResult {
  timeMs: number;
  bestLapMs: number | null;
  laps: number;
}

/**
 * 3D race scene: a brewery-yard circuit with walls and obstacles, the
 * player's beer truck driven by keyboard or touch, bot placeholder trucks
 * on the grid, lap/checkpoint tracking and a chase camera.
 */
export class RaceScene extends Phaser.Scene {
  private world!: Phaser.GameObjects.World3D;
  private track!: TrackData;
  private truck!: TruckMesh;
  private state!: TruckState;
  private bots: TruckMesh[] = [];
  private lapTracker!: LapState;
  private lapStart = 0;
  private raceStart = 0;
  private bestLapMs: number | null = null;
  private finished = false;
  private keys?: Record<
    "W" | "A" | "S" | "D" | "UP" | "LEFT" | "DOWN" | "RIGHT",
    Phaser.Input.Keyboard.Key
  >;
  private pointerActive = false;
  private pointerX = 0;
  private hudAccum = 0;

  constructor() {
    super("RaceScene");
  }

  init(data: { trackId?: string }): void {
    this.track = getTrack(data?.trackId);
    this.registry.set(
      "trackId",
      this.track === getTrack("brewery-yard") ? "brewery-yard" : "custom",
    );
  }

  create(): void {
    if (this.renderer.type !== Phaser.WEBGL) {
      this.add
        .text(this.scale.width / 2, this.scale.height / 2, "WebGL required", { color: "#fff" })
        .setOrigin(0.5);
      return;
    }

    const { width, height } = this.scale;
    this.world = this.add.world3D(width / 2, height / 2, width, height);
    this.world.setAmbientColor(0x3a3a50);
    this.world.setDirectionalLight(-0.5, -1, -0.35, 0xfff0d8, 1.1);
    this.world.setBackgroundColor(0x2a3550);
    this.world.setFog(0x2a3550, 50, 160);

    // Floor spanning the whole circuit.
    const b = this.track.bounds;
    const floorW = b.maxX - b.minX;
    const floorD = b.maxZ - b.minZ;
    this.world
      .addPlane((b.minX + b.maxX) / 2, 0, (b.minZ + b.maxZ) / 2, floorW, floorD)
      .setTint(0x3e5a3e);

    // Walls: 4 boxes around the bounds.
    const wallH = 1.4;
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;
    this.world.addBox(cx, wallH / 2, b.minZ - 0.5, floorW + 2, wallH, 1).setTint(0x6b4a2a);
    this.world.addBox(cx, wallH / 2, b.maxZ + 0.5, floorW + 2, wallH, 1).setTint(0x6b4a2a);
    this.world.addBox(b.minX - 0.5, wallH / 2, cz, 1, wallH, floorD + 2).setTint(0x6b4a2a);
    this.world.addBox(b.maxX + 0.5, wallH / 2, cz, 1, wallH, floorD + 2).setTint(0x6b4a2a);

    // Obstacles: crates.
    for (const o of this.track.obstacles) {
      const w = o.maxX - o.minX;
      const d = o.maxZ - o.minZ;
      this.world
        .addBox(
          (o.minX + o.maxX) / 2,
          (o.maxZ - o.minZ) / 4 + 0.5,
          (o.minZ + o.maxZ) / 2,
          w,
          d > w ? w : d,
          d,
        )
        .setTint(0xc08040);
    }

    // Checkpoints: glowing cones.
    this.track.checkpoints.forEach((cp, i) => {
      this.world
        .addCone(cp.x, 1.2, cp.z, 0.8, 2.4, undefined, undefined, 10)
        .setTint([0xd4c24a, 0x7ad4c2, 0xd47a9a][i % 3]);
    });

    // Player truck + bot placeholders on the grid.
    this.truck = buildTruck(
      this.world,
      this.track.spawn.x,
      this.track.spawn.z,
      this.track.spawn.heading,
    );
    this.state = {
      x: this.track.spawn.x,
      z: this.track.spawn.z,
      heading: this.track.spawn.heading,
      speed: 0,
    };
    for (const bot of this.track.botSpawns) {
      this.bots.push(buildTruck(this.world, bot.x, bot.z, bot.heading, 0x9a3a3a));
    }

    this.world.addLight(0, 20, 0, 120, 0xffd9a0, 0.9);

    // Chase camera handled manually in update (lerp + clamp; no FollowControl,
    // which steals pointer input from the scene).

    // Input.
    this.keys = this.input.keyboard?.addKeys("W,A,S,D,UP,LEFT,DOWN,RIGHT") as
      | Record<"W" | "A" | "S" | "D" | "UP" | "LEFT" | "DOWN" | "RIGHT", Phaser.Input.Keyboard.Key>
      | undefined;
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      this.pointerActive = true;
      this.pointerX = p.x;
    });
    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      if (this.pointerActive) this.pointerX = p.x;
    });
    this.input.on(Phaser.Input.Events.POINTER_UP, () => {
      this.pointerActive = false;
      this.pointerX = 0;
    });

    this.lapTracker = createLapTracker(this.track);
    this.raceStart = this.time.now;
    this.lapStart = this.time.now;

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.bots = [];
    });
  }

  update(time: number, delta: number): void {
    if (!this.truck || this.finished) return;
    const seconds = delta / 1000;

    const input = this.readInput();
    const next = stepTruck(this.state, input, this.track, seconds);
    this.state = next;

    // Sync the mesh: position + heading + rolling wheels.
    this.truck.container.x = next.x;
    this.truck.container.z = next.z;
    this.truck.container.rotationY = next.heading;
    const roll = (next.speed * seconds) / 0.35;
    for (const wheel of this.truck.wheels) {
      wheel.rotationX -= roll;
    }

    // Chase camera: lerp behind the truck, clamped height, no wall clipping.
    const cam = this.world.camera;
    const heading = next.heading;
    const camDist = 9;
    const camHeight = 4.5;
    // Behind the truck is +z of its local frame (forward is -z).
    const sin = Math.sin(heading);
    const cos = Math.cos(heading);
    const targetX = next.x + sin * camDist;
    const targetZ = next.z + cos * camDist;
    const targetY = Math.max(camHeight, 3);
    const lerp = 1 - Math.pow(0.001, seconds); // frame-rate independent ~0.12 at 60fps
    cam.setPosition(
      cam.x + (targetX - cam.x) * lerp,
      cam.y + (targetY - cam.y) * lerp,
      cam.z + (targetZ - cam.z) * lerp,
    );
    cam.lookAt(next.x, 1, next.z);

    // Laps.
    const point: Vec2 = { x: next.x, z: next.z };
    const res = progressLap(this.lapTracker, point, this.track.checkpoints);
    if (res.lapCompleted) {
      const lapMs = time - this.lapStart;
      if (this.bestLapMs === null || lapMs < this.bestLapMs) this.bestLapMs = lapMs;
      this.lapStart = time;
    }
    this.lapTracker = res.tracker;

    if (this.lapTracker.finished) {
      this.finished = true;
      const result: RaceResult = {
        timeMs: time - this.raceStart,
        bestLapMs: this.bestLapMs,
        laps: 3,
      };
      useRaceStore.getState().setResult(result);
      useRaceStore.getState().setFinished(true);
      return;
    }

    // HUD updates throttled to ~10 Hz.
    this.hudAccum += delta;
    if (this.hudAccum >= 100) {
      this.hudAccum = 0;
      const position = this.estimatePosition(point);
      useRaceStore.getState().setHud({
        lap: this.lapTracker.lap,
        checkpointIndex: this.lapTracker.checkpointIndex,
        timeMs: time - this.raceStart,
        position,
        truckX: next.x,
        truckZ: next.z,
        speed: Math.round(Math.abs(next.speed) * 10),
      });
    }

    // Demo store keeps working for the shared HUD speed widget.
    useGameStore.getState().setSpeed(Math.round(Math.abs(next.speed) * 10));
  }

  private readInput(): TruckInput {
    let steer = 0;
    let throttle = 0;
    if (this.keys?.A.isDown || this.keys?.LEFT.isDown) steer += 1;
    if (this.keys?.D.isDown || this.keys?.RIGHT.isDown) steer -= 1;
    if (this.keys?.W.isDown || this.keys?.UP.isDown) throttle += 1;
    if (this.keys?.S.isDown || this.keys?.DOWN.isDown) throttle -= 1;
    if (this.pointerActive) {
      const mid = this.scale.width / 2;
      steer = Phaser.Math.Clamp((this.pointerX - mid) / (this.scale.width / 3), -1, 1);
      throttle = 1;
    }
    if (import.meta.env.DEV) {
      // Temporary input diagnostics (Phase 4 validation); remove at polish.
      if (steer !== 0 || throttle !== 0) {
        console.debug("[race-input]", { steer, throttle, pointer: this.pointerActive });
      }
    }
    return { steer, throttle };
  }

  /**
   * Estimated race position: laps completed (desc) then distance to the
   * next checkpoint (asc). Real ranking arrives with sync in Phase 5.
   */
  private estimatePosition(point: Vec2): number {
    let ahead = 0;
    for (const bot of this.bots) {
      const botPoint: Vec2 = { x: bot.container.x, z: bot.container.z };
      const botDist = distTo(botPoint, this.track.checkpoints[0]!);
      const cp = this.track.checkpoints[this.lapTracker.checkpointIndex];
      const myDist = cp ? distTo(point, cp) : 0;
      if (botDist < myDist) ahead += 1;
    }
    return ahead + 1;
  }
}

/**
 * Creates the Phaser game for the race scene on the given parent.
 *
 * @example
 * const game = createRaceGame(parent);
 */
export function createRaceGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: 800,
    height: 600,
    backgroundColor: "#2a3550",
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [RaceScene],
  });
}
