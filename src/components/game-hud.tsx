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
    <div className="flex items-center gap-4 rounded-xl border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-raise)] px-4 py-2.5 text-sm">
      <span>
        Speed: <strong data-testid="speed">{speed}</strong>
      </span>
      <span>
        Hops: <strong data-testid="hops">{hops}</strong>
      </span>
      <button
        type="button"
        onClick={reset}
        className="rounded-lg bg-[var(--brewpub-amber)] px-3 py-1.5 font-bold uppercase text-[var(--brewpub-ground)]"
      >
        Reset
      </button>
    </div>
  );
}
