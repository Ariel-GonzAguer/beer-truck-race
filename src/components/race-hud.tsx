"use client";

import { useEffect, useRef, useState } from "react";

import { pb } from "../lib/pb";
import { countdownLive, getCountdown } from "../game/countdown";
import { POWERUPS, POWERUP_IDS, type PowerUpId } from "../game/powerups";
import { POST_CLEARANCE, START_LINE_OFFSET, TRACK_NAMES, getTrack } from "../game/track";
import { LAPS_TO_FINISH } from "../game/lap-tracker";
import { useRaceStore } from "../stores/use-race-store";

/**
 * Pre-race countdown overlay: shows 3, 2, 1 while the scene holds the grid,
 * then disappears when the race starts. Polls the shared countdown module
 * (written by the scene each frame) at ~10 Hz.
 *
 * @example
 * <CountdownOverlay />
 */
function CountdownOverlay() {
  /** null = hide; "loading" = scene not ready (logo only); "go" = race started. */
  const [seconds, setSeconds] = useState<number | "loading" | "go" | null>("loading");
  const sawCountdownRef = useRef(false);
  const goTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 100) return;
      last = now;
      if (!countdownLive()) {
        // Scene still loading (never wrote the countdown): keep the cover up.
        setSeconds("loading");
        return;
      }
      const ms = getCountdown();
      if (ms > 0) {
        sawCountdownRef.current = true;
        setSeconds(Math.ceil(ms / 1000));
        return;
      }
      // Countdown finished: flash "GO!" once, but only when a countdown was
      // actually on screen (resuming a race never shows a phantom GO).
      if (sawCountdownRef.current) {
        sawCountdownRef.current = false;
        setSeconds("go");
        if (goTimerRef.current) window.clearTimeout(goTimerRef.current);
        goTimerRef.current = window.setTimeout(() => setSeconds(null), 900);
        return;
      }
      setSeconds(null);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      if (goTimerRef.current) window.clearTimeout(goTimerRef.current);
    };
  }, []);

  if (seconds === null) return null;
  const showNumber = seconds !== "loading";
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center">
      <img
        src="/gatoRojoLab.png"
        alt="Gato Rojo Lab"
        className="absolute inset-0 h-full w-full object-cover"
        data-testid="hud-countdown-logo"
      />
      {showNumber && seconds !== "go" && (
        <p
          key={seconds}
          className="anim-bounce-in chalk relative text-8xl font-black not-italic"
          style={{ color: "#1a1612" }}
          data-testid="hud-countdown"
        >
          {typeof seconds === "number" && seconds > 3 ? "READY" : seconds}
        </p>
      )}
      {seconds === "go" && (
        <p
          className="anim-bounce-in chalk relative text-7xl font-black not-italic text-[var(--brewpub-amber)] drop-shadow-[0_10px_28px_rgba(0,0,0,0.85)] sm:text-8xl"
          data-testid="hud-go"
        >
          GO!
        </p>
      )}
    </div>
  );
}

/** Hex accents matching POWERUP_ACCENTS in race-scene.ts. */
const POWERUP_HEX: Record<PowerUpId, string> = {
  lupulo: "#7aba6a",
  malta: "#f5a623",
  agua: "#56b8e8",
  levadura: "#d06845",
};

/** Checkpoint gate colors matching track.ts GATES (cp0 amber, cp1 green, cp2 copper). */
const CP_HEX = ["#f5a623", "#7aba6a", "#d06845"];

/**
 * Formats milliseconds as a racing clock `MM:SS.d`.
 *
 * @example
 * formatRaceClock(83425); // "01:23.4"
 */
