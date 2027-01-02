import Phaser from "phaser";

import { pb, recordEventSchema, raceStateSchema } from "../lib/pb";
import { serverNow } from "../lib/server-clock";
import { useGameStore } from "../stores/use-game-store";
import { useRaceStore } from "../stores/use-race-store";
import { createBot, stepBot, type BotDriver } from "./bot-driver";
import { botVehicle, getVehicle, type VehicleDef } from "./vehicles";
import { createJumpTrack, stepJumpTrack, type JumpTrack } from "./jump";
import {
  GROWTH_FACTOR,
  MALTA_SPEED,
  MALTA_STUN_MS,
  MALTA_TTL_MS,
  PICKUP_RADIUS,
  PICKUP_RESPAWN_MS,
  POWERUP_IDS,
  POWERUPS,
  PUDDLE_MS,
  PUDDLE_RADIUS,
  inPuddle,
  isActive,
  isGrown,
  makeEffect,
  maltaHits,
  maltaStep,
  pickup as pickupPowerUp,
  speedMultiplier,
  tickEffects,
  type ActiveEffect,
  type PowerUpId,
} from "./powerups";
import { RACE_READY_TIMEOUT_MS, RACE_START_LEAD_MS, takeRaceSession } from "./race-session";
import { buildBunting, buildCrateStack, buildLightTowers } from "./scenery";
import {
  finishGate,
  createLapTracker,
  LAPS_TO_FINISH,
  progressLap,
  type LapState,
} from "./lap-tracker";
import { rankRacers, type RankEntry } from "./race-ranking";
import { createRemoteTruck, sampleFromState, type RemoteView } from "./remote-truck";
import {
  ARCH_POST_SIZE,
  CP_POST_SIZE,
  getTrack,
  POST_CLEARANCE,
  START_LINE_OFFSET,
  type TrackData,
  type Vec2,
} from "./track";
import { buildVehicle } from "./truck-builder";
import { fadeTruck, tintTruck, type TruckMesh } from "./truck-builder";
import {
  resolveTruckPair,
  resolveTruckWithFixed,
  stepTruck,
  type TruckInput,
  type TruckState,
} from "./truck-physics";
import { getTouchInput } from "./touch-input";
import { setCountdown } from "./countdown";

