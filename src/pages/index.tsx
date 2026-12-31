import { GameCanvas } from "../components/game-canvas";
import { GameHud } from "../components/game-hud";
import { RealtimeDemo } from "../components/realtime-demo";

export default function HomePage() {
  return (
    <main className="flex w-full flex-col items-center gap-8">
      <section className="flex w-full flex-col items-center gap-3 text-center">
        <h1 className="text-3xl font-bold uppercase tracking-[0.08em] text-[var(--brewpub-chalk)] sm:text-4xl">
          Beer Truck Race
        </h1>
        <p className="max-w-[65ch] text-[15px] leading-relaxed text-[var(--brewpub-chalk-dim)]">
          Deliver beer. Steal the lead. Drive the truck, grab the hops, spray your rivals and close
          the last lap first.
        </p>
      </section>

      <GameHud />
      <GameCanvas />
      <RealtimeDemo />
    </main>
  );
}

export const getConfig = async () => {
  return {
    render: "static",
  } as const;
};
