"use client";

import { useEffect, useState } from "react";

import { pb, recordEventSchema, roomSchema, type Room } from "../lib/pb";
import { useAuthStore } from "../stores/use-auth-store";

/**
 * Realtime demo panel: creates a demo room (auth required) and shows the
 * live list of rooms, subscribed to the `rooms` collection. Payloads are
 * zod-validated before they reach the UI.
 *
 * @example
 * <RealtimeDemo />
 */
export function RealtimeDemo() {
  const user = useAuthStore((s) => s.user);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [status, setStatus] = useState<"idle" | "connecting" | "live" | "error">("idle");

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    let unsubscribe: (() => void) | null = null;

    const start = async () => {
      setStatus("connecting");
      try {
        const unsub = await pb.collection("rooms").subscribe("*", (e) => {
          const event = recordEventSchema.safeParse(e);
          if (!event.success) return;
          if (event.data.action === "delete") {
            setRooms((prev) => prev.filter((r) => r.id !== event.data.record.id));
            return;
          }
          const room = roomSchema.safeParse(event.data.record);
          if (!room.success) return;
          setRooms((prev) => {
            const next = prev.filter((r) => r.id !== room.data.id);
            return [...next, room.data];
          });
        });
        if (cancelled) {
          await unsub();
          return;
        }
        unsubscribe = unsub;

        const list = await pb.collection("rooms").getList<Room>(1, 20, { sort: "-created" });
        if (!cancelled) {
          setRooms(list.items.filter((r) => roomSchema.safeParse(r).success));
          setStatus("live");
        }
      } catch {
        if (!cancelled) setStatus("error");
      }
    };

    void start();

    return () => {
      cancelled = true;
      void unsubscribe?.();
    };
  }, [user]);

  const createDemoRoom = async () => {
    if (!user) return;
    await pb.collection("rooms").create({
      owner: user.id,
      name: `Demo room by ${user.name}`,
      status: "open",
      maxPlayers: 8,
      botsFill: true,
    });
  };

  if (!user) {
    return (
      <p className="text-sm text-[var(--brewpub-chalk-dim)]">
        <a href="/login" className="underline">
          Sign in
        </a>{" "}
        to try the realtime demo.
      </p>
    );
  }

  return (
    <section className="flex w-full max-w-[800px] flex-col gap-2 rounded-2xl border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-raise)] p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-[var(--brewpub-steel)]">
          Rooms (realtime)
        </h2>
        <span
          data-testid="realtime-status"
          className="text-[10px] uppercase tracking-[0.08em] text-[var(--brewpub-steel)]"
        >
          {status}
        </span>
      </div>
      <ul className="flex flex-col gap-1 text-sm">
        {rooms.map((room) => (
          <li key={room.id} data-testid="room-item">
            {room.name} · {room.status}
          </li>
        ))}
        {rooms.length === 0 && <li className="opacity-60">No rooms yet.</li>}
      </ul>
      <button
        type="button"
        onClick={createDemoRoom}
        className="self-start rounded-lg bg-[var(--brewpub-amber)] px-3 py-1.5 text-sm font-bold uppercase text-[var(--brewpub-ground)]"
      >
        Create demo room
      </button>
    </section>
  );
}
