"use client";

import { useEffect } from "react";

/**
 * Registers the service worker once, production only: in dev the SW would
 * cache the Waku server and break HMR. Mounted in `_root.tsx`.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!import.meta.env.PROD) return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Without a SW the app still works online; nothing to report.
    });
  }, []);

  return null;
}
