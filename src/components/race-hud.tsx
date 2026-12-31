"use client";

import { useEffect, useRef } from "react";

import { pb } from "../lib/pb";
import { POWERUPS } from "../game/powerups";
import { getTrack } from "../game/track";
import { useRaceStore } from "../stores/use-race-store";

/**
 * Race HUD overlay: lap, timer, estimated position, power-up slot and a
 * 2D minimap canvas. Reads the throttled store (~10 Hz).
 *
 * @example
 * <RaceHud trackId="brewery-yard" raceId="abc" />
 */
export function RaceHud({ trackId, raceId }: { trackId?: string; raceId?: string }) {
  const lap = useRaceStore((s) => s.hud.lap);
  const timeMs = useRaceStore((s) => s.hud.timeMs);
  const position = useRaceStore((s) => s.hud.position);
  const speed = useRaceStore((s) => s.hud.speed);
  const truckX = useRaceStore((s) => s.hud.truckX);
  const truckZ = useRaceStore((s) => s.hud.truckZ);
  const finished = useRaceStore((s) => s.finished);
  const result = useRaceStore((s) => s.result);
  const ranking = useRaceStore((s) => s.ranking);
  const powerUp = useRaceStore((s) => s.powerUp);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const track = getTrack(trackId);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      const b = track.bounds;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Track rectangle.
      ctx.fillStyle = "#1e2a3e";
      ctx.fillRect(0, 0, w, h);
      const sx = (x: number) => ((x - b.minX) / (b.maxX - b.minX)) * (w - 8) + 4;
      const sz = (z: number) => ((z - b.minZ) / (b.maxZ - b.minZ)) * (h - 8) + 4;
      ctx.strokeStyle = "#4a5a70";
      ctx.lineWidth = 2;
      ctx.strokeRect(sx(b.minX), sz(b.minZ), sx(b.maxX) - sx(b.minX), sz(b.maxZ) - sz(b.minZ));

      // Obstacles.
      ctx.fillStyle = "#7a5a3a";
      for (const o of track.obstacles) {
        ctx.fillRect(sx(o.minX), sz(o.minZ), sx(o.maxX) - sx(o.minX), sz(o.maxZ) - sz(o.minZ));
      }

      // Checkpoints.
      const colors = ["#d4c24a", "#7ad4c2", "#d47a9a"];
      track.checkpoints.forEach((cp, i) => {
        ctx.fillStyle = colors[i % 3] ?? "#d4c24a";
        ctx.beginPath();
        ctx.arc(sx(cp.x), sz(cp.z), 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Truck dot.
      ctx.fillStyle = "#ffd24a";
      ctx.beginPath();
      ctx.arc(sx(truckX), sz(truckZ), 4, 0, Math.PI * 2);
      ctx.fill();
    };

    draw();
  }, [truckX, truckZ, track]);

  const seconds = Math.floor(timeMs / 1000);
  const time = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  if (finished && result) {
    return (
      <section
        className="flex flex-col items-center gap-2 rounded-xl bg-black/70 p-6 text-center"
        data-testid="race-results"
      >
        <h2 className="text-2xl font-black">Race finished!</h2>
        <p data-testid="result-time">
          Total time: <strong>{(result.timeMs / 1000).toFixed(2)}s</strong>
        </p>
        {result.bestLapMs !== null && (
          <p data-testid="result-best-lap">
            Best lap: <strong>{(result.bestLapMs / 1000).toFixed(2)}s</strong>
          </p>
        )}
        {ranking.length > 0 && (
          <ol className="flex flex-col gap-1 text-sm" data-testid="result-podium">
            {ranking.map((r) => (
              <li key={r.id} className="flex items-center gap-2">
                <span className="w-5 font-bold">{r.position}</span>
                <span>{r.name}</span>
                {r.isBot && <span className="opacity-60">(bot)</span>}
                <span className="ml-2 opacity-80">
                  {r.finished ? `${(r.totalTimeMs / 1000).toFixed(2)}s` : "DNF"}
                </span>
              </li>
            ))}
          </ol>
        )}
        <button
          type="button"
          className="rounded bg-amber-400 px-4 py-2 font-semibold text-black"
          data-testid="back-to-lobby"
          onClick={() => {
            // Leaving the results closes the room (owner rule allows it).
            const go = () => {
              window.location.assign("/lobby");
            };
            if (!raceId) {
              go();
              return;
            }
            void pb
              .collection("races")
              .getOne(raceId)
              .then((race) => {
                const roomId = race?.room;
                if (typeof roomId === "string") {
                  return pb.collection("rooms").update(roomId, { status: "closed" });
                }
              })
              .then(go)
              .catch(go);
          }}
        >
          Back to lobby
        </button>
      </section>
    );
  }

  return (
    <div
      className="flex w-full items-start justify-between gap-3"
      style={{ paddingTop: "var(--safe-top)" }}
      data-testid="race-hud"
    >
      <div className="pointer-events-none flex flex-col gap-1 rounded-xl bg-black/60 px-3 py-2 text-sm">
        <span>
          Lap <strong data-testid="hud-lap">{lap}</strong>/3
        </span>
        <span>
          Time <strong data-testid="hud-time">{time}</strong>
        </span>
        <span>
          Pos <strong data-testid="hud-pos">{position}</strong>
        </span>
        <span>
          Speed <strong>{speed}</strong>
        </span>
      </div>
      <div className="flex flex-col items-center gap-1">
        <div className="pointer-events-none rounded-xl border-2 border-amber-400/60 bg-black/60 p-2 text-xs">
          <span className="opacity-80">Power-up</span>
          <div
            className="mt-1 flex h-10 w-10 items-center justify-center rounded-lg border border-dashed border-amber-400/60 text-lg"
            data-testid="hud-powerup"
          >
            {powerUp ? (
              <img
                src={POWERUPS[powerUp].sprite}
                alt={POWERUPS[powerUp].name}
                title={POWERUPS[powerUp].hint}
                className="h-full w-full rounded-lg object-cover"
              />
            ) : (
              "·"
            )}
          </div>
        </div>
        <canvas
          ref={canvasRef}
          width={120}
          height={90}
          className="pointer-events-none rounded-lg bg-black/60"
          data-testid="hud-minimap"
        />
      </div>
      <div className="pointer-events-none" />
      {powerUp && (
        <button
          type="button"
          onClick={() => {
            // Route through the scene: the canvas exposes the game via a custom event.
            window.dispatchEvent(new CustomEvent("btr-use-powerup"));
          }}
          className="pointer-events-auto fixed bottom-6 right-4 z-10 h-20 w-20 rounded-full border-4 border-amber-400/80 bg-black/60 text-3xl"
          style={{ marginBottom: "var(--safe-bottom)" }}
          data-testid="hud-use-powerup"
        >
          <img
            src={POWERUPS[powerUp].sprite}
            alt={POWERUPS[powerUp].name}
            className="h-full w-full rounded-full object-cover"
          />
        </button>
      )}
    </div>
  );
}
