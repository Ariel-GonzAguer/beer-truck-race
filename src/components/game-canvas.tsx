"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Client-only Phaser canvas wrapper. Phaser is imported dynamically inside
 * the effect so it never reaches the SSR bundle and gets its own lazy chunk.
 * The game is destroyed on unmount.
 *
 * @example
 * <GameCanvas />
 */
export function GameCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) return;

    let cancelled = false;
    /** Minimal structural type; avoids importing phaser types at runtime. */
    let game: { destroy: (removeCanvas: boolean) => void } | null = null;

    import("../game/demo-scene")
      .then(({ createGame }) => {
        if (cancelled) return;
        game = createGame(parent);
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
    <div
      ref={containerRef}
      className="w-full max-w-[800px] overflow-hidden rounded-xl"
      style={{ aspectRatio: "4 / 3" }}
      aria-label="Beer Truck Race demo game canvas"
      role="img"
    >
      {error && (
        <p className="p-4 text-sm text-red-300" role="alert">
          Failed to load the game: {error}
        </p>
      )}
    </div>
  );
}
