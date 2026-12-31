import Phaser from "phaser";

import { useGameStore } from "../stores/use-game-store";

interface HopPickup {
  mesh: Phaser.GameObjects.Mesh3D;
  taken: boolean;
}

/**
 * 3D demo scene built on Phaser 4's World3D (WebGL only): a beer delivery
 * truck drives on a flat yard, golden hop cones spawn as pickups, and a
 * follow camera chases the truck. Speed and hops mirror into the Zustand
 * store so the React HUD can display them.
 */
export class DemoScene extends Phaser.Scene {
  private world!: Phaser.GameObjects.World3D;
  private truck!: Phaser.GameObjects.Mesh3D;
  private wheels: Phaser.GameObjects.Mesh3D[] = [];
  private hops: HopPickup[] = [];
  private speed = 0;
  private heading = 0;

  constructor() {
    super("DemoScene");
  }

  create(): void {
    if (this.renderer.type !== Phaser.WEBGL) {
      this.add.text(400, 300, "WebGL required for the 3D demo", { color: "#fff" }).setOrigin(0.5);
      return;
    }

    const { width, height } = this.scale;

    this.world = this.add.world3D(width / 2, height / 2, width, height);
    // Brewpub nocturno: warm taproom light over the yard.
    this.world.setAmbientColor(0x4a3d2a);
    this.world.setDirectionalLight(-0.5, -1, -0.35, 0xffd9a0, 1.15);
    this.world.setBackgroundColor(0x1f1a12);
    this.world.setFog(0x241c10, 40, 120);

    // Ground: a wide green-dark yard.
    this.world.addPlane(0, 0, 0, 120, 120).setTint(0x3e5a3e);

    // A few crates scattered around as landmarks.
    for (const [x, z, tint] of [
      [-8, -6, 0xc08040],
      [9, -14, 0xa06030],
      [-14, 8, 0xb07838],
      [6, 10, 0x9a6a30],
    ] as const) {
      this.world.addBox(x, 0.5, z, 1, 1, 1).setTint(tint);
    }

    // The beer delivery truck: cab + keg barrel on a chassis.
    this.truck = this.world.addContainer(0, 0, 0);
    this.truck.add([
      // Chassis.
      this.world.addBox(0, 0.5, 0, 1.8, 0.4, 3.6).setTint(0x8a4a2a),
      // Cab (front is negative z).
      this.world.addBox(0, 1.15, -1.1, 1.7, 1.2, 1.4).setTint(0xd8b24a),
      // Windshield.
      this.world.addBox(0, 1.4, -1.82, 1.5, 0.55, 0.05).setTint(0x9ad0e8),
      // Beer barrel on the back, standing upright.
      this.world.addCylinder(0, 1.05, 0.9, 0.55, 1.2, undefined, undefined, 12).setTint(0xb0893a),
    ]);

    // Wheels: cylinders rolled on their side, in rolling containers.
    const wheelSpots: Array<[number, number]> = [
      [-0.95, -1.2],
      [0.95, -1.2],
      [-0.95, 1.2],
      [0.95, 1.2],
    ];
    this.wheels = wheelSpots.map(([x, z]) => {
      const wheel = this.world.addContainer(x, 0.35, z);
      wheel.add(
        this.world
          .addCylinder(0, 0, 0, 0.35, 0.28, undefined, undefined, 12)
          .setRotation(0, 0, Math.PI / 2)
          .setTint(0x232323),
      );
      this.truck.add(wheel);
      return wheel;
    });

    // Warm lamp light over the yard.
    this.world.addLight(0, 6, 0, 30, 0xffd9a0, 0.8);

    // Follow camera behind the truck.
    this.world.createFollowControl({
      target: this.truck,
      distance: 9,
      height: 4.2,
      lerp: 0.12,
    });

    // Keyboard controls.
    this.keys = this.input.keyboard?.addKeys("W,A,S,D,UP,LEFT,DOWN,RIGHT") as
      | Record<"W" | "A" | "S" | "D" | "UP" | "LEFT" | "DOWN" | "RIGHT", Phaser.Input.Keyboard.Key>
      | undefined;

    // Touch/mouse: hold to accelerate, drag sideways to steer.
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

    // Spawn a hop pickup every 3 seconds (max 8 on the field).
    this.time.addEvent({
      delay: 3000,
      loop: true,
      callback: () => {
        if (this.hops.filter((h) => !h.taken).length >= 8) return;
        const mesh = this.world.addCone(
          Phaser.Math.Between(-40, 40),
          0.6,
          Phaser.Math.Between(-40, 40),
          0.45,
          0.9,
          undefined,
          undefined,
          8,
        );
        mesh.setTint(0xd4c24a);
        const hop: HopPickup = { mesh, taken: false };
        this.hops.push(hop);
      },
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.hops = [];
      this.wheels = [];
    });
  }

