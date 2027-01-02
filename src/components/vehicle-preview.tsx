"use client";

import { useEffect, useRef, useState } from "react";
import type Phaser from "phaser";
import type { TruckMesh } from "../game/truck-builder";
import type { VehicleId } from "../game/vehicles";

interface PreviewSceneLike {
  setVehicle: (id: VehicleId) => void;
}

/**
 * Live 3D preview of a vehicle: boots a mini Phaser World3D and renders the
 * REAL mesh from truck-builder rotating on a turntable. Same builder as the
 * race, so the preview can never drift from what you'll actually drive.
 *
 * Destroys the game on unmount; swapping vehicleId rebuilds the mesh in place.
 *
 * @example
 * <VehiclePreview vehicleId={vehicle} />
 */
export function VehiclePreview({ vehicleId }: { vehicleId: VehicleId }) {
  const parentRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<PreviewSceneLike | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Boot once (dynamic import keeps Phaser out of the SSR bundle).
  useEffect(() => {
    const parent = parentRef.current;
    if (!parent) return;

    let cancelled = false;
    let game: { destroy: (removeCanvas: boolean) => void } | null = null;

    Promise.all([import("phaser"), import("../game/truck-builder")])
      .then(([Phaser, { buildVehicle }]) => {
        if (cancelled) return;

        class PreviewScene extends Phaser.Scene {
          private world3d?: Phaser.GameObjects.World3D;
          private ride?: TruckMesh;
          private vehicle: VehicleId;

          constructor(id: VehicleId) {
            super();
            this.vehicle = id;
          }

          preload(): void {
            // Textures used by the vehicle builders (same keys as the race).
            if (!this.textures.exists("tex-cab"))
              this.load.image("tex-cab", "/sprites/truck-cab.jpg");
            if (!this.textures.exists("tex-oak"))
              this.load.image("tex-oak", "/sprites/barrel-oak.jpg");
            if (!this.textures.exists("tex-crate"))
              this.load.image("tex-crate", "/sprites/crate-wood.jpg");
            if (!this.textures.exists("tex-asphalt"))
              this.load.image("tex-asphalt", "/sprites/road-asphalt.jpg");
            if (!this.textures.exists("tex-keg"))
              this.load.image("tex-keg", "/sprites/tex-keg.jpg");
            if (!this.textures.exists("tex-truck-box"))
              this.load.image("tex-truck-box", "/sprites/tex-truck-box.jpg");
            if (!this.textures.exists("tex-gt-gold"))
              this.load.image("tex-gt-gold", "/sprites/tex-gt-gold.jpg");
          }

          create(): void {
            const w = this.scale.width;
            const h = this.scale.height;
            this.world3d = this.add.world3D(w / 2, h / 2, w, h);
            this.world3d.setAmbientColor(0x4a4030);
            this.world3d.setDirectionalLight(-0.5, -1, -0.4, 0xffffff, 1.15);

            // Showroom floor: a small asphalt pad.
            const floor = this.world3d.addPlane(0, 0, 0, 9, 9);
            floor.setTexture("tex-asphalt").setTextureRepeat(3, 3);

            this.world3d.camera.setPosition(2.9, 2.1, 3.7);
            this.world3d.camera.lookAt(0, 0.75, 0);

            this.build(this.vehicle);
            sceneRef.current = {
              setVehicle: (id) => {
                this.ride?.container.destroy();
                this.build(id);
              },
            };
          }

          private build(id: VehicleId): void {
            this.ride = buildVehicle(this.world3d!, 0, 0, 0, id);
          }

          override update(_time: number, delta: number): void {
            if (this.ride) this.ride.container.rotationY += delta * 0.0006;
          }
        }

        game = new Phaser.Game({
          type: Phaser.WEBGL,
          parent,
          width: 320,
          height: 200,
          backgroundColor: "#12100c",
          scene: [new PreviewScene(vehicleId)],
        });
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      });

    return () => {
      cancelled = true;
      sceneRef.current = null;
      game?.destroy(true);
    };
  }, []);

  // Swap the ride without rebooting the game.
  useEffect(() => {
    sceneRef.current?.setVehicle(vehicleId);
  }, [vehicleId]);

  return (
    <div
      ref={parentRef}
      className="mx-auto h-[200px] w-full max-w-[320px] overflow-hidden rounded-xl border-2 border-[#0d0b08] bg-[#12100c]"
      role="img"
      aria-label={`Preview of the ${vehicleId} vehicle`}
      data-testid="vehicle-preview"
    >
      {error && (
        <p className="p-4 text-center text-xs text-red-300" role="alert">
          Preview failed to load: {error}
        </p>
      )}
    </div>
  );
}
