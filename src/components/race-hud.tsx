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

      // Tap-handle face: warm dark ground inside a circular clip.
      ctx.save();
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, Math.min(w, h) / 2 - 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#221c14";
      ctx.fillRect(0, 0, w, h);

      // Map the square track bounds into the circular face (fit, centered).
      const span = Math.max(b.maxX - b.minX, b.maxZ - b.minZ);
      const scale = (Math.min(w, h) - 20) / span;
      const offX = w / 2 - ((b.minX + b.maxX) / 2) * scale;
      const offZ = h / 2 - ((b.minZ + b.maxZ) / 2) * scale;
      const sx = (x: number) => x * scale + offX;
      const sz = (z: number) => z * scale + offZ;

      // Circuit outline in chalk.
      ctx.strokeStyle = "rgba(245, 241, 232, 0.5)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx(b.minX), sz(b.minZ), sx(b.maxX) - sx(b.minX), sz(b.maxZ) - sz(b.minZ));

      // Obstacles: crates in steel.
      ctx.fillStyle = "rgba(138, 155, 176, 0.45)";
      for (const o of track.obstacles) {
        ctx.fillRect(sx(o.minX), sz(o.minZ), sx(o.maxX) - sx(o.minX), sz(o.maxZ) - sz(o.minZ));
      }

      // Checkpoints: amber taps.
      const colors = ["#f5a623", "#7aba6a", "#d06845"];
      track.checkpoints.forEach((cp, i) => {
        ctx.fillStyle = colors[i % 3] ?? "#f5a623";
        ctx.beginPath();
        ctx.arc(sx(cp.x), sz(cp.z), 3.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Truck dot: amber with a chalk ring.
      ctx.fillStyle = "#f5a623";
      ctx.beginPath();
      ctx.arc(sx(truckX), sz(truckZ), 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(245, 241, 232, 0.8)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(sx(truckX), sz(truckZ), 6.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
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
      <div className="pointer-events-none flex flex-col gap-0.5 rounded-xl border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-sink)]/90 px-3 py-2">
        <span>
          <span className="chalk text-2xl chalk-write" data-testid="hud-lap">
            {lap}
          </span>
          <span className="opacity-60 text-xs"> /3</span>
        </span>
        <span>
          <span className="chalk text-2xl" data-testid="hud-time">
            {time}
          </span>
        </span>
        <span>
          <span className="chalk text-2xl" data-testid="hud-pos">
            {position}
          </span>
        </span>
        <span>
          <span className="chalk text-2xl" data-testid="hud-speed">
            {speed}
          </span>
        </span>
      </div>
      <div className="flex flex-col items-center gap-1">
        <div className="pointer-events-none rounded-xl border border-[var(--brewpub-amber-dim)] bg-[var(--brewpub-ground-sink)]/90 p-2 text-xs">
          <span className="text-[10px] uppercase tracking-[0.08em] text-[var(--brewpub-steel)]">
            Power-up
          </span>
          <div
            className="mt-1 flex h-10 w-10 items-center justify-center rounded-lg border border-dashed border-[var(--brewpub-amber-dim)]"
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
          width={96}
          height={96}
          className="pointer-events-none rounded-full border-4 border-[var(--brewpub-amber-dim)] bg-[var(--brewpub-ground-sink)]/95 shadow-lg shadow-black/60"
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
          className="pointer-events-auto fixed bottom-6 right-4 z-10 h-20 w-20 rounded-full border-4 border-[var(--brewpub-amber)] bg-[var(--brewpub-ground-sink)]/90 shadow-lg shadow-black/50"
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
