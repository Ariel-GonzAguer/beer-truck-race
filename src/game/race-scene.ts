import Phaser from "phaser";

import { pb, recordEventSchema, raceStateSchema } from "../lib/pb";
import { useGameStore } from "../stores/use-game-store";
import { useRaceStore } from "../stores/use-race-store";
import { createBot, stepBot, type BotDriver } from "./bot-driver";
import {
  GROWTH_FACTOR,
  PICKUP_RADIUS,
  PICKUP_RESPAWN_MS,
  POWERUPS,
  SPRAY_DURATION_MS,
  SQUASH_MS,
  inSprayCone,
  isActive,
  isGrown,
  pickup as pickupPowerUp,
  speedMultiplier,
  type ActiveEffect,
  type PowerUpId,
} from "./powerups";
import { takeRaceSession } from "./race-session";
import { buildBunting, buildCrateStack, buildFinishArch, buildLightTowers } from "./scenery";
import { createLapTracker, progressLap, type LapState } from "./lap-tracker";
import { rankRacers, type RankEntry } from "./race-ranking";
import { createRemoteTruck, sampleFromState, type RemoteView } from "./remote-truck";
import { getTrack, type TrackData, type Vec2 } from "./track";
import { buildTruck, type TruckMesh } from "./truck-builder";
import { stepTruck, type TruckInput, type TruckState } from "./truck-physics";

/** Publish rate for the local truck state (ms). */
const PUBLISH_MS = 1000 / 12;
/** How long we wait after everyone finished before showing results (ms). */
const RESULTS_GRACE_MS = 3000;
/** Hard timeout for the whole race (ms). */
const RACE_TIMEOUT_MS = 10 * 60 * 1000;
/** Bot user ids are synthetic: bot_<slot>. */
export function botUserId(slot: number): string {
  return `bot_${slot}`;
}

/** Total race time for results, in ms. */
export interface RaceResult {
  timeMs: number;
  bestLapMs: number | null;
  laps: number;
}

export interface RaceRankView {
  id: string;
  name: string;
  isBot: boolean;
  finished: boolean;
  totalTimeMs: number;
  bestLapMs: number | null;
  position: number;
}

/**
 * 3D race scene: a brewery-yard circuit with walls and obstacles, the
 * player's beer truck driven by keyboard or touch, online opponents
 * (interpolated from race_states) and deterministic bot trucks.
 */
export class RaceScene extends Phaser.Scene {
  private world!: Phaser.GameObjects.World3D;
  private track!: TrackData;
  private truck!: TruckMesh;
  private state!: TruckState;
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
  private publishAccum = 0;
  private dust!: Phaser.GameObjects.ParticleEmitter3D;

  // Power-ups.
  private pickups!: Array<{
    id: PowerUpId;
    spot: { x: number; z: number };
    billboard: Phaser.GameObjects.Billboard3D;
    respawnAt: number;
    available: boolean;
  }>;
  private slot: ActiveEffect | null = null;
  private squashUntil = 0;
  private onUsePowerUp: (() => void) | null = null;

  // Online mode.
  private raceId: string | null = null;
  private myUserId: string | null = null;
  private botSeed = 1;
  private botCount = 0;
  private bots: BotDriver[] = [];
  private botMeshes: TruckMesh[] = [];
  private remotes = new Map<string, ReturnType<typeof createRemoteTruck>>();
  private remoteMeshes = new Map<string, TruckMesh>();
  private remoteNames = new Map<string, string>();
  private unsubStates: (() => void) | null = null;
  private raceFinishedAt: number | null = null;

  constructor() {
    super("RaceScene");
  }

  init(): void {
    const data = takeRaceSession();
    this.track = getTrack(data.trackId);
    this.raceId = data.raceId ?? null;
    this.botSeed = data.botSeed ?? 1;
    this.botCount = data.botCount ?? 0;
    this.myUserId = data.myUserId ?? pb.authStore.record?.id ?? null;
  }

