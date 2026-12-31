"use client";

import { useEffect, useState } from "react";

import { pb, recordEventSchema, roomPlayerSchema, roomSchema, type Room } from "../lib/pb";
import { useAuthStore } from "../stores/use-auth-store";
import { useLobbyStore } from "../stores/use-lobby-store";

interface SeatView {
  id: string;
  userId: string;
  name: string;
  ready: boolean;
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
  const refreshAuth = useAuthStore((s) => s.refresh);
  const joinRoom = useLobbyStore((s) => s.joinRoom);
  const leaveRoom = useLobbyStore((s) => s.leaveRoom);

  const [room, setRoom] = useState<Room | null>(null);
  const [seats, setSeats] = useState<SeatView[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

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
            // The room just started: navigate to its race page.
            if (r.data.status === "started") {
              void pb
                .collection("races")
                .getList(1, 1, { filter: `room = '${roomId}'`, sort: "-created" })
                .then((list) => {
                  const raceId = list.items[0]?.id;
                  if (raceId) window.location.assign(`/race/${raceId}`);
                })
                .catch(() => {
                  // Stay in the room; the player can navigate manually.
                });
            }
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

  const onStartRace = async () => {
    if (!isHost || !room) return;
    const humanSeats = seats.length;
    if (humanSeats < 2) return;
    // Fill the grid with bots if enabled: maxPlayers minus humans.
    const botCount = room.botsFill ? Math.max(room.maxPlayers - humanSeats, 0) : 0;
    const botSeed = Math.floor(Math.random() * 1_000_000);
    await pb.collection("rooms").update(roomId, { status: "started" });
    await pb.collection("races").create({
      room: roomId,
      trackId: "brewery-yard",
      status: "pending",
      botSeed,
      botCount,
    });
    setError("Race created!");
  };

  const onCloseRoom = async () => {
    if (!isHost) return;
    await pb.collection("rooms").update(roomId, { status: "closed" });
    window.location.assign("/lobby");
  };

  if (status === "loading") {
    return <main className="opacity-70">Loading roomâ€¦</main>;
  }
  if (status === "missing" || !room) {
    return (
      <main className="flex flex-col items-center gap-3">
        <p>Room not found or closed.</p>
        <a href="/lobby" className="underline">
          Back to lobby
        </a>
      </main>
    );
  }

  return (
    <main className="flex w-full flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold uppercase tracking-[0.08em] text-[var(--brewpub-chalk)]">
            {room.name}
          </h1>
          <p className="text-sm opacity-70">
            {seats.length}/{room.maxPlayers} players Â· code{" "}
            <span className="chalk chalk-write text-2xl tracking-wide" data-testid="room-code">
              {room.code ?? "â€”"}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onLeave()}
          className="text-sm text-[var(--brewpub-steel)] underline underline-offset-4 hover:text-[var(--brewpub-chalk)]"
        >
          {isHost ? "Close & leave" : "Leave"}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-amber-300" data-testid="room-note">
          {error}
        </p>
      )}

      <section className="flex flex-col gap-2 rounded-2xl border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-raise)] p-5">
        <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-[var(--brewpub-steel)]">
          Players
        </h2>
        <ul className="flex flex-col gap-1 text-sm" data-testid="seat-list">
          {seats.map((seat) => (
            <li
              key={seat.id}
              className="flex items-center justify-between border-b border-[var(--brewpub-steel-dim)] py-1.5"
              data-testid="seat-row"
            >
              <span>
                {seat.name}
                {seat.userId === room.owner && <span className="opacity-60"> (host)</span>}
              </span>
              <span
                data-testid="seat-ready"
                className={`chalk text-xl ${seat.ready ? "text-[var(--brewpub-win)]" : "opacity-40"}`}
              >
                {seat.ready ? "ready" : "not ready"}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {myUserId && seats.some((s) => s.userId === myUserId) && (
        <button
          type="button"
          onClick={() => void toggleReady()}
          className="self-start rounded-lg bg-[var(--brewpub-amber)] px-5 py-2.5 font-bold uppercase tracking-wide text-[var(--brewpub-ground)] transition-transform hover:-translate-y-0.5"
          data-testid="ready-toggle"
        >
          {seats.find((s) => s.userId === myUserId)?.ready ? "Set not ready" : "Set ready"}
        </button>
      )}

      {isHost && (
        <section className="flex gap-3">
          <button
            type="button"
            onClick={() => void onStartRace()}
            disabled={seats.length < 2}
            className="rounded-lg bg-[var(--brewpub-win)] px-5 py-2.5 font-bold uppercase tracking-wide text-[var(--brewpub-ground)] transition-transform hover:-translate-y-0.5 disabled:opacity-40 disabled:hover:translate-y-0"
            data-testid="start-race"
          >
            Start race
          </button>
          <button
            type="button"
            onClick={() => void onCloseRoom()}
            className="rounded-lg bg-[var(--brewpub-danger)] px-5 py-2.5 font-bold uppercase tracking-wide text-[var(--brewpub-ground)]"
          >
            Close room
          </button>
        </section>
      )}

      {room.status !== "open" && (
        <p className="text-sm opacity-70" data-testid="room-status">
          Room status: {room.status}
        </p>
      )}
    </main>
  );
}
