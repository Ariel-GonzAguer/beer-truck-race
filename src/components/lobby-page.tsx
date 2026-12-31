"use client";

import { useEffect, useState } from "react";

import { pb, recordEventSchema, roomSchema, type Room } from "../lib/pb";
import { generateRoomCode, normalizeRoomCode } from "../lib/room-code";
import { useLobbyStore } from "../stores/use-lobby-store";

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
      const room = await createRoom(name.trim(), maxPlayers, botsFill, generateRoomCode());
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

  // The auth store rehydrates on mount; render a stable shell until then to
  // avoid an SSR/client hydration mismatch.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <main className="opacity-0">Loading lobby…</main>;
  }

  if (!user) {
    return (
      <main className="flex flex-col items-center gap-3">
        <p>Sign in to see the lobby.</p>
        <a
          href="/login"
          className="rounded-lg bg-[var(--brewpub-amber)] px-4 py-2.5 font-bold uppercase tracking-wide text-[var(--brewpub-ground)]"
        >
          Log in
        </a>
      </main>
    );
  }

  return (
    <main className="flex w-full flex-col gap-6">
      <h1 className="text-2xl font-bold uppercase tracking-[0.08em] text-[var(--brewpub-chalk)]">
        Taproom lobby
      </h1>

      <section className="flex flex-col gap-4 rounded-2xl border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-raise)] p-5">
        <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-[var(--brewpub-steel)]">
          Create room
        </h2>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm">
            Name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={2}
              maxLength={60}
              required
              className="rounded-lg border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-sink)] px-3 py-2.5 text-[var(--brewpub-chalk)] placeholder:text-[var(--brewpub-steel-dim)] focus:border-[var(--brewpub-amber)] focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Max players
            <select
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(Number(e.target.value))}
              className="rounded-lg border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-sink)] px-3 py-2.5 text-[var(--brewpub-chalk)] placeholder:text-[var(--brewpub-steel-dim)] focus:border-[var(--brewpub-amber)] focus:outline-none"
            >
              {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={botsFill}
              onChange={(e) => setBotsFill(e.target.checked)}
            />
            Fill with bots
          </label>
          <button
            type="button"
            onClick={() => void onCreate()}
            disabled={busy || name.trim().length < 2}
            className="rounded-lg bg-[var(--brewpub-amber)] px-4 py-2.5 font-bold uppercase tracking-wide text-[var(--brewpub-ground)] transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
          >
            Create
          </button>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-raise)] p-5">
        <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-[var(--brewpub-steel)]">
          Join by code
        </h2>
        <div className="flex items-end gap-3">
          <label className="flex flex-col gap-1 text-sm">
            Room code
            <input
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              maxLength={6}
              placeholder="K7T2XW"
              className="w-40 rounded-lg border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-sink)] px-3 py-2.5 font-mono uppercase tracking-widest text-[var(--brewpub-chalk)] placeholder:text-[var(--brewpub-steel-dim)] focus:border-[var(--brewpub-amber)] focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={() => void onJoinByCode()}
            disabled={busy}
            className="rounded-lg bg-[var(--brewpub-amber)] px-4 py-2.5 font-bold uppercase tracking-wide text-[var(--brewpub-ground)] transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
          >
            Join
          </button>
        </div>
      </section>

      {(actionError || error) && (
        <p role="alert" className="text-sm text-[var(--brewpub-danger)]" data-testid="lobby-error">
          {actionError ?? error}
        </p>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-[var(--brewpub-steel)]">
          Open rooms
        </h2>
        <ul className="flex flex-col gap-2 text-sm" data-testid="room-list">
          {rooms.map((room) => (
            <li
              key={room.id}
              className="flex items-center justify-between rounded-lg border-b border-[var(--brewpub-steel-dim)] bg-transparent px-4 py-3"
              data-testid="room-row"
            >
              <span>
                {room.name}
                <span className="opacity-60">
                  {" "}
                  · {room.maxPlayers} max · code {room.code ?? "—"}
                </span>
              </span>
              <button
                type="button"
                onClick={() => void onJoin(room)}
                disabled={busy}
                className="rounded-lg bg-[var(--brewpub-amber)] px-3 py-1.5 font-bold uppercase text-[var(--brewpub-ground)] transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
              >
                Join
              </button>
            </li>
          ))}
          {rooms.length === 0 && <li className="opacity-60">No open rooms. Create one!</li>}
        </ul>
      </section>
    </main>
  );
}
