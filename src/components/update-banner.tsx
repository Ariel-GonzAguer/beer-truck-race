"use client";

import { version } from "../constants/version";
import { isNewerVersion } from "../lib/version";
import { useVersionStore } from "../stores/use-version-store";

/**
 * Persistent notice that a newer version has been published.
 *
 * Nothing is written to localStorage when clicking "Update": the local version
 * always comes from the constant, so if the browser still serves the old
 * bundle the banner reappears on the next reload (same reasoning as
 * pasaporte-birra-web; see src/stores/use-version-store.ts).
 *
 * @example
 * <UpdateBanner />
 */
export function UpdateBanner() {
  const remoteVersion = useVersionStore((s) => s.remoteVersion);

  // The store keeps whatever is published unfiltered; here we decide whether
  // that constitutes a pending update.
  if (!remoteVersion || !isNewerVersion(remoteVersion, version)) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-40 max-w-xs rounded-2xl border border-[rgba(245,166,35,0.6)] bg-[rgba(26,22,18,0.92)] p-4 text-sm text-[var(--brewpub-chalk)] shadow-[0_16px_40px_rgba(0,0,0,0.6)] backdrop-blur"
      data-testid="update-banner"
    >
      <p className="font-bold text-[var(--brewpub-amber)]">
        New version available: {remoteVersion}
      </p>
      <p className="mt-1 text-[var(--brewpub-chalk-dim)]">You're using {version}.</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="btn-primary mt-3 w-full cursor-pointer py-2"
      >
        Update
      </button>
    </div>
  );
}
