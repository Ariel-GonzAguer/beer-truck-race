import { create } from "zustand";

interface VersionState {
  /** Version published in /version.json. Ephemeral: re-read every session. */
  remoteVersion: string | null;
  setRemoteVersion: (version: string | null) => void;
}

/**
 * Ephemeral store of the published version.
 *
 * The local version never lives here nor persists: it always comes from the
 * `version` constant in `src/constants/version.ts`. This is deliberate (same
 * reasoning as pasaporte-birra-web): persisting the local version and
 * advancing it when the user clicks "Update" can desync it from the bundle
 * actually running — if the deploy fails or the CDN still serves the old
 * bundle, the declared version runs ahead of reality, the banner stops
 * appearing and nobody notices. Comparing against the constant self-corrects.
 *
 * @example
 * const remoteVersion = useVersionStore((s) => s.remoteVersion);
 */
export const useVersionStore = create<VersionState>()((set) => ({
  remoteVersion: null,
  setRemoteVersion: (remoteVersion) => set({ remoteVersion }),
}));
