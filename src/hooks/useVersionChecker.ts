import { useEffect } from "react";

import { useVersionStore } from "../stores/use-version-store";

/** How often the published version is re-checked while the app is open. */
const POLL_MS = 5 * 60 * 1000;

/**
 * Polls /version.json (always network-first via the service worker) and stores
 * the published version so <UpdateBanner /> can compare it against this
 * build's constant.
 *
 * Unlike pasaporte-birra-web (Firestore onSnapshot gated by auth), here the
 * check runs for everyone: the published version lives in a static file of the
 * latest deploy, so no PocketBase auth or collection rules are involved.
 *
 * @example
 * function VersionChecker() {
 *   useVersionChecker();
 *   return <UpdateBanner />;
 * }
 */
export function useVersionChecker(): void {
  const setRemoteVersion = useVersionStore((s) => s.setRemoteVersion);

  useEffect(() => {
    let cancelled = false;

    const check = async () => {
      try {
        const response = await fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" });
        if (!response.ok) return;
        const data = (await response.json()) as { version?: unknown };
        if (typeof data.version !== "string" || !data.version) return;
        if (!cancelled) setRemoteVersion(data.version);
      } catch {
        // Offline or transient error: the app keeps working, it just won't nag.
      }
    };

    void check();
    const interval = window.setInterval(() => void check(), POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [setRemoteVersion]);
}
