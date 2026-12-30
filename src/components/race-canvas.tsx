"use client";

import { useEffect, useRef, useState } from "react";

import { RaceHud } from "./race-hud";
import { useRaceStore } from "../stores/use-race-store";

/**
 * Client-only race canvas: mounts the RaceScene game lazily and overlays
 * the HUD. Destroys the game on unmount.
 *
 * @example
 * <RaceCanvas trackId="brewery-yard" />
 */
export function RaceCanvas({ trackId, raceId }: { trackId?: string; raceId?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) return;

    let cancelled = false;
    let game: { destroy: (removeCanvas: boolean) => void } | null = null;

    useRaceStore.getState().reset();

    import("../game/race-scene")
      .then(({ createRaceGame }) => {
        if (cancelled) return;
        game = createRaceGame(parent);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      });

    return () => {
      cancelled = true;
      game?.destroy(true);
    };
  }, []);

  return (
    <div className="relative w-full max-w-[800px]">
      <div
        ref={containerRef}
        className="w-full overflow-hidden rounded-xl"
        style={{ aspectRatio: "4 / 3" }}
        aria-label="Race view"
        role="img"
      >
        {error && (
          <p className="p-4 text-sm text-red-300" role="alert">
            Failed to load the race: {error}
          </p>
        )}
      </div>
      <div className="absolute inset-x-2 top-2">
        <RaceHud trackId={trackId} raceId={raceId} />
      </div>
    </div>
  );
}
