import { GameCanvas } from "../components/game-canvas";
import { GameHud } from "../components/game-hud";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col items-center gap-4 px-4 pt-[var(--safe-top)] pb-[var(--safe-bottom)]">
      <h1 className="text-2xl font-black tracking-tight">Beer Truck Race</h1>
      <p className="text-sm opacity-80">
        Phase 1 scaffold demo: Phaser scene + Zustand HUD. Drive the truck with the arrow keys; on
        mobile, tap the canvas and drag.
      </p>
      <GameHud />
      <GameCanvas />
    </main>
  );
}

export const getConfig = async () => {
  return {
    render: "static",
  } as const;
};
