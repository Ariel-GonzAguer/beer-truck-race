import { create } from "zustand";

import { pb, userSchema, type GameUser } from "../lib/pb";

interface AuthState {
  user: GameUser | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  /** Validates the persisted session on app boot; logs out if it expired. */
  refresh: () => Promise<void>;
}

function currentUser(): GameUser | null {
  const model = pb.authStore.record;
  if (!model || !pb.authStore.isValid) return null;
  const parsed = userSchema.safeParse(model);
  return parsed.success ? parsed.data : null;
}

/**
 * Mirrors the signed-in user's display name into the public `player_names`
 * collection (id = user id) so other players can see it. Fails silently:
 * a missing row only degrades to showing the raw id.
 *
 * @example
 * await syncPlayerName("u1", "Herrera");
 */
async function syncPlayerName(userId: string, name: string): Promise<void> {
  if (!name) return;
  try {
    await pb.collection("player_names").create({ id: userId, name });
  } catch {
    try {
      await pb.collection("player_names").update(userId, { name });
    } catch {
      // best effort
    }
  }
}

/**
 * Auth state backed by the PocketBase authStore, with zod-validated user
 * records. Session persists across reloads via the SDK's local storage.
 *
 * @example
 * const user = useAuthStore((s) => s.user);
 * await useAuthStore.getState().login(email, password);
 */
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: false,
  error: null,

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      await pb.collection("users").authWithPassword(email, password);
      const me = currentUser();
      if (me) void syncPlayerName(me.id, me.name);
      set({ user: me, loading: false });
    } catch {
      set({ error: "Invalid email or password", loading: false });
    }
  },

  register: async (email, password, name) => {
    set({ loading: true, error: null });
    try {
      await pb.collection("users").create({ email, password, passwordConfirm: password, name });
      await pb.collection("users").authWithPassword(email, password);
      const me = currentUser();
      if (me) void syncPlayerName(me.id, me.name);
      set({ user: me, loading: false });
    } catch {
      set({ error: "Could not create the account (email taken or weak password)", loading: false });
    }
  },

  logout: () => {
    pb.authStore.clear();
    set({ user: null, error: null });
  },

  refresh: async () => {
    if (!pb.authStore.isValid) {
      set({ user: null });
      return;
    }
    try {
      const record = await pb.collection("users").authRefresh();
      const parsed = userSchema.safeParse(record.record);
      const me = parsed.success ? parsed.data : null;
      if (me) void syncPlayerName(me.id, me.name);
      set({ user: me });
    } catch {
      pb.authStore.clear();
      set({ user: null });
    }
  },
}));
