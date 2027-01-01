import { create } from "zustand";

import type { TrackId } from "../game/track";
import { pb, roomPlayerSchema, roomSchema, type Room, type RoomPlayer } from "../lib/pb";

interface LobbyState {
  rooms: Room[];
  /** Occupancy per room id: userIds joined. */
  occupancy: Record<string, number>;
  error: string | null;
  loadRooms: () => Promise<void>;
  createRoom: (
    name: string,
    maxPlayers: number,
    botsFill: boolean,
    code: string,
    trackId: TrackId,
  ) => Promise<Room>;
  joinByCode: (code: string) => Promise<{ room: Room } | { error: string }>;
  joinRoom: (roomId: string) => Promise<{ ok: boolean; error?: string }>;
  leaveRoom: (roomId: string, userId: string) => Promise<void>;
  upsertLocal: (room: Room) => void;
}

/** Creates a room_players seat and returns failure reasons when blocked. */
async function createSeat(roomId: string, userId: string): Promise<void> {
  await pb.collection("room_players").create({ room: roomId, user: userId, ready: false });
}

/**
 * Lobby state: open rooms and live occupancy. Realtime handlers in the
 * lobby page feed `upsertLocal`; PocketBase rules guarantee auth.
 *
 * @example
 * await useLobbyStore.getState().loadRooms();
 * const result = await useLobbyStore.getState().joinByCode("K7T2XW");
 */
export const useLobbyStore = create<LobbyState>((set, get) => ({
  rooms: [],
  occupancy: {},
  error: null,

  loadRooms: async () => {
    try {
      const list = await pb.collection("rooms").getList<Room>(1, 50, {
        filter: "status = 'open'",
        sort: "-created",
      });
      const valid = list.items.filter((r) => roomSchema.safeParse(r).success);
      set({ rooms: valid, error: null });
    } catch {
      set({ error: "Could not load rooms" });
    }
  },

  createRoom: async (name, maxPlayers, botsFill, code, trackId) => {
    const user = pb.authStore.record;
    if (!user) throw new Error("Not signed in");
    const room = await pb.collection("rooms").create({
      owner: user.id,
      name,
      status: "open",
      maxPlayers,
      botsFill,
      code,
      trackId,
    });
    const parsed = roomSchema.safeParse(room);
    if (!parsed.success) throw new Error("Invalid room response");
    await createSeat(parsed.data.id, user.id);
    get().upsertLocal(parsed.data);
    return parsed.data;
  },

  joinByCode: async (rawCode) => {
    const code = rawCode.trim().toUpperCase();
    try {
      const found = await pb.collection("rooms").getList<Room>(1, 1, {
        filter: `code = '${code}' && status = 'open'`,
      });
      const room = found.items[0];
      if (!room) return { error: "Room not found or not open" };
      const result = await get().joinRoom(room.id);
      if (!result.ok) return { error: result.error ?? "Could not join" };
      return { room: roomSchema.parse(room) };
    } catch {
      return { error: "Room not found or not open" };
    }
  },

  joinRoom: async (roomId) => {
    const user = pb.authStore.record;
    if (!user) return { ok: false, error: "Not signed in" };
    try {
      const room = await pb.collection("rooms").getOne<Room>(roomId);
      const players = await pb.collection("room_players").getList<RoomPlayer>(1, 50, {
        filter: `room = '${roomId}'`,
      });
      const alreadyIn = players.items.some((p) => p.user === user.id);
      if (!alreadyIn) {
        if (players.items.length >= room.maxPlayers) {
          return { ok: false, error: "Room is full" };
        }
        if (room.status !== "open") {
          return { ok: false, error: "Room is not open" };
        }
        await createSeat(roomId, user.id);
      }
      set((s) => ({
        occupancy: { ...s.occupancy, [roomId]: players.items.length + (alreadyIn ? 0 : 1) },
      }));
      return { ok: true };
    } catch {
      return { ok: false, error: "Room not found" };
    }
  },

  leaveRoom: async (roomId, userId) => {
    try {
      const players = await pb.collection("room_players").getList<RoomPlayer>(1, 50, {
        filter: `room = '${roomId}' && user = '${userId}'`,
      });
      for (const seat of players.items) {
        const parsed = roomPlayerSchema.safeParse(seat);
        if (parsed.success) {
          await pb.collection("room_players").delete(parsed.data.id);
        }
      }
      set((s) => {
        const occupancy = { ...s.occupancy };
        delete occupancy[roomId];
        return { occupancy };
      });
    } catch {
      // seat may already be gone; nothing to do
    }
  },

  upsertLocal: (room) => {
    set((s) => {
      const rest = s.rooms.filter((r) => r.id !== room.id);
      const rooms = room.status === "open" ? [...rest, room] : rest;
      return { rooms };
    });
  },
}));
