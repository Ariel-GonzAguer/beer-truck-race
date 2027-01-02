"use client";

import { useEffect, useState } from "react";

import { TRACK_NAMES, getTrack } from "../game/track";
import { RACE_START_DELAY_MS } from "../game/race-session";
import { pb, recordEventSchema, roomPlayerSchema, roomSchema, type Room } from "../lib/pb";
import { useAuthStore } from "../stores/use-auth-store";
import { useLobbyStore } from "../stores/use-lobby-store";
import { IconAlert, IconCopy, IconDoor, IconDrivers, IconFinish } from "./icons";

interface SeatView {
  id: string;
  userId: string;
  name: string;
  ready: boolean;
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

/**
 * Polls for the room's latest race record and navigates to it once created
 * (the host creates it right after flipping the room to "started").
 *
 * @example
 * gotoRace("abc123"); // navigates to /race/<raceId> when the race exists
 */
async function gotoRace(roomId: string): Promise<void> {
  for (let attempt = 0; attempt < 12; attempt++) {
    try {
      const list = await pb
        .collection("races")
        .getList(1, 1, { filter: `room = '${roomId}'`, sort: "-created" });
      const raceId = list.items[0]?.id;
      if (raceId) {
        window.location.assign(`/race/${raceId}`);
        return;
      }
    } catch {
      // Keep polling; transient network or rule hiccups are expected.
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  // Stay in the room; the player can navigate manually.
}

/**
 * Room waiting page: live seats with ready toggles, host controls
 * (Start race / Close room) and leave. Route: /lobby/room/[id].
 *
 * @example
 * <RoomPage roomId="abc123" />
 */
export default function RoomPage({ roomId }: { roomId: string }) {
  const authUser = useAuthStore((s) => s.user);
  const authReady = useAuthStore((s) => s.authReady);
  const refreshAuth = useAuthStore((s) => s.refresh);
  const joinRoom = useLobbyStore((s) => s.joinRoom);
  const leaveRoom = useLobbyStore((s) => s.leaveRoom);

  const [room, setRoom] = useState<Room | null>(null);
  const [seats, setSeats] = useState<SeatView[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const myUserId = authUser?.id ?? pb.authStore.record?.id ?? null;
  const isHost = room !== null && myUserId !== null && room.owner === myUserId;

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  // Load the room, join if needed, and subscribe to seats + room updates.
  useEffect(() => {
    let cancelled = false;
    const unsubs: Array<() => void> = [];

    /** userId -> display name cache, shared by list and realtime paths. */
    const names = new Map<string, string>();

    const resolveName = async (userId: string): Promise<string> => {
      const hit = names.get(userId);
      if (hit) return hit;
      try {
        // player_names is publicly readable (id = user id, name field).
        const row = await pb.collection("player_names").getOne(userId);
        const name = String(row.name ?? userId);
        names.set(userId, name);
        return name;
      } catch {
        return userId;
      }
    };

    const applySeats = (rows: unknown[]) => {
      const parsed = rows
        .map((r) => roomPlayerSchema.safeParse(r))
        .filter((r) => r.success)
        .map((r) => r.data);
      void Promise.all(
        parsed.map(async (seat) => ({
          id: seat.id,
          userId: seat.user,
          name: await resolveName(seat.user),
          ready: seat.ready,
        })),
      ).then((views) => {
        if (!cancelled) setSeats(views);
      });
    };

    const start = async () => {
      setStatus("loading");
      try {
        const raw = await pb.collection("rooms").getOne(roomId);
        const parsed = roomSchema.safeParse(raw);
        if (!parsed.success) {
          setStatus("missing");
          return;
        }
        if (cancelled) return;
        setRoom(parsed.data);

        const joinResult = await joinRoom(roomId);
        if (!joinResult.ok) {
          setError(joinResult.error ?? "Could not join");
        }

        const seatsList = await pb.collection("room_players").getList(1, 50, {
          filter: `room = '${roomId}'`,
        });
        if (cancelled) return;
        applySeats(seatsList.items);

        const un1 = await pb.collection("room_players").subscribe("*", (e) => {
          const event = recordEventSchema.safeParse(e);
          if (!event.success) return;
          const record = event.data.record as Record<string, unknown>;
          if (record.room !== roomId) return;
          if (event.data.action === "delete") {
            setSeats((prev) => prev.filter((s) => s.id !== event.data.record.id));
            return;
          }
          const seat = roomPlayerSchema.safeParse(event.data.record);
          if (!seat.success) return;
          const seatId = seat.data.id;
          const seatUser = seat.data.user;
          const seatReady = seat.data.ready;
          void resolveName(seatUser).then((name) => {
            setSeats((prev) => {
              const rest = prev.filter((s) => s.id !== seatId);
              return [...rest, { id: seatId, userId: seatUser, name, ready: seatReady }];
            });
          });
        });
        unsubs.push(un1);

        const un2 = await pb.collection("rooms").subscribe(roomId, (e) => {
          const event = recordEventSchema.safeParse(e);
          if (!event.success) return;
          if (event.data.action === "delete") {
            window.location.assign("/lobby");
            return;
          }
          const r = roomSchema.safeParse(event.data.record);
          if (r.success) {
            setRoom(r.data);
            // The room just started: navigate to its race page. The host
            // creates the race right after flipping the status, so poll
            // briefly until the record shows up (joiners by code hit this
            // race window: a single-shot fetch left them stuck in the room).
            if (r.data.status === "started") void gotoRace(roomId);
          }
        });
        unsubs.push(un2);

        if (!cancelled) setStatus("ready");
      } catch {
        if (!cancelled) setStatus("missing");
      }
    };
    void start();

    return () => {
      cancelled = true;
      for (const un of unsubs) void un();
    };
  }, [roomId, joinRoom]);

  const toggleReady = async () => {
    if (!myUserId) return;
    const mine = seats.find((s) => s.userId === myUserId);
    if (!mine) return;
    await pb.collection("room_players").update(mine.id, { ready: !mine.ready });
  };

  const onLeave = async () => {
    if (!myUserId) return;
    if (isHost) {
      // Host leaving closes the room (drop-in of the update rule allows owner).
      await pb.collection("rooms").update(roomId, { status: "closed" });
      window.location.assign("/lobby");
      return;
    }
    await leaveRoom(roomId, myUserId);
    window.location.assign("/lobby");
  };

  // Bots fill the rest of the grid when enabled: maxPlayers minus humans.
  const botCount = room?.botsFill ? Math.max(room.maxPlayers - seats.length, 0) : 0;
  const gridTotal = seats.length + botCount;

  const onStartRace = async () => {
    if (!isHost || !room) return;
    if (gridTotal < 2) return;
    const botSeed = Math.floor(Math.random() * 1_000_000);
    // Only transition open -> started: the rooms update rule rejects a
    // started -> started rewrite (and the realtime event already fired).
    if (room.status === "open") {
      await pb.collection("rooms").update(roomId, { status: "started" });
    }
    const race = await pb.collection("races").create({
      room: roomId,
      trackId: getTrack(room.trackId).id,
      status: "pending",
      botSeed,
      botCount,
      // Shared start instant: every client counts down to the same moment,
      // so race clocks and finish times are comparable across clients.
      startAt: Date.now() + RACE_START_DELAY_MS,
    });
    window.location.assign(`/race/${race.id}`);
  };

  const onCloseRoom = async () => {
    if (!isHost || !room) return;
    // Host closing the room kicks everyone back to the lobby via realtime.
    await pb.collection("rooms").update(roomId, { status: "closed" });
    window.location.assign("/lobby");
  };

  const onCopyCode = async () => {
    if (!room?.code) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable (permissions/insecure context): ignore.
    }
  };

  // Session resolution (SSR render + hydration included) shows a loader.
  if (!authReady) {
    return <main className="opacity-70">Loading room…</main>;
  }

  if (status === "loading") {
    return <main className="opacity-70">Loading room…</main>;
  }
  if (status === "missing" || !room) {
    return (
      <main className="card mx-auto flex w-full max-w-sm flex-col items-center gap-4 p-8 text-center">
        <p className="chalk text-2xl">This room closed or never existed</p>
        <a href="/lobby" className="btn-primary w-full py-3">
          Back to lobby
        </a>
      </main>
    );
  }

  return (
    <main className="flex w-full flex-col gap-6">
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl tracking-[0.04em] text-[var(--brewpub-chalk)]">{room.name}</h1>
          <div className="flex items-center gap-3">
            <span className="text-sm text-[var(--brewpub-chalk-dim)]">
              {seats.length}/{room.maxPlayers} players
            </span>
            <span
              className="rounded-md border border-[rgba(245,166,35,0.35)] px-2 py-0.5 text-xs uppercase tracking-[0.08em] text-[var(--brewpub-amber)]"
              data-testid="room-track"
            >
              {TRACK_NAMES[getTrack(room.trackId).id]}
            </span>
            <span className="chalk-tag">
              <span className="text-[10px] uppercase tracking-[0.08em] text-[var(--brewpub-steel)]">
                Code
              </span>
              <button
                type="button"
                onClick={() => void onCopyCode()}
                className="chalk text-2xl tracking-[0.15em] text-[var(--brewpub-amber)]"
                title={copied ? "Copied!" : "Copy code"}
                data-testid="room-code"
              >
                {room.code ?? "······"}
              </button>
              <IconCopy className="h-3.5 w-3.5 text-[var(--brewpub-steel)]" />
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void onLeave()}
          className="flex items-center gap-1.5 text-sm text-[var(--brewpub-steel)] underline underline-offset-4 hover:text-[var(--brewpub-chalk)]"
        >
          <IconDoor className="h-4 w-4" />
          {isHost ? "Close & leave" : "Leave"}
        </button>
      </header>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[rgba(238,138,108,0.4)] bg-[rgba(238,138,108,0.08)] px-3.5 py-2.5 text-sm leading-snug text-[var(--brewpub-danger)]"
          data-testid="room-note"
        >
          <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      <section className="card flex flex-col gap-3 p-5">
        <header className="flex items-center gap-2.5">
          <IconDrivers className="h-5 w-5 text-[var(--brewpub-amber)]" />
          <h2 className="text-base tracking-[0.04em] text-[var(--brewpub-chalk)]">
            Drivers on the grid
          </h2>
          {room.botsFill && (
            <span className="ml-auto text-xs text-[var(--brewpub-steel)]">
              Bots fill empty slots
            </span>
          )}
        </header>
        <ul className="flex flex-col" data-testid="seat-list">
          {seats.map((seat) => (
            <li
              key={seat.id}
              className="flex items-center justify-between gap-3 border-b border-[var(--brewpub-steel-dim)] py-2.5 last:border-b-0"
              data-testid="seat-row"
            >
              <span className="flex items-center gap-2.5">
                <span
                  aria-hidden
                  className="chalk flex h-8 w-8 items-center justify-center rounded-full border border-[rgba(245,241,232,0.35)] bg-[var(--brewpub-ground-sink)] text-xs"
                >
                  {initialsOf(seat.name)}
                </span>
                <span className="text-[var(--brewpub-chalk)]">
                  {seat.name}
                  {seat.userId === room.owner && (
                    <span className="ml-1.5 rounded-md bg-[rgba(245,166,35,0.14)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--brewpub-amber)]">
                      Host
                    </span>
                  )}
                </span>
              </span>
              <span
                data-testid="seat-ready"
                className={`chalk text-lg ${
                  seat.ready
                    ? "text-[var(--brewpub-win)]"
                    : "text-[var(--brewpub-chalk-dim)] opacity-60"
                }`}
              >
                {seat.ready ? "ready" : "not ready"}
              </span>
            </li>
          ))}
          {room.botsFill && (
            <li className="flex items-center justify-between px-0.5 py-2.5 text-sm text-[var(--brewpub-steel)]">
              <span>{botCount} bots on the grid</span>
              <span className="chalk text-lg opacity-60">waiting</span>
            </li>
          )}
        </ul>
      </section>

      {myUserId && seats.some((s) => s.userId === myUserId) && (
        <button
          type="button"
          onClick={() => void toggleReady()}
          className="self-start rounded-xl border border-[var(--brewpub-amber)] bg-[rgba(245,166,35,0.08)] px-5 py-2.5 text-sm font-bold uppercase tracking-wide text-[var(--brewpub-amber)] transition-colors hover:bg-[rgba(245,166,35,0.16)]"
          data-testid="ready-toggle"
        >
          {seats.find((s) => s.userId === myUserId)?.ready ? "Set not ready" : "Set ready"}
        </button>
      )}

      {isHost && (
        <section className="card flex flex-col gap-3 p-5">
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void onStartRace()}
              disabled={gridTotal < 2}
              className="btn-primary px-6 py-2.5"
              data-testid="start-race"
            >
              <IconFinish className="h-4 w-4" />
              Start race
            </button>
            <button
              type="button"
              onClick={() => void onCloseRoom()}
              className="btn-danger px-5 py-2.5"
            >
              Close room
            </button>
          </div>
          {gridTotal < 2 && (
            <p
              className="flex items-center gap-2 text-xs text-[var(--brewpub-steel)]"
              data-testid="start-hint"
            >
              <IconAlert className="h-3.5 w-3.5" />
              Need at least 2 racers on the grid (humans or bots).
            </p>
          )}
        </section>
      )}

      {room.status !== "open" && (
        <p className="text-sm text-[var(--brewpub-chalk-dim)]" data-testid="room-status">
          Room status: {room.status}
        </p>
      )}
    </main>
  );
}
