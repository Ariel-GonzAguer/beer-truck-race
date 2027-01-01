import { create } from "zustand";

import { pb, userSchema, type GameUser } from "../lib/pb";

interface AuthState {
  user: GameUser | null;
  loading: boolean;
  error: string | null;
  /** True when the last login failed because the email is not verified. */
  unverified: boolean;
  /** True after a successful account creation waiting for email verification. */
  verificationSent: boolean;
  /** True once the initial session resolution finished: protected pages show
   * a loader until then instead of flashing the logged-out UI. */
  authReady: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  /** Asks PocketBase to send a fresh verification email. PB answers 204 without revealing whether the email exists. */
  resendVerification: (email: string) => Promise<void>;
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
  unverified: false,
  verificationSent: false,
  authReady: false,

  login: async (email, password) => {
    set({ loading: true, error: null, unverified: false });
    try {
      await pb.collection("users").authWithPassword(email, password);
      const me = currentUser();
      if (me) void syncPlayerName(me.id, me.name);
      set({ user: me, loading: false, authReady: true });
    } catch (err) {
      const status = (err as { status?: number }).status;
      if (status === 403) {
        set({
          error: "Your email isn't verified yet. Check your inbox for the verification link.",
          unverified: true,
          loading: false,
          authReady: true,
        });
      } else {
        set({
          error: "Invalid email or password",
          unverified: false,
          loading: false,
          authReady: true,
        });
      }
    }
  },

  register: async (email, password, name) => {
    set({ loading: true, error: null, unverified: false, verificationSent: false });
    try {
      await pb.collection("users").create({ email, password, passwordConfirm: password, name });
      // Verification is required (authRule), so no auto-login: the user must confirm the email first.
      set({ verificationSent: true, loading: false });
    } catch {
      set({ error: "Could not create the account (email taken or weak password)", loading: false });
    }
  },

  resendVerification: async (email) => {
    try {
      await pb.collection("users").requestVerification(email);
    } catch {
      // Best effort: PB answers 204 without revealing whether the address exists.
    }
  },

  logout: () => {
    pb.authStore.clear();
    set({ user: null, error: null, unverified: false, verificationSent: false, authReady: true });
  },

  refresh: async () => {
    if (!pb.authStore.isValid) {
      set({ user: null, authReady: true });
      return;
    }
    try {
      const record = await pb.collection("users").authRefresh();
      const parsed = userSchema.safeParse(record.record);
      const me = parsed.success ? parsed.data : null;
      if (me) void syncPlayerName(me.id, me.name);
      set({ user: me, authReady: true });
    } catch {
      pb.authStore.clear();
      set({ user: null, authReady: true });
    }
  },
}));
