"use client";

import { useEffect, useRef, useState } from "react";

import { pb, raceStateSchema, recordEventSchema, type RaceState } from "../lib/pb";
import { serverNow } from "../lib/server-clock";
import { finishGate } from "../game/lap-tracker";
import { rankRacers, type RankEntry } from "../game/race-ranking";
import { getTrack, TRACK_NAMES, type Vec2 } from "../game/track";

interface StandingRow {
  id: string;
  name: string;
  position: number;
  finished: boolean;
  totalTimeMs: number;
  lap: number;
}

/**
 * Late-join spectator screen: when the race page loads after the shared start
 * instant, the race has already begun, so the player watches live standings
 * from race_states instead of entering the grid mid-race.
 *
 * @example
 * <RaceSpectator raceId="abc" trackId="grand-circuit" startAt={1790000000000} />
 */
export function RaceSpectator({
  raceId,
  trackId,
  startAt,
}: {
  raceId: string;
  trackId?: string;
  startAt?: number;
}) {
  const track = getTrack(trackId);
  const statesRef = useRef(new Map<string, RaceState>());
  const namesRef = useRef(new Map<string, string>());
  const [rows, setRows] = useState<StandingRow[]>([]);
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let unsub: (() => void) | null = null;

    const loadName = async (userId: string): Promise<void> => {
      if (namesRef.current.has(userId)) return;
      namesRef.current.set(userId, userId);
      try {
        const row = await pb.collection("player_names").getOne(userId);
        if (row.name) namesRef.current.set(userId, String(row.name));
      } catch {
        // Keep the raw id.
      }
    };

    const upsert = (raw: Record<string, unknown>): void => {
      const parsed = raceStateSchema.safeParse(raw);
      if (!parsed.success) return;
      if (parsed.data.race !== raceId) return;
      statesRef.current.set(parsed.data.user, parsed.data);
      void loadName(parsed.data.user);
    };

    const load = async (): Promise<void> => {
      try {
        const list = await pb.collection("race_states").getList(1, 50, {
          filter: `race = '${raceId}'`,
        });
        if (cancelled) return;
        for (const raw of list.items) upsert(raw as Record<string, unknown>);
      } catch {
        // best effort; subscription events still populate standings
      }
    };
    void load();

    void (async () => {
      try {
        const un = await pb.collection("race_states").subscribe("*", (e) => {
          const event = recordEventSchema.safeParse(e);
          if (!event.success) return;
          if (event.data.action === "delete") return;
          upsert(event.data.record);
        });
        if (cancelled) {
          void un();
        } else {
          unsub = un;
        }
      } catch {
        // best effort
      }
    })();

    const gate = finishGate(track);
    const gatePoint: Vec2 = { x: gate.x, z: track.spawn.z };
    const nextCp = (idx: number): Vec2 | null =>
      track.checkpoints[idx] ??
      (idx >= track.checkpoints.length ? gatePoint : (track.checkpoints[0] ?? null));

    const timer = window.setInterval(() => {
      if (cancelled) return;
      const elapsed = startAt ? Math.max(0, serverNow() - startAt) : 0;
      const entries: RankEntry[] = [];
      for (const [userId, state] of statesRef.current) {
        entries.push({
          id: userId,
          name: namesRef.current.get(userId) ?? userId,
          finished: state.finished,
          lap: state.lap,
          checkpointIndex: state.checkpointIndex,
          point: { x: state.x, z: state.z },
          nextCheckpoint: state.finished ? null : nextCp(state.checkpointIndex),
          totalTimeMs: state.finished && state.finishTimeMs ? state.finishTimeMs : elapsed,
          bestLapMs: null,
        });
      }
      const ranked = rankRacers(entries);
      setRows(
        ranked.map((entry, index) => ({
          id: entry.id,
          name: entry.name,
          position: index + 1,
          finished: entry.finished,
          totalTimeMs: entry.totalTimeMs,
          lap: entry.lap,
        })),
      );
      setElapsedMs(elapsed);
    }, 250);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      if (unsub) void unsub();
    };
  }, [raceId, track, startAt]);

  const minutes = Math.floor(elapsedMs / 60000);
  const seconds = Math.floor((elapsedMs % 60000) / 1000);
  const clock = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  return (
    <main className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#12100c] p-4">
      <section
        className="my-auto w-full max-w-md rounded-3xl border border-[#f5a623]/35 bg-[#1a1612] p-6 text-[#f5f1e8] shadow-[0_24px_64px_rgba(0,0,0,0.75)] sm:p-8"
        data-testid="race-spectator"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#f5a623]">
          {TRACK_NAMES[track.id]} · {clock}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-[#f5f1e8]">Race in progress</h1>
        <p className="mt-2 text-sm leading-snug text-[#f5f1e8]/70">
          You joined after the start, so you are watching live. Join the next race from the lobby.
        </p>

        {rows.length > 0 ? (
          <ol className="mt-5 flex flex-col gap-1.5" data-testid="spectator-standings">
            {rows.map((row) => (
              <li
                key={row.id}
                className="flex items-center gap-3 rounded-xl border border-white/5 bg-[#12100c]/80 px-3 py-2.5 text-sm"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#241e17] text-xs font-black text-[#a9b8cb]">
                  {row.position}
                </span>
                <span className="min-w-0 flex-1 truncate text-[#f5f1e8]">{row.name}</span>
                <span className="chalk min-w-[4.5rem] text-right text-sm not-italic">
                  {row.finished ? `${(row.totalTimeMs / 1000).toFixed(2)}s` : `Lap ${row.lap}/3`}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-5 text-sm text-[#f5f1e8]/60">Waiting for racers…</p>
        )}

        <a
          href="/lobby"
          className="mt-6 flex h-12 items-center justify-center rounded-xl bg-[#f5a623] text-sm font-bold text-[#12100c] no-underline shadow-[0_6px_20px_rgba(245,166,35,0.25)] transition-colors hover:bg-[#ffbe4d]"
          data-testid="spectator-back"
        >
          Back to lobby
        </a>
      </section>
    </main>
  );
}
