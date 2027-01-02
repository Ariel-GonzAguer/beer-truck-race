"use client";

import { useEffect, useRef, useState } from "react";

import { RaceHud } from "./race-hud";
import { TouchControls } from "./touch-controls";
import { setRaceSession } from "../game/race-session";
import { useRaceStore } from "../stores/use-race-store";

/**
 * Client-only fullscreen race view: mounts the RaceScene game over the whole
 * viewport (covering the site chrome) and overlays the HUD on top.
 * Destroys the game on unmount.
 *
 * @example
 * <RaceCanvas trackId="brewery-yard" raceId="abc" botSeed={42} botCount={6} myUserId="u1" />
 */
export function RaceCanvas({
  trackId,
  raceId,
  botSeed,
  botCount,
  startAt,
  myUserId,
}: {
  trackId?: string;
  raceId?: string;
  botSeed?: number;
  botCount?: number;
  startAt?: number;
  myUserId?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) return;

    let cancelled = false;
    let game: { destroy: (removeCanvas: boolean) => void } | null = null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    useRaceStore.getState().reset();
    setRaceSession({ trackId, raceId, botSeed, botCount, myUserId, startAt });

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
      document.body.style.overflow = prevOverflow;
      game?.destroy(true);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#12100c] select-none">
      <div
        ref={containerRef}
        className="h-full w-full touch-none"
        aria-label="Race view"
        role="img"
      />
      {error && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-6">
          <p className="max-w-md text-center text-base text-red-300" role="alert">
            Failed to load the race: {error}
          </p>
        </div>
      )}
      <TouchControls />
      <RaceHud trackId={trackId} raceId={raceId} myUserId={myUserId} />
    </div>
  );
}
