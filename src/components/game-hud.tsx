"use client";

import { useGameStore } from "../stores/use-game-store";

/**
 * Demo HUD reading game state from the Zustand store.
 *
 * @example
 * <GameHud />
 */
export function GameHud() {
  const speed = useGameStore((s) => s.speed);
  const hops = useGameStore((s) => s.hops);
  const reset = useGameStore((s) => s.reset);

  return (
    <div className="flex items-center gap-3 rounded-xl bg-black/40 px-4 py-2 text-sm">
      <span>
        Speed: <strong data-testid="speed">{speed}</strong>
      </span>
      <span>
        Hops: <strong data-testid="hops">{hops}</strong>
      </span>
      <button
        type="button"
        onClick={reset}
        className="rounded bg-amber-400 px-2 py-1 font-semibold text-black"
      >
        Reset
      </button>
    </div>
  );
}