  update(time: number, delta: number): void {
    if (!this.truck) return;
    const seconds = delta / 1000;

    // Steering with A/D or left/right; throttle with W/up, brake with S/down.
    const turn =
      (this.keys?.A.isDown || this.keys?.LEFT.isDown ? 1 : 0) -
      (this.keys?.D.isDown || this.keys?.RIGHT.isDown ? 1 : 0);
    const throttle =
      (this.keys?.W.isDown || this.keys?.UP.isDown ? 1 : 0) -
      (this.keys?.S.isDown || this.keys?.DOWN.isDown ? 1 : 0);

    // Touch/mouse override: hold anywhere accelerates, drag steers.
    let turnTouch = 0;
    if (this.pointerActive) {
      const mid = this.scale.width / 2;
      turnTouch = Phaser.Math.Clamp((this.pointerX - mid) / (this.scale.width / 3), -1, 1);
    }
    const turnTotal = this.pointerActive ? turnTouch : turn;
    const throttleTotal = this.pointerActive ? 1 : throttle;

    if (throttleTotal > 0) {
      this.speed = Math.min(this.speed + 14 * seconds, 18);
    } else if (throttleTotal < 0) {
      this.speed = Math.max(this.speed - 18 * seconds, -6);
    } else {
      this.speed *= 1 - 2.2 * seconds; // coast to a stop
    }

    this.heading += turnTotal * 1.8 * seconds * Math.sign(this.speed || 1);
    this.truck.rotationY = this.heading;

    // Forward is negative z of the truck's local space.
    const sin = Math.sin(this.heading);
    const cos = Math.cos(this.heading);
    this.truck.x -= sin * this.speed * seconds;
    this.truck.z -= cos * this.speed * seconds;

    // Roll the wheels with the speed.
    for (const wheel of this.wheels) {
      wheel.rotationX -= (this.speed * seconds) / 0.35;
    }

    // Pickups: bobbing + collection by distance.
    for (const hop of this.hops) {
      if (hop.taken) continue;
      hop.mesh.y = 0.6 + Math.sin(time * 0.004 + hop.mesh.x) * 0.12;
      const dx = hop.mesh.x - this.truck.x;
      const dz = hop.mesh.z - this.truck.z;
      if (dx * dx + dz * dz < 2.2 * 2.2) {
        hop.taken = true;
        hop.mesh.destroy();
        useGameStore.getState().collectHop();
      }
    }
    if (this.hops.some((h) => h.taken)) {
      this.hops = this.hops.filter((h) => !h.taken);
    }

    useGameStore.getState().setSpeed(Math.round(Math.abs(this.speed) * 10));
  }

  private keys?: Record<
    "W" | "A" | "S" | "D" | "UP" | "LEFT" | "DOWN" | "RIGHT",
    Phaser.Input.Keyboard.Key
  >;
  private pointerActive = false;
  private pointerX = 0;
}

/**
 * Creates the Phaser game mounted on the given parent element.
 *
 * @example
 * const game = createGame(document.getElementById('game')!);
 * // later: game.destroy(true)
 */
export function createGame(parent: HTMLElement): Phaser.Game {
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
    scene: [DemoScene],
  });
}