  preload(): void {
    // World textures (tileable, generated with nano banana).
    if (!this.textures.exists("tex-grass"))
      this.load.image("tex-grass", "/sprites/ground-grass.jpg");
    if (!this.textures.exists("tex-oak")) this.load.image("tex-oak", "/sprites/barrel-oak.jpg");
    if (!this.textures.exists("tex-crate")) this.load.image("tex-crate", "/sprites/crate-wood.jpg");
    if (!this.textures.exists("tex-cab")) this.load.image("tex-cab", "/sprites/truck-cab.jpg");
    if (!this.textures.exists("tex-asphalt"))
      this.load.image("tex-asphalt", "/sprites/road-asphalt.jpg");
    if (!this.textures.exists("tex-finish-light"))
      this.load.image("tex-finish-light", "/sprites/finish-light.jpg");
    if (!this.textures.exists("tex-finish-dark"))
      this.load.image("tex-finish-dark", "/sprites/finish-dark.jpg");
    if (!this.textures.exists("sky-dusk")) this.load.image("sky-dusk", "/sprites/sky-dusk.jpg");
    if (!this.textures.exists("hop-sprite"))
      this.load.image("hop-sprite", "/sprites/powerup-lupulo.jpg");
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
    // Brewpub nocturno: warm taproom light over the yard.
    this.world.setAmbientColor(0x4a3d2a);
    this.world.setDirectionalLight(-0.5, -1, -0.35, 0xffd9a0, 1.15);
    this.world.setFog(0x241c10, 50, 160);
    // Sky: dusk panorama instead of a flat color.
    this.world.setSky("sky-dusk");
    // Shadows from the directional light (8 MB GPU at 1024).
    this.world.setShadows(60, 1024);

    // Floor spanning the whole circuit: textured grass with repeat.
    const b = this.track.bounds;
    const floorW = b.maxX - b.minX;
    const floorD = b.maxZ - b.minZ;
    const floor = this.world.addPlane(
      (b.minX + b.maxX) / 2,
      0,
      (b.minZ + b.maxZ) / 2,
      floorW,
      floorD,
    );
    floor.setTexture("tex-grass").setTextureRepeat(10, 7);

    // Race track: an asphalt ring between two rectangular loops, laid as four
    // long asphalt strips (width ROAD_W) inset from the walls, so the driveable
    // ring reads as a real circuit and the inner/outer grass as runoff.
    const ROAD_W = 10; // asphalt width in world units
    const inset = 4; // asphalt edge distance from the walls
    const ringOuter = {
      minX: b.minX + inset,
      minZ: b.minZ + inset,
      maxX: b.maxX - inset,
      maxZ: b.maxZ - inset,
    };
    const asphalt = (x: number, z: number, w: number, d: number) => {
      this.world
        .addPlane(x, 0.02, z, w, d)
        .setTexture("tex-asphalt")
        .setTextureRepeat(Math.max(w / 8, 1), Math.max(d / 8, 1));
    };
    // North and south straights.
    asphalt(
      (ringOuter.minX + ringOuter.maxX) / 2,
      ringOuter.minZ,
      ringOuter.maxX - ringOuter.minX,
      ROAD_W,
    );
    asphalt(
      (ringOuter.minX + ringOuter.maxX) / 2,
      ringOuter.maxZ,
      ringOuter.maxX - ringOuter.minX,
      ROAD_W,
    );
    // East and west straights (connecting the corners).
    asphalt(
      ringOuter.minX,
      (ringOuter.minZ + ringOuter.maxZ) / 2,
      ROAD_W,
      ringOuter.maxZ - ringOuter.minZ - ROAD_W * 2,
    );
    asphalt(
      ringOuter.maxX,
      (ringOuter.minZ + ringOuter.maxZ) / 2,
      ROAD_W,
      ringOuter.maxZ - ringOuter.minZ - ROAD_W * 2,
    );

    // Start/finish line at the spawn edge: a checkered decal strip across the road.
    const finishZ = this.track.spawn.z;
    for (let i = 0; i < 8; i++) {
      const x = ringOuter.minX + 4 + i * ((ringOuter.maxX - ringOuter.minX - 8) / 7);
      this.world
        .addQuad(
          x,
          0.03,
          finishZ,
          (ringOuter.maxX - ringOuter.minX - 8) / 7,
          2.4,
          undefined,
          undefined,
        )
        .setTexture(i % 2 === 0 ? "tex-finish-light" : "tex-finish-dark")
        .setLighting(false);
    }

    // Walls: textured oak planks.
    const wallH = 1.4;
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;
    this.world
      .addBox(cx, wallH / 2, b.minZ - 0.5, floorW + 2, wallH, 1)
      .setTexture("tex-oak")
      .setTextureRepeat(floorW / 3, 0.5);
    this.world
      .addBox(cx, wallH / 2, b.maxZ + 0.5, floorW + 2, wallH, 1)
      .setTexture("tex-oak")
      .setTextureRepeat(floorW / 3, 0.5);
    this.world
      .addBox(b.minX - 0.5, wallH / 2, cz, 1, wallH, floorD + 2)
      .setTexture("tex-oak")
      .setTextureRepeat(floorD / 3, 0.5);
    this.world
      .addBox(b.maxX + 0.5, wallH / 2, cz, 1, wallH, floorD + 2)
      .setTexture("tex-oak")
      .setTextureRepeat(floorD / 3, 0.5);

    // Obstacles: stacked beer crates (decorated).
    for (const o of this.track.obstacles) {
      buildCrateStack(this.world, o);
    }

    // Checkpoints: glowing keg lathe + halo cone.
    // Keg lathe geometry (built once, reused by all 3 checkpoints; createLathe
    // warns and returns the existing geometry when the key is already in use).
    this.world.createLathe(
      "keg-geo",
      [0, 0, 0.5, 0, 0.62, 0.35, 0.62, 0.7, 0.5, 1.05, 0, 1.05],
      12,
    );
    this.track.checkpoints.forEach((cp, i) => {
      // Keg: lathe barrel with hoops (real beer keg silhouette).
      const keg = this.world
        .addMesh(cp.x, 0, cp.z, "keg-geo")
        .setTexture("tex-oak")
        .setTint([0xf5a623, 0x7aba6a, 0xd06845][i % 3] ?? 0xf5a623);
      keg.setCastShadow(true);
      // Halo ring above (glow marker).
      const halo = this.world.addCone(cp.x, 3.2, cp.z, 1, 0.5, undefined, undefined, 12);
      halo.setLighting(false);
      halo.setTransparent();
      halo.setAlpha(0.5);
    });

    // Circuit dressing: finish arch, floodlight towers, wall bunting.
    buildFinishArch(this.world, this.track);
    buildLightTowers(this.world, this.track);
    buildBunting(this.world, this.track);

    // Power-up pickups at fixed zones (2 per side of the circuit).
    const pickupSpots = [
      { x: -25, z: 0 },
      { x: 25, z: 0 },
      { x: 0, z: 20 },
      { x: 0, z: -20 },
    ];
    const powerupIds: PowerUpId[] = ["lupulo", "malta", "agua", "levadura"];
    // Preload every power-up sprite up front (loader batches them).
    for (const id of powerupIds) {
      const key = POWERUPS[id].sprite.replace("/sprites/", "pu-");
      if (!this.textures.exists(key)) {
        this.load.image(key, POWERUPS[id].sprite);
      }
    }
    if (!this.load.isLoading()) this.load.start();
    this.pickups = pickupSpots.map((spot, i) => {
      const id = powerupIds[i % powerupIds.length]!;
      const textureKey = POWERUPS[id].sprite.replace("/sprites/", "pu-");
      const billboard = this.world.addBillboard(spot.x, 1.4, spot.z, textureKey);
      billboard.setSize(2.2, 2.2);
      billboard.setCastShadow(true);
      return { id, spot, billboard, respawnAt: 0, available: true };
    });

    // Player truck on the grid.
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

    // Deterministic bots fill the grid.
    const slots = this.online ? this.botCount : this.track.botSpawns.length;
    for (let slot = 0; slot < slots; slot++) {
      const spawn = this.track.botSpawns[slot % this.track.botSpawns.length]!;
      const bot = createBot({
        seed: this.botSeed,
        slot,
        spawn: { x: spawn.x, z: spawn.z, heading: spawn.heading },
      });
      this.bots.push(bot);
      const mesh = buildTruck(this.world, spawn.x, spawn.z, spawn.heading, 0x9a3a3a);
      this.botMeshes.push(mesh);
      this.remoteNames.set(botUserId(slot), `Bot ${slot + 1}`);
    }

    this.world.addLight(0, 20, 0, 120, 0xffd9a0, 0.9);

    // Dust trail behind the player truck (GPU particles, one draw call).
    this.dust = this.world.addParticles(0, 0.2, 0, "hop-sprite", {
      frame: undefined,
      lifespan: { min: 500, max: 900 },
      frequency: 45,
      speed: { min: 0.4, max: 1.1 },
      direction: { x: 0, y: 0, z: 1 },
      spread: 22,
      size: { start: 0.35, end: 0.05 },
      alpha: { start: 0.5, end: 0 },
      tint: { start: 0xbfa87a, end: 0x8a7a5a },
      blendMode: "NORMAL",
      maxParticles: 50,
    });
    this.dust.startFollow(this.truck.container, 0, 0, 1.6);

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

    // Use power-up with Space (desktop) or the HUD button (mobile).
    this.input.keyboard?.on("keydown-SPACE", () => {
      this.usePowerUp();
    });
    this.onUsePowerUp = () => this.usePowerUp();
    window.addEventListener("btr-use-powerup", this.onUsePowerUp);

    this.lapTracker = createLapTracker(this.track);
    this.raceStart = this.time.now;
    this.lapStart = this.time.now;

    // Subscribe to remote humans' states in online mode.
    if (this.online && this.raceId) {
      void this.subscribeStates();
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubStates?.();
      this.unsubStates = null;
      if (this.onUsePowerUp) window.removeEventListener("btr-use-powerup", this.onUsePowerUp);
    });
  }

  private get online(): boolean {
    return this.raceId !== null;
  }

  /** Subscribes to race_states for this race and spawns remote meshes. */
  private async subscribeStates(): Promise<void> {
    try {
      const un = await pb.collection("race_states").subscribe("*", (e) => {
        const event = recordEventSchema.safeParse(e);
        if (!event.success) return;
        if (event.data.action === "delete") {
          const id = String(event.data.record.id ?? "");
          this.remotes.delete(id);
          this.remoteMeshes.get(id)?.container.destroy();
          this.remoteMeshes.delete(id);
          return;
        }
        const state = raceStateSchema.safeParse(event.data.record);
        if (!state.success) return;
        if (state.data.user === this.myUserId) return; // own echo
        if (state.data.race !== this.raceId) return; // other race
        const userId = state.data.user;
        let remote = this.remotes.get(userId);
        if (!remote) {
          remote = createRemoteTruck();
          this.remotes.set(userId, remote);
          const mesh = buildTruck(
            this.world,
            state.data.x,
            state.data.z,
            state.data.heading,
            0x3a6ea5,
          );
          this.remoteMeshes.set(userId, mesh);
          void this.fetchName(userId);
        }
        remote.push(sampleFromState(state.data));
      });
      this.unsubStates = un;
    } catch {
      // Offline or no permission: race continues solo.
    }
  }

  /** Resolves the display name of a remote human via player_names. */
  private async fetchName(userId: string): Promise<void> {
    try {
      const row = await pb.collection("player_names").getOne(userId);
      const name = String(row.name ?? userId);
      this.remoteNames.set(userId, name);
    } catch {
      // Keep the raw id.
    }
  }

  update(time: number, delta: number): void {
    if (!this.truck) return;
    if (this.finished) return;
    const seconds = delta / 1000;
    const now = time - this.raceStart;

    // Expire the power-up slot.
    if (this.slot && !isActive(this.slot, now)) {
      this.slot = null;
    }

    const input = this.readInput();
    const next = stepTruck(this.state, input, this.track, seconds, {
      maxSpeedMultiplier: speedMultiplier(this.slot, now),
    });
    this.state = next;

    // Sync the local mesh (+ growth scale from Levadura).
    const scale = isGrown(this.slot, now) ? GROWTH_FACTOR : 1;
    this.truck.container.x = next.x;
    this.truck.container.z = next.z;
    this.truck.container.rotationY = next.heading;
    this.truck.container.setScale(scale, scale, scale);
    const roll = (next.speed * seconds) / 0.35;
    for (const wheel of this.truck.wheels) {
      wheel.rotationX -= roll;
    }

    // Pickups: proximity + respawn.
    this.stepPickups(next.x, next.z, now);

    // Chase camera: lerp behind the truck, clamped height.
    const cam = this.world.camera;
    const heading = next.heading;
    const camDist = 9;
    const camHeight = 4.5;
    const sin = Math.sin(heading);
    const cos = Math.cos(heading);
    const targetX = next.x + sin * camDist;
    const targetZ = next.z + cos * camDist;
    const targetY = Math.max(camHeight, 3);
    const lerp = 1 - Math.pow(0.001, seconds);
    cam.setPosition(
      cam.x + (targetX - cam.x) * lerp,
      cam.y + (targetY - cam.y) * lerp,
      cam.z + (targetZ - cam.z) * lerp,
    );
    cam.lookAt(next.x, 1, next.z);

    // Bots step deterministically (always, both offline and online).
    this.stepBots(time, seconds);

    // Remote humans interpolation.
    this.stepRemotes();

    // Laps.
    const point: Vec2 = { x: next.x, z: next.z };
    const res = progressLap(this.lapTracker, point, this.track.checkpoints);
    if (res.lapCompleted) {
      const lapMs = time - this.lapStart;
      if (this.bestLapMs === null || lapMs < this.bestLapMs) this.bestLapMs = lapMs;
      this.lapStart = time;
    }
    this.lapTracker = res.tracker;

    const iFinished = this.lapTracker.finished;
    if (iFinished && this.raceFinishedAt === null) {
      this.raceFinishedAt = time;
    }

    // Ranking over humans + bots.
    const rank = this.buildRank(time);

    // Results grace: after the local player finished, wait for the rest (or timeout).
    if (this.raceFinishedAt !== null && time - this.raceFinishedAt > RESULTS_GRACE_MS) {
      this.finishRace(time, rank);
      return;
    }
    if (time - this.raceStart > RACE_TIMEOUT_MS) {
      this.finishRace(time, rank);
      return;
    }

    // Publish my state at ~12 Hz (online mode, before finishing).
    if (this.online && !iFinished) {
      this.publishAccum += delta;
      if (this.publishAccum >= PUBLISH_MS) {
        this.publishAccum = 0;
        void this.publishState(next, rank);
      }
    }

    // HUD updates throttled to ~10 Hz.
    this.hudAccum += delta;
    if (this.hudAccum >= 100) {
      this.hudAccum = 0;
      const myEntry = rank.entries.find((e) => e.id === this.myUserId);
      useRaceStore.getState().setHud({
        lap: this.lapTracker.lap,
        checkpointIndex: this.lapTracker.checkpointIndex,
        timeMs: time - this.raceStart,
        position: myEntry ? (rank.positions.get(this.myUserId ?? "") ?? 1) : 1,
        truckX: next.x,
        truckZ: next.z,
        speed: Math.round(Math.abs(next.speed) * 10),
      });
      useRaceStore.getState().setRanking(rank.views);
    }

    // Demo store keeps working for the shared HUD speed widget.
    useGameStore.getState().setSpeed(Math.round(Math.abs(next.speed) * 10));
  }

  private stepBots(time: number, seconds: number): void {
    const elapsedMs = time - this.raceStart;
    const now = time - this.raceStart;
    const grown = isGrown(this.slot, now);
    const reach = 2.5 * GROWTH_FACTOR;
    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];
      if (!bot) continue;
      const res = stepBot(bot, this.track, seconds, elapsedMs);
      this.bots[i] = res.driver;
      const mesh = this.botMeshes[i];
      if (mesh) {
        if (grown && !res.driver.finished) {
          const d = Math.hypot(
            res.driver.state.x - this.state.x,
            res.driver.state.z - this.state.z,
          );
          if (d <= reach) {
            // Squashed: blue tint until the squash window ends.
            mesh.container.setTint(0x7ad0ff);
            const until = this.squashUntil;
            void this.time.delayedCall(Math.max(SQUASH_MS, until - now) || SQUASH_MS, () =>
              mesh.container.setTint(0xffffff),
            );
          }
        }
        mesh.container.x = res.driver.state.x;
        mesh.container.z = res.driver.state.z;
        mesh.container.rotationY = res.driver.state.heading;
        const roll = (res.driver.state.speed * seconds) / 0.35;
        for (const wheel of mesh.wheels) {
          wheel.rotationX -= roll;
        }
      }
    }
  }

  private stepRemotes(): void {
    const now = Date.now();
    for (const [id, remote] of this.remotes) {
      const view = remote.sample(now);
      if (!view) continue;
      this.applyRemoteView(id, view);
    }
  }

  private applyRemoteView(id: string, view: RemoteView): void {
    let mesh = this.remoteMeshes.get(id);
    if (!mesh) {
      mesh = buildTruck(this.world, view.x, view.z, view.heading, 0x3a6ea5);
      this.remoteMeshes.set(id, mesh);
    }
    mesh.container.x = view.x;
    mesh.container.z = view.z;
    mesh.container.rotationY = view.heading;
    // Disconnected: fade the truck out.
    mesh.container.setAlpha?.(view.disconnected ? 0.35 : 1);
    void view.finished;
  }

  /** Builds the live ranking over the local player, remote humans and bots. */
  private buildRank(time: number): {
    entries: RankEntry[];
    positions: Map<string, number>;
    views: RaceRankView[];
  } {
    const entries: RankEntry[] = [];
    const nextCp = (idx: number): Vec2 | null =>
      this.track.checkpoints[idx] ?? this.track.checkpoints[0] ?? null;

    entries.push({
      id: this.myUserId ?? "me",
      name: "You",
      finished: this.lapTracker.finished,
      lap: this.lapTracker.lap,
      checkpointIndex: this.lapTracker.checkpointIndex,
      point: { x: this.state.x, z: this.state.z },
      nextCheckpoint: nextCp(this.lapTracker.checkpointIndex),
      totalTimeMs: time - this.raceStart,
      bestLapMs: this.bestLapMs,
    });

    for (const [userId, remote] of this.remotes) {
      const view = remote.sample();
      if (!view) continue;
      entries.push({
        id: userId,
        name: this.remoteNames.get(userId) ?? userId,
        finished: view.finished,
        lap: view.lap,
        checkpointIndex: view.checkpointIndex,
        point: { x: view.x, z: view.z },
        nextCheckpoint: view.finished ? null : nextCp(view.checkpointIndex),
        totalTimeMs: time - this.raceStart,
        bestLapMs: null,
      });
    }

    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];
      if (!bot) continue;
      entries.push({
        id: botUserId(i),
        name: this.remoteNames.get(botUserId(i)) ?? `Bot ${i + 1}`,
        finished: bot.finished,
        lap: bot.lap,
        checkpointIndex: bot.checkpointIndex,
        point: { x: bot.state.x, z: bot.state.z },
        nextCheckpoint: bot.finished ? null : nextCp(bot.checkpointIndex),
        totalTimeMs: bot.finished ? bot.totalTimeMs : time - this.raceStart,
        bestLapMs: bot.bestLapMs,
      });
    }

    const ranked = rankRacers(entries);
    const positions = new Map<string, number>();
    const views: RaceRankView[] = [];
    ranked.forEach((e, idx) => {
      positions.set(e.id, idx + 1);
      views.push({
        id: e.id,
        name: e.name,
        isBot: e.id.startsWith("bot_"),
        finished: e.finished,
        totalTimeMs: e.totalTimeMs,
        bestLapMs: e.bestLapMs,
        position: idx + 1,
      });
    });
    return { entries, positions, views };
  }

  /** Publishes the local truck state to race_states (upsert by composite id). */
  private async publishState(
    next: TruckState,
    rank: {
      positions: Map<string, number>;
    },
  ): Promise<void> {
    if (!this.raceId || !this.myUserId) return;
    const payload = {
      race: this.raceId,
      user: this.myUserId,
      x: Math.round(next.x * 100) / 100,
      z: Math.round(next.z * 100) / 100,
      heading: Math.round(next.heading * 1000) / 1000,
      speed: Math.round(next.speed * 100) / 100,
      lap: this.lapTracker.lap,
      checkpointIndex: this.lapTracker.checkpointIndex,
      position: rank.positions.get(this.myUserId) ?? 1,
      finished: this.lapTracker.finished,
    };
    try {
      await pb.collection("race_states").create(payload);
    } catch {
      try {
        const existing = await pb
          .collection("race_states")
          .getFirstListItem(`race = '${this.raceId}' && user = '${this.myUserId}'`);
        await pb.collection("race_states").update(existing.id, payload);
      } catch {
        // dropped frame; the next publish succeeds
      }
    }
  }

  /** Finalizes the race: writes results, updates stats, shows the podium. */
  private finishRace(
    time: number,
    rank: {
      entries: RankEntry[];
      positions: Map<string, number>;
      views: RaceRankView[];
    },
  ): void {
    this.finished = true;
    const myTime = time - this.raceStart;
    const result: RaceResult = {
      timeMs: myTime,
      bestLapMs: this.bestLapMs,
      laps: 3,
    };
    useRaceStore.getState().setResult(result);
    useRaceStore.getState().setRanking(rank.views);
    useRaceStore.getState().setFinished(true);

    if (!this.online) return;

    const myUserId = this.myUserId;
    const myPosition = rank.positions.get(myUserId ?? "") ?? rank.views.length;
    void this.writeMyResults(myUserId, myPosition, myTime, this.bestLapMs);
    void this.writeBotResults(rank.entries);
    void this.updatePlayerStats(myPosition, myTime, this.bestLapMs);
  }

  /** Writes the local human's race_result and marks their race_state finished. */
  private async writeMyResults(
    userId: string | null,
    position: number,
    timeMs: number,
    bestLapMs: number | null,
  ): Promise<void> {
    if (!this.raceId || !userId) return;
    try {
      await pb.collection("race_results").create({
        race: this.raceId,
        user: userId,
        position,
        timeMs: Math.round(timeMs),
      });
    } catch {
      // unique (race,user) may already exist from a previous finish; fine.
    }
    try {
      const stateId = `${this.raceId}_${userId}`;
      await pb.collection("race_states").update(stateId, {
        finished: true,
        position,
        lap: 3,
      });
    } catch {
      // best effort
    }
    void bestLapMs;
  }

  /** Host-side: persists bot results (idempotent per race+user). */
  private async writeBotResults(entries: RankEntry[]): Promise<void> {
    if (!this.raceId) return;
    // Only the first human by rank persists bots to avoid duplicates.
    const humans = entries.filter((e) => !e.id.startsWith("bot_"));
    const host = rankedFirst(humans, this.myUserId);
    if (host !== (this.myUserId ?? "me")) return;
    for (const e of entries) {
      if (!e.id.startsWith("bot_")) continue;
      const botIdx = Number(e.id.slice(4)) || 0;
      const bot = this.bots[botIdx];
      if (!bot || !bot.finished) continue;
      const position = rankRacers(entries).findIndex((x) => x.id === e.id) + 1;
      const timeMs = Math.round(e.totalTimeMs);
      try {
        await pb.collection("race_results").create({
          race: this.raceId,
          user: e.id,
          position,
          timeMs,
        });
      } catch {
        // already persisted (unique race+user); fine
      }
    }
  }

  /** Updates the local player's aggregated stats (self write). */
  private async updatePlayerStats(
    position: number,
    timeMs: number,
    bestLapMs: number | null,
  ): Promise<void> {
    const userId = this.myUserId;
    if (!userId) return;
    try {
      let stats: Record<string, unknown> | null = null;
      try {
        stats = await pb.collection("player_stats").getFirstListItem(`user = '${userId}'`);
      } catch {
        stats = null;
      }
      if (stats) {
        const races = Number(stats.races ?? 0) + 1;
        const wins = Number(stats.wins ?? 0) + (position === 1 ? 1 : 0);
        const podiums = Number(stats.podiums ?? 0) + (position <= 3 ? 1 : 0);
        const prevBest = Number(stats.bestTimeMs ?? 0);
        const bestTimeMs =
          bestLapMs !== null && (prevBest === 0 || timeMs < prevBest)
            ? Math.round(timeMs)
            : prevBest;
        await pb.collection("player_stats").update(String(stats.id), {
          races,
          wins,
          podiums,
          bestTimeMs,
        });
      } else {
        await pb.collection("player_stats").create({
          user: userId,
          races: 1,
          wins: position === 1 ? 1 : 0,
          podiums: position <= 3 ? 1 : 0,
          bestTimeMs: bestLapMs !== null ? Math.round(timeMs) : 0,
        });
      }
    } catch {
      // best effort
    }
  }

  /** Closes the room and cleans race_states (host only, best effort). */
  async closeRace(): Promise<void> {
    if (!this.raceId) return;
    try {
      const race = await pb.collection("races").getOne(this.raceId);
      const roomId = race?.room;
      if (typeof roomId === "string") {
        await pb.collection("rooms").update(roomId, { status: "closed" });
      }
    } catch {
      // best effort
    }
    try {
      const states = await pb.collection("race_states").getList(1, 50, {
        filter: `race = '${this.raceId}'`,
      });
      for (const s of states.items) {
        void pb
          .collection("race_states")
          .delete(s.id)
          .catch(() => {});
      }
    } catch {
      // best effort
    }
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
    return { steer, throttle };
  }

  /** Proximity pickup + respawn for the power-up billboards. */
  private stepPickups(px: number, pz: number, now: number): void {
    for (const p of this.pickups) {
      if (!p.available) {
        if (now >= p.respawnAt) {
          p.available = true;
          p.billboard.setVisible(true);
        }
        continue;
      }
      const dx = p.spot.x - px;
      const dz = p.spot.z - pz;
      if (dx * dx + dz * dz <= PICKUP_RADIUS * PICKUP_RADIUS) {
        p.available = false;
        p.respawnAt = now + PICKUP_RESPAWN_MS;
        p.billboard.setVisible(false);
        this.slot = pickupPowerUp(this.slot, p.id, now);
        useRaceStore.getState().setPowerUp(p.id);
      }
    }
  }

  /** Uses the current power-up (Space key or HUD button). */
  usePowerUp(): void {
    const now = this.time.now - this.raceStart;
    if (!this.slot || !isActive(this.slot, now)) return;
    const id = this.slot.id;

    if (id === "agua") {
      // Frontal spray: slow down rivals (remotes + bots) inside the cone.
      const hits: Array<{ mesh: TruckMesh }> = [];
      for (const [userId, remote] of this.remotes) {
        const view = remote.sample();
        if (!view) continue;
        const mesh = this.remoteMeshes.get(userId);
        if (!mesh) continue;
        if (
          inSprayCone(
            { x: view.x, z: view.z },
            { x: this.state.x, z: this.state.z },
            this.state.heading,
          )
        ) {
          hits.push({ mesh });
        }
      }
      for (let i = 0; i < this.bots.length; i++) {
        const bot = this.bots[i];
        const mesh = this.botMeshes[i];
        if (!bot || !mesh) continue;
        if (
          inSprayCone(
            { x: bot.state.x, z: bot.state.z },
            { x: this.state.x, z: this.state.z },
            this.state.heading,
          )
        ) {
          hits.push({ mesh });
        }
      }
      for (const hit of hits) {
        hit.mesh.container.setTint(0x7ad0ff);
        void this.time.delayedCall(SPRAY_DURATION_MS, () => hit.mesh.container.setTint(0xffffff));
      }
    }

    // Consume the slot (agua is instant; timed ones keep running).
    if (id === "agua") {
      this.slot = null;
      useRaceStore.getState().setPowerUp(null);
    }
  }
}

/** First human by rank: the one who persists bot results. */
function rankedFirst(humans: RankEntry[], myUserId: string | null): string {
  if (humans.length === 0) return myUserId ?? "me";
  return humans[0]?.id ?? myUserId ?? "me";
}

/**
 * Creates the Phaser game for the race scene on the given parent.
 *
 * @example
 * const game = createRaceGame(parent); // session via setRaceSession()
 */
export function createRaceGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: 800,
    height: 600,
    backgroundColor: "#1f1a12",
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [RaceScene],
  });
}