function formatRaceClock(timeMs: number): string {
  const tenths = Math.floor(Math.max(0, timeMs) / 100);
  const d = tenths % 10;
  const totalSec = Math.floor(tenths / 10);
  const s = totalSec % 60;
  const m = Math.floor(totalSec / 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${d}`;
}

/**
 * Race HUD overlay over the fullscreen canvas: lap + checkpoint progress,
 * position, timer, speed, next-checkpoint minimap, active effect countdown,
 * power-up dock and a full-screen results modal once the 3rd lap is done.
 *
 * @example
 * <RaceHud trackId="brewery-yard" raceId="abc" myUserId="u1" />
 */
export function RaceHud({
  trackId,
  raceId,
  myUserId,
}: {
  trackId?: string;
  raceId?: string;
  myUserId?: string;
}) {
  const lap = useRaceStore((s) => s.hud.lap);
  const checkpointIndex = useRaceStore((s) => s.hud.checkpointIndex);
  const timeMs = useRaceStore((s) => s.hud.timeMs);
  const position = useRaceStore((s) => s.hud.position);
  const speed = useRaceStore((s) => s.hud.speed);
  const truckX = useRaceStore((s) => s.hud.truckX);
  const truckZ = useRaceStore((s) => s.hud.truckZ);
  const heading = useRaceStore((s) => s.hud.heading);
  const activeEffect = useRaceStore((s) => s.hud.activeEffect);
  const finished = useRaceStore((s) => s.finished);
  const result = useRaceStore((s) => s.result);
  const ranking = useRaceStore((s) => s.ranking);
  const powerUp = useRaceStore((s) => s.powerUp);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const track = getTrack(trackId);
  /** Track accent color as CSS hex for the HUD labels. */
  const accentHex = `#${track.theme.accent.toString(16).padStart(6, "0")}`;

  // Phase 11 race-feel: flash "LAP N/3" whenever a lap is completed.
  const [lapFlash, setLapFlash] = useState<number | null>(null);
  const prevLapRef = useRef(lap);
  useEffect(() => {
    if (lap > prevLapRef.current && lap <= LAPS_TO_FINISH) {
      setLapFlash(lap);
      prevLapRef.current = lap;
      const t = window.setTimeout(() => setLapFlash(null), 1300);
      return () => window.clearTimeout(t);
    }
    prevLapRef.current = lap;
  }, [lap]);

  // Phase 11 race-feel: pop + color on the position number when it moves.
  const [posPop, setPosPop] = useState<"up" | "down" | null>(null);
  const prevPosRef = useRef(position);
  useEffect(() => {
    if (position !== prevPosRef.current) {
      setPosPop(position < prevPosRef.current ? "up" : "down");
      prevPosRef.current = position;
      const t = window.setTimeout(() => setPosPop(null), 600);
      return () => window.clearTimeout(t);
    }
    prevPosRef.current = position;
  }, [position]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const b = track.bounds;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 22);
    ctx.fillStyle = "#17130e";
    ctx.fill();
    ctx.clip();

    const pad = 22;
    const scale = Math.min(
      (w - pad * 2) / (b.maxX - b.minX),
      (h - pad * 2 - 16) / (b.maxZ - b.minZ),
    );
    const offX = w / 2 - ((b.minX + b.maxX) / 2) * scale;
    const offZ = (h + 12) / 2 - ((b.minZ + b.maxZ) / 2) * scale;
    const sx = (x: number) => x * scale + offX;
    const sz = (z: number) => z * scale + offZ;
    const sw = (worldW: number) => Math.max(2, worldW * scale);

    // Infield grass base (the asphalt comes from data-driven road strips).
    ctx.fillStyle = "#26301f";
    ctx.fillRect(sx(b.minX), sz(b.minZ), sw(b.maxX - b.minX), sw(b.maxZ - b.minZ));
    ctx.strokeStyle = "rgba(245, 241, 232, 0.28)";
    ctx.lineWidth = 2;
    ctx.strokeRect(sx(b.minX), sz(b.minZ), sw(b.maxX - b.minX), sw(b.maxZ - b.minZ));

    // Asphalt strips (rotated rects) from the track data.
    for (const strip of track.road) {
      ctx.save();
      ctx.translate(sx(strip.x), sz(strip.z));
      ctx.rotate(-(strip.angle ?? 0));
      ctx.fillStyle = "#3b352d";
      ctx.fillRect(-sw(strip.w) / 2, -sw(strip.d) / 2, sw(strip.w), sw(strip.d));
      ctx.restore();
    }

    // Crate stacks on the infield (subtle brown blocks).
    ctx.fillStyle = "rgba(160, 120, 70, 0.55)";
    for (const o of track.obstacles) {
      ctx.fillRect(sx(o.minX), sz(o.minZ), sx(o.maxX) - sx(o.minX), sz(o.maxZ) - sz(o.minZ));
    }

    // Jump ramps: hazard-amber footprints with a launch-direction tick.
    for (const r of track.ramps) {
      ctx.fillStyle = "#c78318";
      ctx.fillRect(sx(r.x - r.halfLen), sz(r.z - r.halfWid), sw(r.halfLen * 2), sw(r.halfWid * 2));
      ctx.strokeStyle = "#f5a623";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx(r.x), sz(r.z));
      const dx = r.dir === "e" ? 1 : r.dir === "w" ? -1 : 0;
      const dz = r.dir === "s" ? 1 : r.dir === "n" ? -1 : 0;
      ctx.lineTo(sx(r.x + dx * 4.5), sz(r.z + dz * 4.5));
      ctx.stroke();
    }

    // Power-up pads colored by which power-up spawns there.
    track.pickups.forEach((spot, i) => {
      const id = POWERUP_IDS[i % POWERUP_IDS.length]!;
      ctx.fillStyle = POWERUP_HEX[id];
      ctx.beginPath();
      ctx.arc(sx(spot.x), sz(spot.z), 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#12100c";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // Checkpoint stripes across the asphalt + highlight the NEXT required gate.
    const gapHalf = track.roadWidth / 2 + POST_CLEARANCE;
    track.checkpointGates.forEach((g) => {
      const isNext = checkpointIndex === g.cp;
      const isDone = checkpointIndex > g.cp;
      const accent = CP_HEX[g.cp % CP_HEX.length] ?? "#f5a623";
      const acrossX = g.span === "x";
      const halfSpan = gapHalf * scale;
      const thickness = isNext ? 5 : 3.5;
      const x0 = acrossX ? sx(g.center.x) - halfSpan : sx(g.center.x) - thickness / 2;
      const z0 = acrossX ? sz(g.center.z) - thickness / 2 : sz(g.center.z) - halfSpan;
      const rw = acrossX ? halfSpan * 2 : thickness;
      const rh = acrossX ? thickness : halfSpan * 2;

      if (isNext) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.45 + 0.25 * Math.sin(performance.now() * 0.008);
        ctx.beginPath();
        ctx.arc(sx(g.center.x), sz(g.center.z), 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.globalAlpha = isDone ? 0.45 : 1;
      ctx.fillStyle = accent;
      ctx.fillRect(x0, z0, rw, rh);
      ctx.globalAlpha = 1;
    });

    // Start/finish checkered strip on the spawn straight (spawn.x + offset).
    const startX = track.spawn.x + START_LINE_OFFSET;
    const startZ = track.spawn.z;
    const fx = sx(startX);
    const zTop = sz(startZ - track.roadWidth / 2);
    const zSpan = track.roadWidth * scale;
    const cells = 8;
    const cellH = zSpan / cells;
    const metaNext = checkpointIndex >= track.checkpoints.length;
    const stripW = metaNext ? 6 : 4.5;
    for (let row = 0; row < cells; row++) {
      for (let col = 0; col < 2; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? "#f5f1e8" : "#12100c";
        ctx.fillRect(
          fx - stripW / 2 + col * (stripW / 2),
          zTop + row * cellH,
          stripW / 2 + 0.5,
          cellH + 0.4,
        );
      }
    }
    if (metaNext) {
      ctx.strokeStyle = "#f5a623";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(fx, sz(startZ), 15, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Infield labels: CP numbers near gates (placed inside the infield side).
    ctx.font = "700 13px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    track.checkpointGates.forEach((g) => {
      ctx.fillStyle = "rgba(245, 241, 232, 0.72)";
      ctx.fillText(`Check Point ${g.cp + 1}`, sx(g.center.x), sz(g.center.z));
    });

    // Truck direction arrow (forward = (-sin h, -cos h) in x/z -> rotate(-heading)).
    ctx.save();
    ctx.translate(sx(truckX), sz(truckZ));
    ctx.rotate(-heading);
    ctx.fillStyle = "#f5a623";
    ctx.strokeStyle = "#12100c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -8.5);
    ctx.lineTo(6, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }, [truckX, truckZ, heading, checkpointIndex, track]);

  if (finished && result) {
    return (
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-md"
        style={{
          paddingTop: "calc(1rem + var(--safe-top))",
          paddingBottom: "calc(1rem + var(--safe-bottom))",
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="race-results-title"
      >
        <section
          className="my-auto w-full max-w-lg rounded-3xl border border-[#f5a623]/35 bg-[#1a1612] p-6 text-[#f5f1e8] shadow-[0_24px_64px_rgba(0,0,0,0.75)] sm:p-8"
          data-testid="race-results"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#f5a623]">
            <span style={{ color: accentHex }}>
              {TRACK_NAMES[track.id]} · {LAPS_TO_FINISH} laps complete
            </span>
          </p>
          <h2
            id="race-results-title"
            className="mt-1 text-3xl font-extrabold text-[#f5f1e8] sm:text-4xl"
          >
            Race finished!
          </h2>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[#f5a623]/25 bg-[#12100c] p-3.5">
              <p data-testid="result-time" className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#a9b8cb]">
                  Total time
                </span>
                <strong className="chalk text-xl not-italic sm:text-2xl">
                  {(result.timeMs / 1000).toFixed(2)}s
                </strong>
              </p>
            </div>
            <div className="rounded-2xl border border-[#f5a623]/25 bg-[#12100c] p-3.5">
              <p data-testid="result-best-lap" className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#a9b8cb]">
                  Best lap
                </span>
                <strong className="chalk text-xl not-italic text-[#f5a623] sm:text-2xl">
                  {result.bestLapMs !== null ? `${(result.bestLapMs / 1000).toFixed(2)}s` : "—"}
                </strong>
              </p>
            </div>
          </div>

          {ranking.length > 0 && (
            <div className="mt-5">
              <h3 className="text-xs font-bold text-[#a9b8cb]">Standings</h3>
              <ol className="mt-2 flex flex-col gap-1.5" data-testid="result-podium">
                {ranking.map((r, index) => {
                  const isMe = myUserId !== undefined && r.id === myUserId;
                  // Phase 11: SVG medals (gold/silver/bronze) with a pop-in for
                  // the top 3; plain circle for the rest of the grid.
                  const medalColor =
                    r.position === 1 ? "#f5c542" : r.position === 2 ? "#c9d2dc" : "#d06845";
                  return (
                    <li
                      key={r.id}
                      className={`anim-podium flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${
                        isMe
                          ? "border border-[#f5a623]/45 bg-[#f5a623]/12 font-semibold"
                          : "border border-white/5 bg-[#12100c]/80"
                      }`}
                      style={{ animationDelay: `${index * 110}ms` }}
                    >
                      {r.position <= 3 ? (
                        <svg
                          viewBox="0 0 24 26"
                          className="anim-medal h-8 w-8 shrink-0"
                          style={{ animationDelay: `${index * 110 + 150}ms` }}
                          aria-hidden
                        >
                          <polygon points="5,0 19,0 12,11" fill={medalColor} opacity="0.55" />
                          <circle
                            cx="12"
                            cy="16"
                            r="7.5"
                            fill={medalColor}
                            stroke="#12100c"
                            strokeWidth="1.5"
                          />
                          <text
                            x="12"
                            y="19.5"
                            textAnchor="middle"
                            fontSize="9.5"
                            fontWeight="900"
                            fill={r.position === 3 ? "#fff4ee" : "#12100c"}
                          >
                            {r.position}
                          </text>
                        </svg>
                      ) : (
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#241e17] text-xs font-black text-[#a9b8cb]"
                          style={{ animationDelay: `${index * 110}ms` }}
                        >
                          {r.position}
                        </span>
                      )}
                      <span className="min-w-0 flex-1 truncate text-[#f5f1e8]">{r.name}</span>
                      {isMe && (
                        <span className="rounded bg-[#f5a623]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#f5a623]">
                          YOU
                        </span>
                      )}
                      {r.isBot && (
                        <span className="rounded border border-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#a9b8cb]">
                          BOT
                        </span>
                      )}
                      <span className="chalk min-w-[4.5rem] text-right text-sm not-italic">
                        {r.finished ? `${(r.totalTimeMs / 1000).toFixed(2)}s` : "Racing"}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              className="h-12 flex-1 rounded-xl bg-[#f5a623] text-sm font-bold text-[#12100c] shadow-[0_6px_20px_rgba(245,166,35,0.25)] transition-colors hover:bg-[#ffbe4d]"
              data-testid="back-to-lobby"
              onClick={() => {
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
            <a
              href="/profile"
              className="flex h-12 items-center justify-center rounded-xl border border-white/15 bg-transparent px-5 text-sm font-semibold text-[#f5f1e8] no-underline transition-colors hover:bg-white/5"
            >
              My stats
            </a>
          </div>
        </section>
      </div>
    );
  }

  const time = formatRaceClock(timeMs);
  const totalRacers = ranking.length;
  const nextLabel =
    checkpointIndex < track.checkpoints.length
      ? `Check Point ${checkpointIndex + 1}`
      : "Finish line";
  const accent = powerUp ? POWERUP_HEX[powerUp] : null;
  const activeDef = activeEffect ? POWERUPS[activeEffect.id] : null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 select-none text-[#f5f1e8]"
      data-testid="race-hud"
    >
      {/* Pre-race countdown overlay: 3, 2, 1, GO before the clock starts. */}
      <CountdownOverlay />

      {/* Phase 11: flash "LAP N/3" right after a lap completes. */}
      {lapFlash !== null && (
        <div
          className="pointer-events-none absolute inset-x-0 z-30 flex justify-center"
          style={{ top: "16%" }}
        >
          <p
            className="anim-lap-flash chalk text-5xl font-black not-italic text-[var(--brewpub-amber)] drop-shadow-[0_10px_28px_rgba(0,0,0,0.8)] sm:text-6xl"
            data-testid="hud-lap-flash"
          >
            LAP {lapFlash}/{LAPS_TO_FINISH}
          </p>
        </div>
      )}

      {/* Top-left: lap, checkpoint progress, position and timer instrument cluster. */}
      <div
        className="absolute left-3 w-[10.75rem] rounded-2xl border border-[#f5a623]/25 bg-[#12100c]/88 p-3 shadow-[0_10px_28px_rgba(0,0,0,0.5)] backdrop-blur-md sm:left-5 sm:w-[13rem]"
        style={{ top: "calc(0.75rem + var(--safe-top))" }}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#f5a623]">Lap</p>
            <p className="mt-0.5 flex items-baseline">
              <span
                className="chalk text-3xl font-bold not-italic leading-none"
                data-testid="hud-lap"
              >
                {lap}
              </span>
              <span className="ml-1 text-xs font-semibold text-[#f5f1e8]/65">
                /{LAPS_TO_FINISH}
              </span>
            </p>
          </div>
          <div className="border-l border-white/10 pl-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#a9b8cb]">Pos</p>
            <p className="mt-0.5 flex items-baseline">
              <span
                className={`chalk text-3xl font-bold not-italic leading-none text-[#f5a623] ${
                  posPop ? "anim-pop" : ""
                }`}
                style={posPop ? { color: posPop === "up" ? "#7aba6a" : "#e05252" } : undefined}
                data-testid="hud-pos"
              >
                {position}
              </span>
              {totalRacers > 0 && (
                <span className="ml-0.5 text-xs font-semibold text-[#f5f1e8]/65">
                  /{totalRacers}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="mt-3">
          <div className="grid grid-cols-4 gap-1" aria-hidden="true">
            {Array.from({ length: LAPS_TO_FINISH + 1 }, (_, i) => {
              const done = checkpointIndex > i;
              const next = checkpointIndex === i;
              const bg = done
                ? (CP_HEX[i] ?? "#f5f1e8")
                : next
                  ? "rgba(245,166,35,0.45)"
                  : "rgba(255,255,255,0.12)";
              return (
                <div
                  key={i}
                  className={`h-1.5 rounded-full ${next ? "ring-1 ring-[#f5a623]" : ""}`}
                  style={{ backgroundColor: bg }}
                />
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] font-semibold text-[#f5f1e8]">
            <span className="text-[#f5f1e8]/60">Next: </span>
            <span className="text-[#f5a623]">{nextLabel}</span>
          </p>
        </div>

        <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#a9b8cb]">
            Time
          </span>
          <span
            className="chalk text-base font-bold not-italic tabular-nums"
            data-testid="hud-time"
          >
            {time}
          </span>
        </div>
      </div>

      {/* Active timed power-up banner (turbo / growth countdown). */}
      {activeEffect && activeDef && (
        <div
          className="absolute left-1/2 w-48 -translate-x-1/2 rounded-2xl border bg-[#12100c]/90 px-3 py-2 shadow-[0_10px_28px_rgba(0,0,0,0.5)] backdrop-blur-md sm:w-56"
          style={{
            top: "calc(11.5rem + var(--safe-top))",
            borderColor: `${POWERUP_HEX[activeEffect.id]}80`,
          }}
        >
          <div className="flex items-center gap-2">
            <img
              src={activeDef.sprite}
              alt=""
              className="h-7 w-7 rounded-full object-cover"
              style={{ boxShadow: `0 0 0 2px ${POWERUP_HEX[activeEffect.id]}` }}
            />
            <span className="flex-1 text-xs font-bold uppercase tracking-[0.08em]">
              {activeDef.name}
            </span>
            <span className="chalk text-xs not-italic">
              {(activeEffect.remainingMs / 1000).toFixed(1)}s
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full transition-all duration-100"
              style={{
                width: `${Math.min(100, (activeEffect.remainingMs / activeDef.effectMs) * 100)}%`,
                backgroundColor: POWERUP_HEX[activeEffect.id],
              }}
            />
          </div>
        </div>
      )}

      {/* Top-right: minimap with asphalt ring, next checkpoint and heading arrow. */}
      <div
        className="absolute right-3 rounded-2xl border border-[#f5a623]/25 bg-[#12100c]/88 p-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.5)] backdrop-blur-md sm:right-5"
        style={{ top: "calc(0.75rem + var(--safe-top))" }}
      >
        <canvas
          ref={canvasRef}
          width={264}
          height={264}
          className="block h-28 w-28 rounded-xl sm:h-36 sm:w-36"
          data-testid="hud-minimap"
        />
        <p
          className="pt-1 text-center text-[9px] font-semibold uppercase tracking-[0.14em] text-[#a9b8cb]"
          style={{ color: accentHex }}
        >
          <span data-testid="hud-track-name">{TRACK_NAMES[track.id]}</span>
        </p>
      </div>

      {/* Bottom-left: speedometer + control hints (mobile: compact so the
          steering arrows below stay clear of it). */}
      <div
        className="absolute left-3 flex flex-col gap-1.5 sm:left-5"
        style={{ bottom: "calc(0.75rem + var(--safe-bottom))" }}
      >
        <div className="w-fit rounded-2xl border border-[#f5a623]/25 bg-[#12100c]/88 px-2.5 py-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.5)] backdrop-blur-md sm:w-auto sm:px-3 sm:py-2">
          {/* Phase 11: needle gauge, scale up to turbo (1.5 x 18 u/s x 10). */}
          <svg viewBox="0 0 80 46" className="h-9 w-[72px]" data-testid="hud-speedo" aria-hidden>
            <path
              d="M 8 42 A 32 32 0 0 1 72 42"
              fill="none"
              stroke="#3b352d"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M 8 42 A 32 32 0 0 1 72 42"
              fill="none"
              stroke="#f5a623"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={`${Math.min(speed / 270, 1) * 100.5} 999`}
            />
            <line
              x1="40"
              y1="42"
              x2="40"
              y2="14"
              stroke="#f5f1e8"
              strokeWidth="2.5"
              strokeLinecap="round"
              style={{
                transform: `rotate(${Math.min(speed / 270, 1) * 180 - 90}deg)`,
                transformOrigin: "40px 42px",
                transition: "transform 120ms linear",
              }}
            />
            <circle cx="40" cy="42" r="3.5" fill="#f5a623" />
          </svg>
          <p className="flex items-baseline">
            <span
              className="chalk text-2xl font-bold not-italic leading-none sm:text-4xl"
              data-testid="hud-speed"
            >
              {speed}
            </span>
            <span className="ml-1.5 text-[10px] font-semibold text-[#a9b8cb] sm:text-[11px]">
              km/h
            </span>
          </p>
        </div>
        <p className="hidden rounded-lg bg-black/45 px-2 py-1 text-[11px] text-[#f5f1e8]/75 sm:block">
          <span className="font-semibold text-[#f5f1e8]">WASD / Arrows</span> drive ·{" "}
          <span className="font-semibold text-[#f5f1e8]">Space</span> power-up
        </p>
        <p className="w-fit rounded-lg bg-black/45 px-2 py-1 text-[10px] text-[#f5f1e8]/80 sm:hidden">
          Arrows to steer · GAS / REV to drive · Tap the button for power-ups
        </p>
      </div>

      {/* Bottom-right: power-up slot + big fire button (Space or tap). */}
      <div
        className="absolute right-3 flex flex-col items-end gap-2 sm:right-5"
        style={{ bottom: "calc(0.75rem + var(--safe-bottom))" }}
      >
        <div
          className="rounded-2xl border bg-[#12100c]/88 p-2 shadow-[0_10px_28px_rgba(0,0,0,0.5)] backdrop-blur-md"
          style={{
            borderColor: accent ? `${accent}70` : "rgba(245,166,35,0.2)",
          }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-12 w-12 items-center justify-center overflow-hidden rounded-full sm:h-14 sm:w-14 ${
                powerUp ? "border-2" : "border-2 border-dashed border-white/20 bg-white/5"
              }`}
              style={accent ? { borderColor: accent } : undefined}
              data-testid="hud-powerup"
            >
              {powerUp ? (
                <img
                  src={POWERUPS[powerUp].sprite}
                  alt={POWERUPS[powerUp].name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-lg opacity-40" aria-hidden="true">
                  ·
                </span>
              )}
            </div>
            <div className="hidden pr-1 sm:block">
              <p className="text-xs font-bold uppercase tracking-[0.08em]">
                {powerUp ? POWERUPS[powerUp].name : "Power-up"}
              </p>
              <p className="mt-0.5 max-w-[10rem] text-[11px] leading-tight text-[#f5f1e8]/70">
                {powerUp ? POWERUPS[powerUp].hint : "Cross a colored pad"}
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={!powerUp}
          aria-label={powerUp ? `Use ${POWERUPS[powerUp].name}` : "Power-up slot empty"}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => {
            window.dispatchEvent(new CustomEvent("btr-use-powerup"));
          }}
          className={`pointer-events-auto flex h-16 w-16 flex-col items-center justify-center rounded-full border-4 shadow-[0_10px_28px_rgba(0,0,0,0.55)] transition-transform enabled:active:scale-95 sm:h-24 sm:w-24 ${
            powerUp ? "bg-[#f5a623]" : "bg-[#12100c]/80 disabled:opacity-60"
          }`}
          style={{
            borderColor: accent ?? "rgba(245,166,35,0.35)",
            boxShadow: powerUp ? `0 0 28px ${accent}55, 0 10px 28px rgba(0,0,0,0.55)` : undefined,
            marginBottom: "calc(5rem + var(--safe-bottom))",
          }}
          data-testid="hud-use-powerup"
        >
          {powerUp ? (
            <>
              <img
                src={POWERUPS[powerUp].sprite}
                alt=""
                className="h-9 w-9 rounded-full border-2 border-[#12100c] object-cover sm:h-12 sm:w-12"
              />
              <span className="mt-0.5 text-[10px] font-black tracking-[0.12em] text-[#12100c]">
                USE
              </span>
            </>
          ) : (
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#f5f1e8]/50">
              Empty
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
