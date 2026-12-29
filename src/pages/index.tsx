import { GameCanvas } from "../components/game-canvas";
import { GameHud } from "../components/game-hud";
import { RealtimeDemo } from "../components/realtime-demo";

export default function HomePage() {
  return (
    <main className="flex flex-col items-center gap-4">
      <h1 className="text-2xl font-black tracking-tight">Beer Truck Race</h1>
      <p className="text-sm opacity-80">
        Phase 1 scaffold demo: Phaser scene + Zustand HUD. Drive the truck with the arrow keys; on
        mobile, tap the canvas and drag.
      </p>
      <GameHud />
      <GameCanvas />
      <RealtimeDemo />
      <a href="/login" className="rounded bg-amber-400 px-4 py-2 font-semibold text-black">
        Player login
      </a>
    </main>
  );
}

export const getConfig = async () => {
  return {
    render: "static",
  } as const;
};
