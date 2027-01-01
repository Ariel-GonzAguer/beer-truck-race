"use client";

import { useEffect, useState } from "react";

import { DEFAULT_TRACK, SELECTABLE_TRACK_IDS, TRACK_NAMES, type TrackId } from "../game/track";
import { pb, recordEventSchema, roomSchema, type Room } from "../lib/pb";
import { generateRoomCode, normalizeRoomCode } from "../lib/room-code";
import { useAuthStore } from "../stores/use-auth-store";
import { useLobbyStore } from "../stores/use-lobby-store";
import { IconAlert, IconArrow, IconGarage, IconTicket, IconTruck } from "./icons";

/**
 * Navigates to a room page. Uses a full navigation instead of the typed
 * client router to keep dynamic segments simple in Waku rc.8.
 *
 * @example
 * goToRoom("abc123");
 */
function goToRoom(roomId: string): void {
  window.location.assign(`/lobby/room/${roomId}`);
}

/**
 * Lobby page: lists open rooms live, creates rooms with invite codes, and
 * joins by code. Requires a signed-in session.
 *
 * @example
 * <LobbyPage />
 */
export default function LobbyPage() {
  const user = pb.authStore.record;
  const rooms = useLobbyStore((s) => s.rooms);
  const error = useLobbyStore((s) => s.error);
  const loadRooms = useLobbyStore((s) => s.loadRooms);
  const upsertLocal = useLobbyStore((s) => s.upsertLocal);
  const createRoom = useLobbyStore((s) => s.createRoom);
  const joinByCode = useLobbyStore((s) => s.joinByCode);
  const joinRoom = useLobbyStore((s) => s.joinRoom);

  const [name, setName] = useState("");
  const [maxPlayers, setMaxPlayers] = useState(8);
  const [botsFill, setBotsFill] = useState(true);
  const [trackId, setTrackId] = useState<TrackId>(DEFAULT_TRACK);
  const [codeInput, setCodeInput] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void loadRooms();
    let cancelled = false;
    let unsubscribe: (() => void) | null = null;

    const start = async () => {
      const unsub = await pb.collection("rooms").subscribe("*", (e) => {
        const event = recordEventSchema.safeParse(e);
        if (!event.success) return;
        if (event.data.action === "delete") {
          useLobbyStore.setState((s) => ({
            rooms: s.rooms.filter((r) => r.id !== event.data.record.id),
          }));
          return;
        }
        const room = roomSchema.safeParse(event.data.record);
        if (room.success) upsertLocal(room.data);
      });
      if (cancelled) {
        await unsub();
        return;
      }
      unsubscribe = unsub;
    };
    void start();

    return () => {
      cancelled = true;
      void unsubscribe?.();
    };
  }, [loadRooms, upsertLocal]);

  const onCreate = async () => {
    setBusy(true);
    setActionError(null);
    const attempt = async () => {
      const room = await createRoom(name.trim(), maxPlayers, botsFill, generateRoomCode(), trackId);
      goToRoom(room.id);
    };
    try {
      await attempt();
    } catch {
      // Unique code collision (or transient failure): one retry with a fresh code.
      try {
        await attempt();
      } catch (err) {
        setActionError(err instanceof Error ? err.message : "Could not create the room");
      }
    } finally {
      setBusy(false);
    }
  };

  const onJoinByCode = async () => {
    setBusy(true);
    setActionError(null);
    const code = normalizeRoomCode(codeInput);
    if (code.length !== 6) {
      setActionError("Code must be 6 characters");
      setBusy(false);
      return;
    }
    const result = await joinByCode(code);
    setBusy(false);
    if ("error" in result) {
      setActionError(result.error);
      return;
    }
    goToRoom(result.room.id);
  };

  const onJoin = async (room: Room) => {
    setBusy(true);
    setActionError(null);
    const result = await joinRoom(room.id);
    setBusy(false);
    if (!result.ok) {
      setActionError(result.error ?? "Could not join");
      return;
    }
    goToRoom(room.id);
  };

  // The auth store rehydrates on mount; render a stable loader until the
  // session is resolved (authReady) to avoid an SSR/client hydration mismatch
  // and the logged-out flash.
  const [mounted, setMounted] = useState(false);
  const authReady = useAuthStore((s) => s.authReady);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !authReady) {
    return <main className="opacity-70">Loading lobby…</main>;
  }

  if (!user) {
    return (
      <main className="card mx-auto flex w-full max-w-sm flex-col items-center gap-4 p-8 text-center">
        <p className="chalk text-2xl">The taproom opens for drivers only</p>
        <p className="text-sm text-[var(--brewpub-chalk-dim)]">
          Sign in to see open rooms and host your own.
        </p>
        <a href="/login" className="btn-primary w-full py-3">
          Log in
        </a>
      </main>
    );
  }

  return (
    <main className="flex w-full flex-col gap-8">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-3xl tracking-[0.04em] text-[var(--brewpub-chalk)]">Taproom lobby</h1>
        <p className="max-w-[60ch] text-sm leading-relaxed text-[var(--brewpub-chalk-dim)]">
          Host a table or join one with a code. Rooms fill with bots until the grid is full.
        </p>
      </header>

      {(actionError || error) && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[rgba(238,138,138,0.4)] bg-[rgba(238,138,108,0.08)] px-3.5 py-2.5 text-sm leading-snug text-[var(--brewpub-danger)]"
          data-testid="lobby-error"
        >
          <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {actionError ?? error}
        </p>
      )}

      <div className="grid w-full gap-4 lg:grid-cols-2">
        <section className="card flex flex-col gap-4 p-5">
          <header className="flex items-center gap-2.5">
            <IconGarage className="h-5 w-5 text-[var(--brewpub-amber)]" />
            <h2 className="text-base tracking-[0.04em] text-[var(--brewpub-chalk)]">Host a race</h2>
          </header>
          <label className="field-label">
            Name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={2}
              maxLength={60}
              required
              className="field"
              placeholder="Friday night delivery"
            />
          </label>
          <label className="field-label">
            Track
            <select
              value={trackId}
              onChange={(e) => setTrackId(e.target.value as TrackId)}
              className="field"
              data-testid="track-select"
            >
              {SELECTABLE_TRACK_IDS.map((id) => (
                <option key={id} value={id}>
                  {TRACK_NAMES[id]}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end gap-4">
            <label className="field-label w-24">
              Max players
              <select
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(Number(e.target.value))}
                className="field"
              >
                {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 pb-2.5 text-sm text-[var(--brewpub-chalk-dim)]">
              <input
                type="checkbox"
                checked={botsFill}
                onChange={(e) => setBotsFill(e.target.checked)}
              />
              Fill with bots
            </label>
          </div>
          <button
            type="button"
            onClick={() => void onCreate()}
            disabled={busy || name.trim().length < 2}
            className="btn-primary mt-auto w-full py-2.5"
          >
            Create room
          </button>
        </section>

        <section className="card flex flex-col gap-4 p-5">
          <header className="flex items-center gap-2.5">
            <IconTicket className="h-5 w-5 text-[var(--brewpub-amber)]" />
            <h2 className="text-base tracking-[0.04em] text-[var(--brewpub-chalk)]">
              Join by code
            </h2>
          </header>
          <label className="field-label">
            Room code
            <input
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              maxLength={6}
              placeholder="K7T2XW"
              className="field w-44 text-lg tracking-[0.3em]"
            />
          </label>
          <button
            type="button"
            onClick={() => void onJoinByCode()}
            disabled={busy}
            className="btn-primary mt-auto w-full py-2.5"
          >
            Join room
          </button>
        </section>
      </div>

      <section className="flex flex-col gap-3">
        <header className="flex items-center gap-2.5">
          <IconTruck className="h-5 w-5 text-[var(--brewpub-amber)]" />
          <h2 className="text-base tracking-[0.04em] text-[var(--brewpub-chalk)]">Open rooms</h2>
        </header>
        <ul className="flex flex-col gap-2 text-sm" data-testid="room-list">
          {rooms.map((room) => (
            <li
              key={room.id}
              className="card flex items-center justify-between gap-3 px-4 py-3"
              data-testid="room-row"
            >
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-semibold text-[var(--brewpub-chalk)]">
                  {room.name}
                </span>
                <span className="text-xs text-[var(--brewpub-steel)]">
                  Up to {room.maxPlayers} drivers · {TRACK_NAMES[room.trackId]} · Code{" "}
                  {room.code ?? "······"}
                </span>
              </span>
              <button
                type="button"
                onClick={() => void onJoin(room)}
                disabled={busy}
                className="btn-ghost shrink-0 px-3.5 py-1.5 text-xs"
              >
                Join
                <IconArrow className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
          {rooms.length === 0 && (
            <li className="card-sunken px-4 py-6 text-center text-[var(--brewpub-chalk-dim)]">
              No open rooms right now. Host the first one!
            </li>
          )}
        </ul>
      </section>
    </main>
  );
}
