"use client";

import { useEffect } from "react";
import { Link } from "waku";

import { useAuthStore } from "../stores/use-auth-store";
import { IconDoor, IconTruck } from "./icons";

/**
 * Top navigation styled as the taproom entry: truck-mark brand, driver link
 * and logout. Rehydrates the auth store from the persisted PocketBase session
 * on mount.
 *
 * @example
 * <SiteHeader />
 */
export function SiteHeader() {
  const user = useAuthStore((s) => s.user);
  const authReady = useAuthStore((s) => s.authReady);
  const logout = useAuthStore((s) => s.logout);
  const refresh = useAuthStore((s) => s.refresh);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const initials = user?.name
    ? user.name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("")
    : "";

  return (
    <header className="flex w-full items-center justify-between gap-4 border-b border-[var(--brewpub-line)] pb-4">
      <Link to="/" className="group flex items-center gap-2.5 no-underline">
        <span
          aria-hidden
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brewpub-amber)] text-[var(--brewpub-ink)] shadow-[0_2px_6px_rgb(0_0_0/0.4)]"
        >
          <IconTruck className="h-5.5 w-5.5" />
        </span>
        <span className="text-base font-extrabold uppercase tracking-[0.08em] text-[var(--brewpub-chalk)] transition-colors group-hover:text-[var(--brewpub-amber)]">
          Beer Truck Race
        </span>
      </Link>
      {/* Session unresolved: keep the slot empty instead of flashing "Log in". */}
      {!authReady ? (
        <span
          aria-hidden
          className="h-8 w-24 rounded-lg border border-[var(--brewpub-steel-dim)] opacity-40"
        />
      ) : user ? (
        <div className="flex items-center gap-3 text-sm">
          <a
            href="/profile"
            className="flex items-center gap-2 no-underline"
            data-testid="header-user"
          >
            <span
              aria-hidden
              className="chalk flex h-8 w-8 items-center justify-center rounded-full border border-[rgba(245,241,232,0.35)] bg-[var(--brewpub-ground-sink)] text-xs"
            >
              {initials}
            </span>
            <span className="hidden text-[var(--brewpub-chalk)] sm:inline">{user.name}</span>
          </a>
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold text-[var(--brewpub-steel)] transition-colors hover:text-[var(--brewpub-chalk)]"
          >
            <IconDoor className="h-4 w-4" />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      ) : (
        <Link
          to="/login"
          className="rounded-lg border border-[var(--brewpub-steel-dim)] px-4 py-1.5 text-sm font-bold uppercase tracking-wide text-[var(--brewpub-chalk)] no-underline transition-colors hover:border-[var(--brewpub-amber)] hover:text-[var(--brewpub-amber)]"
        >
          Log in
        </Link>
      )}
    </header>
  );
}