/** Publish rate for the local truck state (ms). */
const PUBLISH_MS = 1000 / 12;
/** Pre-race countdown: 3, 2, 1, GO before the clock starts. */
const COUNTDOWN_MS = 3000;
/** Fixed bot simulation step (ms) and catch-up cap per frame. */
const BOT_STEP_MS = 1000 / 60;
const MAX_BOT_STEPS_PER_FRAME = 600;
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
  private lapStartAt = 0;
  private raceStart = 0;
  /** Shared race start instant (epoch ms): the race clock every client agrees on. */
  private raceStartAt = 0;
  /** Shared start read from the race record (null = local/offline race). */
  private sharedStartAt: number | null = null;
  /** My finish instant on the shared race clock (ms). */
  private myFinishTimeMs: number | null = null;
  private bestLapMs: number | null = null;
  private finished = false;
  private keys?: Record<
    "W" | "A" | "S" | "D" | "UP" | "LEFT" | "DOWN" | "RIGHT",
    Phaser.Input.Keyboard.Key
  >;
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
  /** Timed effects active on the local truck (turbo, growth). */
  private effects: ActiveEffect[] = [];
  /** Malta bombs in flight (client-local). */
  private bombs: Array<{
    mesh: Phaser.GameObjects.Mesh3D;
    x: number;
    z: number;
    vx: number;
    vz: number;
    bornAt: number;
  }> = [];
  /** Puddles laid on the ground by Agua. */
  private puddles: Array<{
    mesh: Phaser.GameObjects.Mesh3D;
    x: number;
    z: number;
    r: number;
    until: number;
  }> = [];
  /** Remote player stun windows from malta hits (expiry per user id). */
  private remoteStuns = new Map<string, number>();
  /** Remote humans already re-ranked into my final podium after my finish. */
  private finalRanked = new Set<string>();
  /** Position last persisted to race_results (-1 = not persisted yet). */
  private persistedPosition: number | null = null;
  private resultRecordId: string | null = null;
  /** Serialized position/stat reconciliation after my finish. */
  private positionChain: Promise<void> = Promise.resolve();
  /** Local truck stun window (malta hit): input neutralized and forced stop. */
  private stunUntil = 0;
  private onUsePowerUp: (() => void) | null = null;

  // Online mode.
  private raceId: string | null = null;
  private myUserId: string | null = null;
  /** The player's ride (Phase 12), resolved from the PB user record. */
  private myVehicle: VehicleDef = getVehicle();
  private botSeed = 1;
  private botCount = 0;
  private bots: BotDriver[] = [];
  /** Active jump per bot (parallel to bots). */
  private botJumps: JumpTrack[] = [];
  /** Jump height per bot (parallel to bots). */
  private botJumpY: number[] = [];
  /** Fixed-step simulation clock for bots (ms since race start). */
  private botSimMs = 0;
  /** Jump state of the local truck (climbing ramp or airborne). */
  private jumpTrack: JumpTrack = createJumpTrack();
  private botMeshes: TruckMesh[] = [];
  private remotes = new Map<string, ReturnType<typeof createRemoteTruck>>();
  /** Cached race_states record id: created once per race, updated afterwards. */
  private stateId: string | null = null;
  private remoteMeshes = new Map<string, TruckMesh>();
  private remoteNames = new Map<string, string>();
  private unsubStates: (() => void) | null = null;

  // Pre-start load handshake (online races without startAt on the record yet).
  private isHost = false;
  private hostReady = false;
  private hostStarting = false;
  private expectedPlayers = new Set<string>();
  private loadedPlayers = new Set<string>();
  private hostTimer: number | null = null;
  private startFallbackTimer: number | null = null;
  private unsubRaces: (() => void) | null = null;

  constructor() {
    super("RaceScene");
  }

  init(): void {
    const data = takeRaceSession();
    this.track = getTrack(data.trackId);
    this.raceId = data.raceId ?? null;
    this.botSeed = data.botSeed ?? 1;
    this.botCount = data.botCount ?? (data.raceId ? 0 : 7);
    this.myUserId = data.myUserId ?? pb.authStore.record?.id ?? null;
    this.sharedStartAt = typeof data.startAt === "number" && data.startAt > 0 ? data.startAt : null;
  }

  preload(): void {
    // World textures (tileable, generated with nano banana) + power-up sprites
    // loaded UP FRONT so billboards never bind the missing texture.
    // Floor and sky come from the active track's theme.
    const theme = this.track.theme;
    if (!this.textures.exists(theme.floorKey)) this.load.image(theme.floorKey, theme.floorSrc);
    if (!this.textures.exists(theme.skyKey)) this.load.image(theme.skyKey, theme.skySrc);
    if (!this.textures.exists("tex-oak")) this.load.image("tex-oak", "/sprites/barrel-oak.jpg");
    if (!this.textures.exists("tex-crate")) this.load.image("tex-crate", "/sprites/crate-wood.jpg");
    if (!this.textures.exists("tex-cab")) this.load.image("tex-cab", "/sprites/truck-cab.jpg");
    // Phase 12 vehicle livery textures.
    if (!this.textures.exists("tex-truck-box"))
      this.load.image("tex-truck-box", "/sprites/tex-truck-box.jpg");
    if (!this.textures.exists("tex-gt-gold"))
      this.load.image("tex-gt-gold", "/sprites/tex-gt-gold.jpg");
    if (!this.textures.exists("tex-keg")) this.load.image("tex-keg", "/sprites/tex-keg.jpg");
    if (!this.textures.exists("tex-asphalt"))
      this.load.image("tex-asphalt", "/sprites/road-asphalt.jpg");
    if (!this.textures.exists("tex-finish-light"))
      this.load.image("tex-finish-light", "/sprites/finish-light.jpg");
    if (!this.textures.exists("tex-finish-dark"))
      this.load.image("tex-finish-dark", "/sprites/finish-dark.jpg");
    for (const id of ["lupulo", "malta", "agua", "levadura"] as const) {
      const key = `pu-src-${id}`;
      if (!this.textures.exists(key)) this.load.image(key, POWERUPS[id].sprite);
    }
    // Hop rows (hops-hills only) are loaded up front with the other textures.
    if (this.track.rows?.length && !this.textures.exists("tex-hops-row"))
      this.load.image("tex-hops-row", "/sprites/hops-row.jpg");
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
    // Lighting, fog, sky and floor all come from the active track's theme.
    const theme = this.track.theme;
    this.world.setAmbientColor(theme.ambient);
    this.world.setDirectionalLight(-0.5, -1, -0.35, theme.sun, 1.15);
    this.world.setFog(theme.fog, 50, 160);
    this.world.setSky(theme.skyKey);
    // Shadows from the directional light (8 MB GPU at 1024).
    this.world.setShadows(60, 1024);

    // Floor spanning the whole circuit: themed texture with repeat.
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
    floor.setTexture(theme.floorKey).setTextureRepeat(theme.floorRepeat[0], theme.floorRepeat[1]);

    // Race track: asphalt laid as data-driven strips (straight or rotated),
    // so curves and multiple track shapes render from the same code path.
    const asphalt = (strip: TrackData["road"][number]) => {
      const plane = this.world.addPlane(strip.x, 0.02, strip.z, strip.w, strip.d);
      plane.setTexture("tex-asphalt");
      plane.setTextureRepeat(Math.max(strip.w / 8, 1), Math.max(strip.d / 8, 1));
      if (strip.angle) plane.rotationY = strip.angle;
    };
    for (const strip of this.track.road) asphalt(strip);

    // Painted edge lines: continuous strips derived from the racing line
    // (both borders), so there are no gaps at strip joints and the limits
    // of the asphalt are unmistakable from the chase camera.
    for (const strip of this.track.edgeLines) {
      const plane = this.world.addPlane(strip.x, 0.032, strip.z, strip.w, strip.d);
      plane.setTint(0xf7f0dd).setAlpha(0.85).setTransparent().setLighting(false);
      if (strip.angle) plane.rotationY = strip.angle;
    }

    // Start/finish painted on the floor + arch, then direction chevrons.
    this.buildStartFinish();
    this.buildDirectionChevrons();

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

    // Obstacles: stacked beer crates contained in their solid AABBs.
    for (const o of this.track.obstacles) {
      buildCrateStack(this.world, o);
    }

    // Decorative 3D hop rows in the infield (hops-hills): each row is a chain
    // of leafy cubes (full texture per face, so the foliage always reads),
    // running along z. They ARE the field rows (the floor texture no longer
    // paints any). The truck can push through slowly (see ROW_SPEED_KEEP in
    // truck-physics). Unlit so the foliage stays bright.
    // The texture is preloaded in preload() when the track defines rows.
    if (this.track.rows?.length) {
      const ROW_SEG = 10;
      for (const row of this.track.rows) {
        const cx = (row.minX + row.maxX) / 2;
        const w = row.maxX - row.minX;
        for (let z = row.minZ; z < row.maxZ - 0.01; z += ROW_SEG) {
          const seg = Math.min(ROW_SEG, row.maxZ - z);
          this.world
            .addBox(cx, 0.9, z + seg / 2, w, 1.8, seg)
            .setTexture("tex-hops-row")
            .setLighting(false)
            .setCastShadow(true);
        }
      }
    }

    // Solid round barrels (exact radius matches circle collision).
    for (const bSpot of this.track.barrels) {
      const h = 1.3;
      this.world
        .addCylinder(bSpot.x, h / 2, bSpot.z, bSpot.r, h, "tex-oak", undefined, 16)
        .setCastShadow(true);
      for (const hy of [0.28, 1.02]) {
        this.world
          .addCylinder(bSpot.x, hy, bSpot.z, bSpot.r + 0.02, 0.08, undefined, undefined, 16)
          .setTint(0x3a3a40);
      }
    }

    // Checkpoint gantries: painted floor stripe + solid posts + colored beam.
    this.buildCheckpointGates();

    // Circuit dressing: jump ramps, floodlight towers, wall bunting.
    this.buildRamps();
    buildLightTowers(this.world, this.track);
    buildBunting(this.world, this.track);

    // Power-up pickups ON the asphalt, clear of checkpoints, ramps and start.
    this.pickups = this.track.pickups.map((spot, i) => {
      const id = POWERUP_IDS[i % POWERUP_IDS.length]!;
      const accent = POWERUP_ACCENTS[id];
      const badgeKey = makePowerUpBadgeTexture(this, id, accent);
      // Floor glow pad marking the spawn tile of the power-up on the asphalt.
      this.world
        .addCylinder(spot.x, 0.045, spot.z, 1.55, 0.04, undefined, undefined, 28)
        .setTint(accent)
        .setTransparent()
        .setAlpha(0.35)
        .setLighting(false);
      // Origin of a billboard is bottom-center: y=0.35 floats it over the pad.
      const billboard = this.world.addBillboard(spot.x, 0.35, spot.z, badgeKey);
      billboard.setSize(2.5, 2.5).setLighting(false).setTransparent().setGlow(0.35);
      return { id, spot, billboard, respawnAt: 0, available: true };
    });

    // Player vehicle on the grid (Phase 12: type from the user's PB record).
    this.myVehicle = getVehicle(pb.authStore.record?.vehicleId);
    this.truck = buildVehicle(
      this.world,
      this.track.spawn.x,
      this.track.spawn.z,
      this.track.spawn.heading,
      this.myVehicle.id,
    );
    this.state = {
      x: this.track.spawn.x,
      z: this.track.spawn.z,
      heading: this.track.spawn.heading,
      speed: 0,
    };

    // Deterministic bots fill the grid; each bot rides its own vehicle
    // (deterministic from botSeed + slot, so every client renders the same).
    const slots = Math.min(this.track.botSpawns.length, this.botCount);
    for (let slot = 0; slot < slots; slot++) {
      const spawn = this.track.botSpawns[slot % this.track.botSpawns.length]!;
      const vehicleId = botVehicle(this.botSeed, slot);
      const bot = createBot({
        seed: this.botSeed,
        slot,
        spawn: { x: spawn.x, z: spawn.z, heading: spawn.heading },
        vehicle: getVehicle(vehicleId).stats,
      });
      this.bots.push(bot);
      this.botJumps.push(createJumpTrack());
      this.botJumpY.push(0);
      const mesh = buildVehicle(this.world, spawn.x, spawn.z, spawn.heading, vehicleId, 0x9a3a3a);
      this.botMeshes.push(mesh);
      this.remoteNames.set(botUserId(slot), `Bot ${slot + 1}`);
    }

    this.world.addLight(0, 20, 0, 120, 0xffd9a0, 0.9);

    // Soft radial dust texture (not an opaque JPG square).
    if (!this.textures.exists("tex-dust")) {
      const canvas = this.textures.createCanvas("tex-dust", 64, 64)!;
      const ctx = canvas.getContext();
      const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      grad.addColorStop(0, "rgba(255,255,255,0.85)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
      canvas.refresh();
    }

    // Dust trail behind the player truck (GPU particles, one draw call).
    this.dust = this.world.addParticles(0, 0.2, 0, "tex-dust", {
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

    // Use power-up with Space (desktop) or the HUD button (mobile).
    this.input.keyboard?.on("keydown-SPACE", () => {
      this.usePowerUp();
    });
    this.onUsePowerUp = () => this.usePowerUp();
    window.addEventListener("btr-use-powerup", this.onUsePowerUp);

    this.lapTracker = createLapTracker(this.track);
    // Shared start instant: legacy/offline races already know it (or use a
    // local 3 s countdown). Online races without startAt run the load
    // handshake instead: raceStartAt stays 0 until the host announces it.
    if (this.sharedStartAt !== null) {
      this.applySharedStart(this.sharedStartAt);
    } else if (!this.online) {
      this.applySharedStart(serverNow() + COUNTDOWN_MS);
    }

    if (import.meta.env.DEV) {
      (window as unknown as { __raceScene?: RaceScene }).__raceScene = this;
    }

    // Online mode: subscribe to remote states + run the start handshake.
    if (this.online && this.raceId) {
      void this.setupOnline();
    }

    // Keep the World3D render target matched to the full-window canvas.
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleScaleResize, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubStates?.();
      this.unsubStates = null;
      this.unsubRaces?.();
      this.unsubRaces = null;
      if (this.hostTimer !== null) window.clearTimeout(this.hostTimer);
      this.hostTimer = null;
      if (this.startFallbackTimer !== null) window.clearTimeout(this.startFallbackTimer);
      this.startFallbackTimer = null;
      this.scale.off(Phaser.Scale.Events.RESIZE, this.handleScaleResize, this);
      if (this.onUsePowerUp) window.removeEventListener("btr-use-powerup", this.onUsePowerUp);
      if (import.meta.env.DEV) {
        delete (window as unknown as { __raceScene?: RaceScene }).__raceScene;
      }
    });
  }

  private get online(): boolean {
    return this.raceId !== null;
  }

  /** Shared race clock: ms elapsed since the common start instant. */
  private raceElapsedMs(): number {
    return Math.max(0, serverNow() - this.raceStartAt);
  }

  /** Locks in the shared race start instant (idempotent). */
  private applySharedStart(startAt: number): void {
    if (this.raceStartAt !== 0 || !Number.isFinite(startAt) || startAt <= 0) return;
    const nowMs = serverNow();
    this.raceStartAt = startAt;
    const countdownLeftMs = Math.max(0, startAt - nowMs);
    // Phaser-time origin for local timers (effects, stuns, puddles).
    this.raceStart = this.time.now + countdownLeftMs;
    this.lapStartAt = startAt;
    if (this.hostTimer !== null) {
      window.clearTimeout(this.hostTimer);
      this.hostTimer = null;
    }
    if (this.startFallbackTimer !== null) {
      window.clearTimeout(this.startFallbackTimer);
      this.startFallbackTimer = null;
    }
    this.unsubRaces?.();
    this.unsubRaces = null;
  }

  /**
   * Online boot: subscribe remote states, register presence, then wait for
   * the shared start (or coordinate it if this client is the host).
   */
  private async setupOnline(): Promise<void> {
    await this.subscribeStates();
    if (!this.raceId) return;
    if (this.raceStartAt !== 0) return; // legacy race with a shared start already set
    try {
      await this.registerPresence();
    } catch {
      // continue; state row is created on the first publish if missing
    }
    let roomId: string | null = null;
    try {
      const race = await pb.collection("races").getOne(this.raceId);
      const rawRecord = race as { room?: unknown; startAt?: unknown };
      roomId = typeof rawRecord.room === "string" ? rawRecord.room : null;
      const announced = typeof rawRecord.startAt === "number" ? rawRecord.startAt : 0;
      if (announced > 0) {
        this.applySharedStart(announced);
        return;
      }
      // Learn the shared start when the host announces it.
      this.unsubRaces = await pb.collection("races").subscribe(this.raceId, (e) => {
        const event = recordEventSchema.safeParse(e);
        if (!event.success || event.data.action === "delete") return;
        const startAt = event.data.record.startAt;
        if (typeof startAt === "number" && startAt > 0) this.applySharedStart(startAt);
      });
    } catch {
      // No channel to receive the start; the fallback timer still starts locally.
    }
    // Safety net: never stay stuck on the cover if the host cannot announce.
    this.startFallbackTimer = window.setTimeout(() => {
      this.startFallbackTimer = null;
      if (this.raceStartAt === 0) this.applySharedStart(serverNow() + COUNTDOWN_MS);
    }, RACE_READY_TIMEOUT_MS + 5000);
    if (!roomId || !this.myUserId) return;
    try {
      const room = await pb.collection("rooms").getOne(roomId);
      const owner = (room as { owner?: unknown }).owner;
      if (owner !== this.myUserId) return;
      this.isHost = true;
      await this.coordinateStart(roomId);
    } catch {
      // host coordination failed; the timers above still start the race
    }
  }

  /** Registers my presence for this race before the start (race_states row). */
  private async registerPresence(): Promise<void> {
    if (!this.raceId || !this.myUserId) return;
    const payload = {
      race: this.raceId,
      user: this.myUserId,
      x: Math.round(this.state.x * 100) / 100,
      z: Math.round(this.state.z * 100) / 100,
      heading: Math.round(this.state.heading * 1000) / 1000,
      speed: 0,
      lap: 1,
      checkpointIndex: 0,
      position: 1,
      finished: false,
      vehicleId: this.myVehicle.id,
    };
    try {
      const created = await pb.collection("race_states").create(payload);
      this.stateId = String(created.id);
    } catch {
      try {
        const existing = await pb
          .collection("race_states")
          .getFirstListItem(`race = '${this.raceId}' && user = '${this.myUserId}'`);
        this.stateId = String(existing.id);
      } catch {
        // best effort; publishState retries creating on the first tick
      }
    }
  }

  /** Tracks that a human's scene is loaded for this race (before the start). */
  private notePresence(userId: string): void {
    if (this.raceStartAt !== 0) return;
    this.loadedPlayers.add(userId);
    this.checkAllLoaded();
  }

  /** Host: waits for every room seat to load, then announces the shared start. */
  private async coordinateStart(roomId: string): Promise<void> {
    if (this.raceStartAt !== 0) return;
    if (this.hostTimer === null) {
      this.hostTimer = window.setTimeout(() => {
        this.hostTimer = null;
        void this.hostStartRace();
      }, RACE_READY_TIMEOUT_MS);
    }
    const userId = this.myUserId;
    if (!userId) return;
    this.loadedPlayers.add(userId);
    try {
      const seats = await pb.collection("room_players").getList(1, 50, {
        filter: `room = '${roomId}'`,
      });
      for (const row of seats.items) {
        const seatUser = String((row as { user?: unknown }).user ?? "");
        if (seatUser) this.expectedPlayers.add(seatUser);
      }
    } catch {
      // fall back to self-only readiness
    }
    if (this.expectedPlayers.size === 0) this.expectedPlayers.add(userId);
    this.expectedPlayers.add(userId);
    try {
      const states = await pb.collection("race_states").getList(1, 50, {
        filter: `race = '${this.raceId}'`,
      });
      for (const raw of states.items) {
        const parsed = raceStateSchema.safeParse(raw);
        if (parsed.success) this.loadedPlayers.add(parsed.data.user);
      }
    } catch {
      // subscription events still mark presences
    }
    this.hostReady = true;
    this.checkAllLoaded();
  }

  private checkAllLoaded(): void {
    if (!this.isHost || !this.hostReady || this.hostStarting || this.raceStartAt !== 0) return;
    for (const id of this.expectedPlayers) {
      if (!this.loadedPlayers.has(id)) return;
    }
    if (this.hostTimer !== null) {
      window.clearTimeout(this.hostTimer);
      this.hostTimer = null;
    }
    void this.hostStartRace();
  }

  /** Host: publishes startAt = now + countdown lead on the race record. */
  private async hostStartRace(): Promise<void> {
    if (!this.raceId || this.hostStarting || this.raceStartAt !== 0) return;
    this.hostStarting = true;
    const startAt = serverNow() + RACE_START_LEAD_MS;
    try {
      const updated = await pb.collection("races").update(this.raceId, { startAt });
      const raw = (updated as { startAt?: unknown }).startAt;
      this.applySharedStart(typeof raw === "number" && raw > 0 ? raw : startAt);
    } catch {
      this.applySharedStart(startAt);
    }
  }

  /**
   * Resizes the World3D offscreen target and recenters it after a window resize.
   *
   * @example
   * scene.scale.on('resize', scene.handleScaleResize, scene);
   */
  private handleScaleResize(gameSize: Phaser.Structs.Size): void {
    if (!this.world) return;
    this.world.resize(gameSize.width, gameSize.height);
    this.world.setPosition(gameSize.width / 2, gameSize.height / 2);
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
        this.notePresence(userId);
        let remote = this.remotes.get(userId);
        if (!remote) {
          remote = createRemoteTruck();
          this.remotes.set(userId, remote);
          const mesh = buildVehicle(
            this.world,
            state.data.x,
            state.data.z,
            state.data.heading,
            state.data.vehicleId,
            0x3a6ea5,
          );
          this.remoteMeshes.set(userId, mesh);
          void this.fetchName(userId);
        }
        remote.push(sampleFromState(state.data));
        // When I already finished, keep re-ranking the final podium as other
        // humans cross the line (otherwise each client freezes its own
        // snapshot and two players see different podiums).
        if (this.finished && state.data.finished && !this.finalRanked.has(userId)) {
          this.finalRanked.add(userId);
          this.applyFinalRanking();
        }
      });
      this.unsubStates = un;
      await this.syncStatesFromServer();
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
    // Waiting for the shared start instant (load handshake): keep the logo
    // cover on screen until the host announces startAt.
    if (this.raceStartAt === 0) return;

    // Pre-race countdown: 3, 2, 1, GO. Nobody moves, the clock stays at 0,
    // but the HUD keeps updating so the overlay can render the countdown.
    const countdownLeft = this.raceStartAt - serverNow();
    if (countdownLeft > 0) {
      this.hudAccum += delta;
      if (this.hudAccum >= 100) {
        this.hudAccum = 0;
        setCountdown(countdownLeft);
      }
      return;
    }
    setCountdown(0);

    const seconds = delta / 1000;
    const now = time - this.raceStart;

    // Expire the power-up slot (clear HUD icon too).
    if (this.slot && !isActive(this.slot, now)) {
      this.slot = null;
      useRaceStore.getState().setPowerUp(null);
    }

    this.effects = tickEffects(this.effects, now);
    const slip = this.stepPuddles(now);
    this.stepBombs(seconds);

    const input = this.readInput();
    const prev: Vec2 = { x: this.state.x, z: this.state.z };
    const next = stepTruck(this.state, input, this.track, seconds, {
      maxSpeedMultiplier: speedMultiplier(this.effects, now),
      slip,
      airborne: this.jumpTrack.air !== null,
      vehicle: this.myVehicle.stats,
    });
    this.state = next;

    // Malta stun: frozen truck (no input, full stop) while the window lasts.
    if (this.stunUntil > now) {
      next.speed = 0;
      tintTruck(this.truck, 0xc78318);
    } else {
      tintTruck(this.truck, null);
    }

    // Trucks must not pass through each other: push apart from bots and
    // remote players. Bots act as immovable solids (their simulation must
    // stay identical on every client); remotes are interpolated views.
    for (const bot of this.bots) {
      if (!bot || bot.finished) continue;
      resolveTruckWithFixed(next, bot.state);
    }
    for (const [id, remote] of this.remotes) {
      const view = remote.sample(Date.now());
      if (!view) continue;
      const solid = { x: view.x, z: view.z, heading: view.heading, speed: 0 };
      resolveTruckPair(next, solid);
      // Half the push goes to the remote visually so they visibly bump too.
      const mesh = this.remoteMeshes.get(id);
      if (mesh && (solid.x !== view.x || solid.z !== view.z)) {
        mesh.container.x = solid.x;
        mesh.container.z = solid.z;
      }
    }

    // Sync the local mesh (+ growth scale from Levadura).
    const scale = isGrown(this.effects, now) ? GROWTH_FACTOR : 1;
    this.truck.container.x = next.x;
    this.truck.container.z = next.z;
    this.truck.container.rotationY = next.heading;
    this.truck.container.setScale(scale, scale, scale);
    const roll = (next.speed * seconds) / 0.35;
    for (const wheel of this.truck.wheels) {
      wheel.rotationX -= roll;
    }
    const jRes = stepJumpTrack(this.jumpTrack, this.track.ramps, next.x, next.z, next.speed, now);
    this.jumpTrack = jRes.track;
    this.truck.container.y = jRes.y;

    // Pickups: proximity + respawn.
    this.stepPickups(next.x, next.z, now);

    // Chase camera: lerp behind the truck, look ahead down the road, follow jump height.
    const cam = this.world.camera;
    const heading = next.heading;
    const camDist = 10;
    const camHeight = 5.2;
    const sin = Math.sin(heading);
    const cos = Math.cos(heading);
    const targetX = next.x + sin * camDist;
    const targetZ = next.z + cos * camDist;
    const targetY = Math.max(camHeight, 3) + this.truck.container.y * 0.6;
    const lerp = 1 - Math.pow(0.001, seconds);
    cam.setPosition(
      cam.x + (targetX - cam.x) * lerp,
      cam.y + (targetY - cam.y) * lerp,
      cam.z + (targetZ - cam.z) * lerp,
    );
    cam.lookAt(next.x - sin * 5, 1 + this.truck.container.y * 0.5, next.z - cos * 5);

    // Bots step deterministically on the shared clock (always, offline and online).
    this.stepBotsDeterministic();
    this.syncBotMeshes(seconds);

    // Remote humans interpolation.
    this.stepRemotes();

    // Laps: the lap completes when the start/finish gate is crossed forward.
    const point: Vec2 = { x: next.x, z: next.z };
    const res = progressLap(this.lapTracker, prev, point, this.track);
    if (res.lapCompleted) {
      const lapMs = serverNow() - this.lapStartAt;
      if (this.bestLapMs === null || lapMs < this.bestLapMs) this.bestLapMs = lapMs;
      this.lapStartAt = serverNow();
    }
    this.lapTracker = res.tracker;

    const iFinished = this.lapTracker.finished;
    if (iFinished) {
      // Crossing the finish line after the final lap stops the race AT ONCE.
      this.state.speed = 0;
      this.truck.container.x = next.x;
      this.truck.container.z = next.z;
      this.truck.container.y = 0;
      this.myFinishTimeMs = this.raceElapsedMs();
      this.stepBotsDeterministic();
      const finalRank = this.buildRank();
      this.finishRace(finalRank);
      return;
    }

    // Live ranking over humans + bots for publishing and the HUD.
    const rank = this.buildRank();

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
      const activeFx =
        this.effects.find((e) => e.id === "lupulo") ??
        this.effects.find((e) => e.id === "levadura") ??
        null;
      useRaceStore.getState().setHud({
        lap: this.lapTracker.lap,
        checkpointIndex: this.lapTracker.checkpointIndex,
        timeMs: this.raceElapsedMs(),
        position: myEntry ? (rank.positions.get(this.myUserId ?? "") ?? 1) : 1,
        truckX: next.x,
        truckZ: next.z,
        heading: next.heading,
        speed: Math.round(Math.abs(next.speed) * 10),
        activeEffect: activeFx
          ? {
              id: activeFx.id,
              remainingMs: Math.max(0, Math.round(activeFx.expiresAt - now)),
            }
          : null,
      });
      useRaceStore.getState().setRanking(rank.views);
    }

    // Demo store keeps working for the shared HUD speed widget.
    useGameStore.getState().setSpeed(Math.round(Math.abs(next.speed) * 10));
  }

  /**
   * Steps bots on a fixed timestep anchored to the shared race clock.
   *
   * Every client runs the exact same sequence of steps (same dt, same
   * elapsed timestamps, same bot-vs-bot collisions) and bots are never
   * altered by local inputs, so bots produce the same lap/finish order and
   * times on every client.
   */
  private stepBotsDeterministic(): void {
    const elapsedMs = this.raceElapsedMs();
    let steps = 0;
    while (this.botSimMs + BOT_STEP_MS <= elapsedMs && steps < MAX_BOT_STEPS_PER_FRAME) {
      this.botSimMs += BOT_STEP_MS;
      const stepElapsed = this.botSimMs;
      steps++;
      for (let i = 0; i < this.bots.length; i++) {
        const bot = this.bots[i];
        if (!bot) continue;
        const jt = this.botJumps[i] ?? createJumpTrack();
        const res = stepBot(bot, this.track, BOT_STEP_MS / 1000, stepElapsed, jt.air !== null);
        this.bots[i] = res.driver;
        const jr = stepJumpTrack(
          jt,
          this.track.ramps,
          res.driver.state.x,
          res.driver.state.z,
          res.driver.state.speed,
          stepElapsed,
        );
        this.botJumps[i] = jr.track;
        this.botJumpY[i] = jr.y;
      }
      // Bot-vs-bot overlaps only: bots stay independent from the local player.
      for (let i = 0; i < this.bots.length; i++) {
        const a = this.bots[i];
        if (!a || a.finished) continue;
        for (let j = i + 1; j < this.bots.length; j++) {
          const b = this.bots[j];
          if (!b || b.finished) continue;
          resolveTruckPair(a.state, b.state);
        }
      }
    }
  }

  /** Syncs bot meshes (position, heading, jump height, wheels). */
  private syncBotMeshes(seconds: number): void {
    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];
      const mesh = this.botMeshes[i];
      if (!bot || !mesh) continue;
      mesh.container.x = bot.state.x;
      mesh.container.z = bot.state.z;
      mesh.container.rotationY = bot.state.heading;
      mesh.container.y = this.botJumpY[i] ?? 0;
      const roll = (bot.state.speed * seconds) / 0.35;
      for (const wheel of mesh.wheels) {
        wheel.rotationX -= roll;
      }
    }
  }

  private stepRemotes(): void {
    const nowMs = Date.now();
    for (const [id, remote] of this.remotes) {
      // Stunned by a malta hit: freeze the interpolated view for the window.
      if ((this.remoteStuns.get(id) ?? 0) > nowMs) continue;
      const view = remote.sample(nowMs);
      if (!view) continue;
      this.applyRemoteView(id, view);
    }
  }

  private applyRemoteView(id: string, view: RemoteView): void {
    let mesh = this.remoteMeshes.get(id);
    if (!mesh) {
      // Phase 12: build the remote's own ride (falls back to the base truck
      // while race_states records lack the vehicleId field).
      mesh = buildVehicle(this.world, view.x, view.z, view.heading, view.vehicleId, 0x3a6ea5);
      this.remoteMeshes.set(id, mesh);
    }
    mesh.container.x = view.x;
    mesh.container.z = view.z;
    mesh.container.rotationY = view.heading;
    // Disconnected: fade the truck out.
    fadeTruck(mesh, view.disconnected ? 0.35 : 1);
    void view.finished;
  }

  /** Builds the live ranking over the local player, remote humans and bots.
   * Finished racers are compared on the shared race clock (their recorded
   * finishTimeMs), never on the local client's elapsed time. */
  private buildRank(): {
    entries: RankEntry[];
    positions: Map<string, number>;
    views: RaceRankView[];
  } {
    const elapsedMs = this.raceElapsedMs();
    const entries: RankEntry[] = [];
    const gate = finishGate(this.track);
    const gatePoint: Vec2 = { x: gate.x, z: this.track.spawn.z };
    const nextCp = (idx: number): Vec2 | null =>
      this.track.checkpoints[idx] ??
      (idx >= this.track.checkpoints.length ? gatePoint : (this.track.checkpoints[0] ?? null));

    entries.push({
      id: this.myUserId ?? "me",
      name: "You",
      finished: this.lapTracker.finished,
      lap: this.lapTracker.lap,
      checkpointIndex: this.lapTracker.checkpointIndex,
      point: { x: this.state.x, z: this.state.z },
      nextCheckpoint: nextCp(this.lapTracker.checkpointIndex),
      totalTimeMs:
        this.lapTracker.finished && this.myFinishTimeMs !== null ? this.myFinishTimeMs : elapsedMs,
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
        totalTimeMs: view.finished && view.finishTimeMs !== null ? view.finishTimeMs : elapsedMs,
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
        totalTimeMs: bot.finished ? bot.totalTimeMs : elapsedMs,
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

  /**
   * Builds the start/finish landmark aligned 1:1 with the logical gate:
   * a FLAT checkered strip on the asphalt (addPlane, width roadWidth), META
   * road paint facing the approaching driver (+x), two solid arch posts
   * (exactly matching track.solids) and a horizontal banner.
   *
   * @example
   * this.buildStartFinish();
   */
  private buildStartFinish(): void {
    const startX = this.track.spawn.x + START_LINE_OFFSET;
    const zRoad = this.track.spawn.z;
    const roadW = this.track.roadWidth;
    const gapHalf = roadW / 2 + POST_CLEARANCE;
    const postZs = [zRoad - gapHalf, zRoad + gapHalf];

    // 1) Flat checkered strip painted on the ground across the whole road.
    if (!this.textures.exists("tex-meta-checker")) {
      const canvas = this.textures.createCanvas("tex-meta-checker", 64, 384)!;
      const ctx = canvas.getContext();
      for (let row = 0; row < 16; row++) {
        for (let col = 0; col < 2; col++) {
          ctx.fillStyle = (row + col) % 2 === 0 ? "#f5f1e8" : "#12100d";
          ctx.fillRect(col * 32, row * 24, 32, 24);
        }
      }
      canvas.refresh();
    }
    this.world.addPlane(startX, 0.042, zRoad, 1.9, roadW, "tex-meta-checker").setLighting(false);

    // 2) META painted on the asphalt before the strip. On addPlane, canvas top
    // (-y) maps to -z and canvas right (+x) maps to +x; rotating by -PI/2 makes
    // canvas top point along +x (direction of travel) and canvas right along
    // +z (screen-right for the chase camera behind the truck).
    if (!this.textures.exists("tex-meta-road")) {
      const canvas = this.textures.createCanvas("tex-meta-road", 512, 160)!;
      const ctx = canvas.getContext();
      ctx.clearRect(0, 0, 512, 160);
      ctx.font = "900 118px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 12;
      ctx.strokeStyle = "rgba(18, 16, 13, 0.85)";
      ctx.strokeText("META", 256, 84);
      ctx.fillStyle = "#f5f1e8";
      ctx.fillText("META", 256, 84);
      canvas.refresh();
    }
    const metaPaint = this.world.addPlane(startX - 2.5, 0.046, zRoad, 9.5, 2.6, "tex-meta-road");
    metaPaint.rotationY = -Math.PI / 2;
    metaPaint.setTransparent().setLighting(false);

    // 3) Solid arch posts (1:1 with track.solids[0..1]) + glowing amber caps.
    const postH = 5.4;
    for (const zPost of postZs) {
      this.world
        .addBox(startX, postH / 2, zPost, ARCH_POST_SIZE, postH, ARCH_POST_SIZE)
        .setTexture("tex-oak")
        .setTint(0xc8b294)
        .setCastShadow(true);
      this.world
        .addBox(startX, postH + 0.2, zPost, ARCH_POST_SIZE + 0.16, 0.4, ARCH_POST_SIZE + 0.16)
        .setTint(0xf5a623)
        .setLighting(false)
        .setGlow(0.7);
      this.world.addLight(startX, postH + 0.6, zPost, 14, 0xffb84d, 1.1);
    }

    // 4) Horizontal checkered banner box with META on both faces (reads
    // left-to-right for drivers approaching from either direction).
    if (!this.textures.exists("tex-meta-banner")) {
      const canvas = this.textures.createCanvas("tex-meta-banner", 512, 96)!;
      const ctx = canvas.getContext();
      ctx.fillStyle = "#1b1610";
      ctx.fillRect(0, 0, 512, 96);
      for (let i = 0; i < 32; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#f5f1e8" : "#12100d";
        ctx.fillRect(i * 16, 0, 16, 12);
        ctx.fillStyle = i % 2 === 1 ? "#f5f1e8" : "#12100d";
        ctx.fillRect(i * 16, 84, 16, 12);
      }
      ctx.font = "900 52px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#f5a623";
      ctx.fillText("META", 256, 50);
      canvas.refresh();
    }
    this.world
      .addBox(startX, postH - 0.65, zRoad, 0.36, 1.3, gapHalf * 2 + ARCH_POST_SIZE)
      .setTexture("tex-meta-banner")
      .setLighting(false)
      .setCastShadow(true);
  }

  /**
   * Floor chevrons on each straight pointing along its driving direction, plus
   * approach chevrons before every jump ramp. All flat addPlane decals.
   */
  private buildDirectionChevrons(): void {
    if (!this.textures.exists("tex-chev-floor")) {
      const canvas = this.textures.createCanvas("tex-chev-floor", 256, 256)!;
      const ctx = canvas.getContext();
      ctx.clearRect(0, 0, 256, 256);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const yOff of [0, 64]) {
        ctx.beginPath();
        ctx.moveTo(52, 142 + yOff);
        ctx.lineTo(128, 74 + yOff);
        ctx.lineTo(204, 142 + yOff);
        ctx.strokeStyle = "rgba(18,16,13,0.8)";
        ctx.lineWidth = 34;
        ctx.stroke();
        ctx.strokeStyle = "#f5f1e8";
        ctx.lineWidth = 20;
        ctx.stroke();
      }
      canvas.refresh();
    }
    const addChevron = (x: number, z: number, heading: number, size = 3.2) => {
      const m = this.world.addPlane(x, 0.052, z, size, size, "tex-chev-floor");
      m.rotationY = heading;
      m.setTransparent().setLighting(false).setAlpha(0.85);
    };
    // Direction chevrons from the track data.
    for (const c of this.track.chevrons) addChevron(c.x, c.z, c.angle);
    // Pre-ramp launch arrows on the asphalt right before each ramp.
    for (const r of this.track.ramps) {
      const vec =
        r.dir === "e"
          ? { dx: 1, dz: 0, h: -Math.PI / 2 }
          : r.dir === "w"
            ? { dx: -1, dz: 0, h: Math.PI / 2 }
            : r.dir === "s"
              ? { dx: 0, dz: 1, h: Math.PI }
              : { dx: 0, dz: -1, h: 0 };
      addChevron(r.x - vec.dx * (r.halfLen + 6.5), r.z - vec.dz * (r.halfLen + 6.5), vec.h, 3.6);
    }
  }

  /**
   * Draws the checkpoint gantries: a colored floor stripe across the
   * asphalt, two solid posts (matching track.solids) and an overhead beam with
   * a colored CP number label. Nothing solid stands inside the driving lane.
   */
  private buildCheckpointGates(): void {
    const postH = 4.4;
    const roadW = this.track.roadWidth;
    const gapHalf = roadW / 2 + POST_CLEARANCE;
    for (const gate of this.track.checkpointGates) {
      // Painted floor stripe across the asphalt.
      const acrossX = gate.span === "x";
      this.world
        .addPlane(gate.center.x, 0.036, gate.center.z, acrossX ? roadW : 1.2, acrossX ? 1.2 : roadW)
        .setTint(gate.color)
        .setAlpha(0.85)
        .setTransparent()
        .setLighting(false);

      // Solid posts (exact AABB match with track.solids).
      for (const p of gate.posts) {
        this.world
          .addBox(p.x, postH / 2, p.z, CP_POST_SIZE, postH, CP_POST_SIZE)
          .setTexture("tex-oak")
          .setTint(0xd8c4a0)
          .setCastShadow(true);
        this.world
          .addBox(p.x, postH + 0.14, p.z, CP_POST_SIZE + 0.1, 0.28, CP_POST_SIZE + 0.1)
          .setTint(gate.color)
          .setLighting(false)
          .setGlow(0.5);
      }

      // Overhead beam along the gate's span axis.
      this.world
        .addBox(
          gate.center.x,
          postH - 0.1,
          gate.center.z,
          acrossX ? gapHalf * 2 + CP_POST_SIZE : 0.32,
          0.3,
          acrossX ? 0.32 : gapHalf * 2 + CP_POST_SIZE,
        )
        .setTint(gate.color)
        .setLighting(false)
        .setGlow(0.25);

      // Floating check point label above the beam.
      const labelKey = `tex-cp-label-${gate.cp}`;
      if (!this.textures.exists(labelKey)) {
        const canvas = this.textures.createCanvas(labelKey, 448, 80)!;
        const ctx = canvas.getContext();
        ctx.clearRect(0, 0, 448, 80);
        ctx.fillStyle = "rgba(18,16,13,0.78)";
        ctx.beginPath();
        ctx.roundRect(16, 8, 416, 64, 16);
        ctx.fill();
        ctx.font = "900 34px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = `#${gate.color.toString(16).padStart(6, "0")}`;
        ctx.fillText(`Check Point ${gate.cp + 1}`, 224, 42);
        canvas.refresh();
      }
      const label = this.world.addBillboard(gate.center.x, postH + 0.35, gate.center.z, labelKey);
      label.setSize(5.6, 1).setLighting(false).setTransparent();
      this.world.addLight(gate.center.x, postH, gate.center.z, 12, gate.color, 0.45);
    }
  }

  /**
   * Builds jump ramps whose rendered top surface matches rampSurfaceHeight()
   * exactly (entry lip at y=0, crest lip at y=ramp.height), with hazard stripes.
   */
  private buildRamps(): void {
    if (!this.textures.exists("tex-ramp-hazard")) {
      const canvas = this.textures.createCanvas("tex-ramp-hazard", 256, 128)!;
      const ctx = canvas.getContext();
      ctx.fillStyle = "#2a2116";
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = "#f5a623";
      for (let x = -128; x < 384; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 24, 0);
        ctx.lineTo(x + 24 - 48, 128);
        ctx.lineTo(x - 48, 128);
        ctx.closePath();
        ctx.fill();
      }
      canvas.refresh();
    }
    const T = 0.34; // slab thickness
    for (const ramp of this.track.ramps) {
      const theta = Math.atan2(ramp.height, 2 * ramp.halfLen);
      const L = Math.hypot(2 * ramp.halfLen, ramp.height);
      const wid = ramp.halfWid * 2;
      const dir =
        ramp.dir === "e"
          ? { dx: 1, dz: 0 }
          : ramp.dir === "w"
            ? { dx: -1, dz: 0 }
            : ramp.dir === "s"
              ? { dx: 0, dz: 1 }
              : { dx: 0, dz: -1 };
      // Box center = top-surface midpoint minus normal * (T/2).
      const nx = -Math.sin(theta) * dir.dx;
      const ny = Math.cos(theta);
      const nz = -Math.sin(theta) * dir.dz;
      const cx = ramp.x - nx * (T / 2);
      const cy = ramp.height / 2 - ny * (T / 2);
      const cz = ramp.z - nz * (T / 2);
      const alongX = ramp.dir === "e" || ramp.dir === "w";
      const slab = this.world
        .addBox(cx, cy, cz, alongX ? L : wid, T, alongX ? wid : L)
        .setTexture("tex-ramp-hazard")
        .setCastShadow(true);
      if (ramp.dir === "e") slab.rotationZ = theta;
      else if (ramp.dir === "w") slab.rotationZ = -theta;
      else if (ramp.dir === "s") slab.rotationX = -theta;
      else slab.rotationX = theta;
    }
  }

  /** Publishes the local truck state to race_states (create once, then update by cached id). */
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
      vehicleId: this.myVehicle.id,
    };
    try {
      if (this.stateId) {
        await pb.collection("race_states").update(this.stateId, payload);
        return;
      }
      const created = await pb.collection("race_states").create(payload);
      this.stateId = created.id;
    } catch {
      try {
        const existing = await pb
          .collection("race_states")
          .getFirstListItem(`race = '${this.raceId}' && user = '${this.myUserId}'`);
        this.stateId = existing.id;
        await pb.collection("race_states").update(existing.id, payload);
      } catch {
        // dropped frame; the next publish succeeds
      }
    }
  }

  /** Finalizes the race: writes results, updates stats, shows the podium. */
  private finishRace(rank: {
    entries: RankEntry[];
    positions: Map<string, number>;
    views: RaceRankView[];
  }): void {
    if (this.finished) return;
    this.finished = true;
    const myTime = this.myFinishTimeMs ?? this.raceElapsedMs();
    const result: RaceResult = {
      timeMs: myTime,
      bestLapMs: this.bestLapMs,
      laps: LAPS_TO_FINISH,
    };
    useRaceStore.getState().setResult(result);
    useRaceStore.getState().setRanking(rank.views);
    useRaceStore.getState().setFinished(true);

    if (!this.online) return;

    const myUserId = this.myUserId;
    const myPosition = rank.positions.get(myUserId ?? "") ?? rank.views.length;
    this.persistedPosition = myPosition;
    void this.persistMyResult(myUserId, myTime, this.bestLapMs);
  }

  /** Marks my race_state finished (the PB hook seals finishTimeMs on the
   * server clock), writes race_results with the stamped time, updates stats,
   * then refreshes standings from PB. */
  private async persistMyResult(
    userId: string | null,
    timeMs: number,
    bestLapMs: number | null,
  ): Promise<void> {
    if (!this.raceId || !userId) return;
    let finalTimeMs = timeMs;
    try {
      let id = this.stateId;
      if (!id) {
        const row = await pb
          .collection("race_states")
          .getFirstListItem(`race = '${this.raceId}' && user = '${userId}'`);
        id = row.id;
        this.stateId = id;
      }
      const updated = await pb.collection("race_states").update(id, {
        finished: true,
        position: this.persistedPosition ?? 1,
        finishTimeMs: Math.round(timeMs),
        lap: LAPS_TO_FINISH,
      });
      const stamped = Number((updated as { finishTimeMs?: unknown }).finishTimeMs);
      if (Number.isFinite(stamped) && stamped > 0) {
        finalTimeMs = stamped;
        this.myFinishTimeMs = stamped;
        const result = useRaceStore.getState().result;
        if (result && result.timeMs !== stamped) {
          useRaceStore.getState().setResult({ ...result, timeMs: stamped });
        }
      }
    } catch {
      // best effort; race_results still carries the local time
    }
    const position = this.persistedPosition ?? 1;
    try {
      const created = await pb.collection("race_results").create({
        race: this.raceId,
        user: userId,
        position,
        timeMs: Math.round(finalTimeMs),
      });
      this.resultRecordId = String(created.id);
    } catch {
      // unique (race,user) may already exist from a previous finish; adopt it.
      try {
        const existing = await pb
          .collection("race_results")
          .getFirstListItem(`race = '${this.raceId}' && user = '${userId}'`);
        this.resultRecordId = String(existing.id);
        const current = this.persistedPosition ?? position;
        if (Number(existing.position ?? 0) !== current) {
          await pb.collection("race_results").update(this.resultRecordId, { position: current });
        }
      } catch {
        // best effort
      }
    }
    await this.updatePlayerStats(this.persistedPosition ?? position, finalTimeMs, bestLapMs);
    void this.refreshFinalStandings();
  }

  /**
   * Re-ranks the final podium from shared state (after my finish) and keeps
   * my persisted result/stats aligned if my position changes.
   */
  private applyFinalRanking(): void {
    this.stepBotsDeterministic();
    const rank = this.buildRank();
    useRaceStore.getState().setRanking(rank.views);
    const myUserId = this.myUserId;
    if (!myUserId) return;
    const next = rank.positions.get(myUserId);
    if (next === undefined) return;
    const prev = this.persistedPosition;
    if (prev === null || prev === next) return;
    this.persistedPosition = next;
    this.positionChain = this.positionChain
      .then(() => this.reconcilePosition(prev, next))
      .catch(() => {});
  }

  /** Applies a final-position correction to race_results and player_stats. */
  private async reconcilePosition(prev: number, next: number): Promise<void> {
    if (!this.raceId || !this.myUserId) return;
    try {
      let id = this.resultRecordId;
      if (!id) {
        const existing = await pb
          .collection("race_results")
          .getFirstListItem(`race = '${this.raceId}' && user = '${this.myUserId}'`);
        id = String(existing.id);
        this.resultRecordId = id;
      }
      await pb.collection("race_results").update(id, { position: next });
    } catch {
      // best effort
    }
    const winsDelta = (next === 1 ? 1 : 0) - (prev === 1 ? 1 : 0);
    const podiumsDelta = (next <= 3 ? 1 : 0) - (prev <= 3 ? 1 : 0);
    if (winsDelta === 0 && podiumsDelta === 0) return;
    try {
      const stats = await pb
        .collection("player_stats")
        .getFirstListItem(`user = '${this.myUserId}'`);
      await pb.collection("player_stats").update(String(stats.id), {
        wins: Math.max(0, Number(stats.wins ?? 0) + winsDelta),
        podiums: Math.max(0, Number(stats.podiums ?? 0) + podiumsDelta),
      });
    } catch {
      // best effort
    }
  }

  /** Pulls this race's race_states from PB into the remote views. */
  private async syncStatesFromServer(): Promise<void> {
    if (!this.raceId || !this.myUserId) return;
    const list = await pb.collection("race_states").getList(1, 50, {
      filter: `race = '${this.raceId}'`,
    });
    for (const raw of list.items) {
      const parsed = raceStateSchema.safeParse(raw);
      if (!parsed.success) continue;
      const state = parsed.data;
      if (state.user === this.myUserId) continue;
      let remote = this.remotes.get(state.user);
      if (!remote) {
        remote = createRemoteTruck();
        this.remotes.set(state.user, remote);
        const mesh = buildVehicle(
          this.world,
          state.x,
          state.z,
          state.heading,
          state.vehicleId,
          0x3a6ea5,
        );
        this.remoteMeshes.set(state.user, mesh);
        void this.fetchName(state.user);
      }
      remote.push(sampleFromState(state));
    }
  }

  /**
   * Pulls every race_state of this race from PB and re-ranks the final
   * podium from that authoritative snapshot (closes subscription races).
   */
  private async refreshFinalStandings(): Promise<void> {
    if (!this.raceId || !this.myUserId) return;
    try {
      await this.syncStatesFromServer();
      this.applyFinalRanking();
    } catch {
      // best effort: subscription events still keep the podium updated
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

  /** Keyboard (WASD + arrows), the on-screen joystick (touch), and the malta stun gate. */
  private readInput(): TruckInput {
    const now = this.time.now - this.raceStart;
    if (this.stunUntil > now) return { steer: 0, throttle: 0 };
    let steer = 0;
    let throttle = 0;
    if (this.keys?.A.isDown || this.keys?.LEFT.isDown) steer += 1;
    if (this.keys?.D.isDown || this.keys?.RIGHT.isDown) steer -= 1;
    if (this.keys?.W.isDown || this.keys?.UP.isDown) throttle += 1;
    if (this.keys?.S.isDown || this.keys?.DOWN.isDown) throttle -= 1;
    const touch = getTouchInput();
    steer += touch.steer;
    throttle += touch.throttle;
    return { steer: Phaser.Math.Clamp(steer, -1, 1), throttle: Phaser.Math.Clamp(throttle, -1, 1) };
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
    if (this.finished) return;
    const now = this.time.now - this.raceStart;
    if (!this.slot || !isActive(this.slot, now)) return;
    const id = this.slot.id;

    // Timed effects (turbo, growth) stay active; instant ones apply now.
    const effect = makeEffect(id, now);
    if (effect) this.effects.push(effect);
    if (id === "malta") this.spawnMalta();
    if (id === "agua") this.spawnPuddle();

    this.slot = null;
    useRaceStore.getState().setPowerUp(null);
  }

  /** Launches a malta bomb straight ahead from the truck. */
  private spawnMalta(): void {
    const s = Math.sin(this.state.heading);
    const c = Math.cos(this.state.heading);
    const mesh = this.world
      .addSphere(this.state.x - s * 2.5, 1, this.state.z - c * 2.5, 0.55)
      .setTint(0xc78318)
      .setGlow(0.5)
      .setLighting(false);
    this.bombs.push({
      mesh,
      x: this.state.x - s * 2.5,
      z: this.state.z - c * 2.5,
      vx: -s * MALTA_SPEED,
      vz: -c * MALTA_SPEED,
      bornAt: this.time.now - this.raceStart,
    });
  }

  /** Lays a slippery puddle 5 units behind the truck. */
  private spawnPuddle(): void {
    const s = Math.sin(this.state.heading);
    const c = Math.cos(this.state.heading);
    const x = this.state.x + s * 5;
    const z = this.state.z + c * 5;
    if (!this.textures.exists("tex-puddle")) {
      const canvas = this.textures.createCanvas("tex-puddle", 128, 128)!;
      const ctx = canvas.getContext();
      ctx.clearRect(0, 0, 128, 128);
      ctx.fillStyle = "rgba(122, 208, 255, 0.5)";
      for (const [ox, oy, r] of [
        [64, 64, 40],
        [42, 54, 26],
        [86, 74, 22],
        [58, 88, 16],
      ] as Array<[number, number, number]>) {
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      canvas.refresh();
    }
    const mesh = this.world
      .addPlane(x, 0.06, z, PUDDLE_RADIUS * 2, PUDDLE_RADIUS * 2)
      .setTexture("tex-puddle")
      .setTransparent()
      .setAlpha(0.85)
      .setLighting(false);
    this.puddles.push({
      mesh,
      x,
      z,
      r: PUDDLE_RADIUS,
      until: this.time.now - this.raceStart + PUDDLE_MS,
    });
  }

  /** Steps bombs in flight; stuns the first rival each bomb hits. */
  private stepBombs(dt: number): void {
    const now = this.time.now - this.raceStart;
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const bomb = this.bombs[i]!;
      const pos = maltaStep(bomb, dt);
      bomb.x = pos.x;
      bomb.z = pos.z;
      bomb.mesh.x = bomb.x;
      bomb.mesh.z = bomb.z;

      let hit = false;
      // Bots absorb the bomb but are never stunned: their simulation must
      // stay identical on every client (no local-only inputs).
      for (const bot of this.bots) {
        if (!bot || bot.finished) continue;
        if (maltaHits(bomb, { x: bot.state.x, z: bot.state.z })) {
          hit = true;
          break;
        }
      }
      if (
        !hit &&
        this.state &&
        !this.finished &&
        maltaHits(bomb, { x: this.state.x, z: this.state.z })
      ) {
        // Another player's bomb (future: bots with power-ups) stuns the local truck.
        this.stunUntil = now + MALTA_STUN_MS;
        hit = true;
      }
      if (!hit) {
        for (const [userId, remote] of this.remotes) {
          const view = remote.sample(Date.now());
          if (!view) continue;
          const mesh = this.remoteMeshes.get(userId);
          if (!mesh) continue;
          if (maltaHits(bomb, { x: view.x, z: view.z })) {
            this.remoteStuns.set(userId, Date.now() + MALTA_STUN_MS);
            tintTruck(mesh, 0xc78318);
            void this.time.delayedCall(MALTA_STUN_MS, () => tintTruck(mesh, null));
            hit = true;
            break;
          }
        }
      }
      if (hit || now - bomb.bornAt > MALTA_TTL_MS) {
        bomb.mesh.destroy();
        this.bombs.splice(i, 1);
      }
    }
  }

  /** Returns the slip flag for the local truck and prunes old puddles. */
  private stepPuddles(now: number): boolean {
    for (let i = this.puddles.length - 1; i >= 0; i--) {
      if (this.puddles[i]!.until <= now) {
        this.puddles[i]!.mesh.destroy();
        this.puddles.splice(i, 1);
      }
    }
    return inPuddle(this.puddles, this.state.x, this.state.z, now);
  }
}

/** Accent color per power-up for rings, floor pads and HUD badges. */
export const POWERUP_ACCENTS: Record<PowerUpId, number> = {
  lupulo: 0x7aba6a,
  malta: 0xf5a623,
  agua: 0x56b8e8,
  levadura: 0xd06845,
};

/**
 * Builds (once per scene) a circular badge texture from a power-up image:
 * transparent corners, colored outer ring, dark inner ring. Because the
 * source JPGs are opaque squares with dark backgrounds, raw billboards look
 * like black squares; clipping them to a ringed coin makes them readable.
 * Falls back to drawing a colored emblem if the source image is missing.
 *
 * @example
 * const key = makePowerUpBadgeTexture(scene, "lupulo", 0x7aba6a);
 */
function makePowerUpBadgeTexture(scene: Phaser.Scene, id: PowerUpId, accent: number): string {
  const key = `pu-badge-${id}`;
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, 256, 256)!;
  const ctx = canvas.getContext();
  ctx.clearRect(0, 0, 256, 256);
  const accentCss = `#${accent.toString(16).padStart(6, "0")}`;

  // Outer ring fill (dark disc behind the photo).
  ctx.fillStyle = "#16120d";
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();

  // Clipped photo (or fallback emblem).
  ctx.save();
  ctx.beginPath();
  ctx.arc(128, 128, 104, 0, Math.PI * 2);
  ctx.clip();
  const srcKey = `pu-src-${id}`;
  const img = scene.textures.exists(srcKey)
    ? (scene.textures.get(srcKey).getSourceImage() as HTMLImageElement | HTMLCanvasElement)
    : null;
  if (img && (img as HTMLImageElement).width > 0) {
    ctx.drawImage(img, 24, 24, 208, 208);
  } else {
    ctx.fillStyle = accentCss;
    ctx.fillRect(0, 0, 256, 256);
  }
  ctx.restore();

  // Inner dark ring + bold accent ring + outer highlight ring.
  ctx.strokeStyle = "#12100d";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = accentCss;
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(128, 128, 116, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#f5f1e8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.stroke();

  canvas.refresh();
  return key;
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
    width: "100%",
    height: "100%",
    backgroundColor: "#1f1a12",
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    scene: [RaceScene],
  });
}
