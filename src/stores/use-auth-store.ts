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
      set({ user: currentUser(), loading: false });
    } catch {
      set({ error: "Invalid email or password", loading: false });
    }
  },

  register: async (email, password, name) => {
    set({ loading: true, error: null });
    try {
      await pb.collection("users").create({ email, password, passwordConfirm: password, name });
      await pb.collection("users").authWithPassword(email, password);
      set({ user: currentUser(), loading: false });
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
      set({ user: parsed.success ? parsed.data : null });
    } catch {
      pb.authStore.clear();
      set({ user: null });
    }
  },
}));
