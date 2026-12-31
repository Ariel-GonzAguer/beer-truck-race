"use client";

import { useEffect } from "react";
import { Link } from "waku";

import { useAuthStore } from "../stores/use-auth-store";

/**
 * Top navigation styled as the taproom entry: barrel-mark brand, driver
 * link and logout. Rehydrates the auth store from the persisted PocketBase
 * session on mount.
 *
 * @example
 * <SiteHeader />
 */
export function SiteHeader() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const refresh = useAuthStore((s) => s.refresh);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <header className="flex w-full items-center justify-between border-b border-[var(--brewpub-amber-dim)] pb-3">
      <Link to="/" className="flex items-center gap-2 no-underline">
        <span
          aria-hidden
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--brewpub-amber)] text-xl"
        >
          🍺
        </span>
        <span className="text-lg font-bold uppercase tracking-[0.06em] text-[var(--brewpub-chalk)]">
          Beer Truck Race
        </span>
      </Link>
      {user ? (
        <div className="flex items-center gap-4 text-sm">
          <a
            href="/profile"
            className="chalk text-lg underline decoration-[var(--brewpub-amber)] decoration-2 underline-offset-4"
            data-testid="header-user"
          >
            {user.name}
          </a>
          <button
            type="button"
            onClick={logout}
            className="rounded bg-transparent px-3 py-1.5 font-semibold text-[var(--brewpub-steel)] transition-colors hover:text-[var(--brewpub-chalk)]"
          >
            Log out
          </button>
        </div>
      ) : (
        <Link
          to="/login"
          className="text-sm text-[var(--brewpub-steel)] underline hover:text-[var(--brewpub-chalk)]"
        >
          Log in
        </Link>
      )}
    </header>
  );
}
