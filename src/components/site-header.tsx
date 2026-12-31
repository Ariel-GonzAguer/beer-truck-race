"use client";

import { useEffect } from "react";
import { Link } from "waku";

import { useAuthStore } from "../stores/use-auth-store";

/**
 * Top navigation with auth state: shows login link for guests, driver name
 * and logout for signed-in players. Rehydrates the auth store from the
 * persisted PocketBase session on mount.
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
    <header className="flex w-full items-center justify-between">
      <Link to="/" className="font-bold">
        Beer Truck Race
      </Link>
      {user ? (
        <div className="flex items-center gap-3 text-sm">
          <a href="/profile" className="underline" data-testid="header-user">
            {user.name}
          </a>
          <button
            type="button"
            onClick={logout}
            className="rounded bg-amber-400 px-2 py-1 font-semibold text-black"
          >
            Log out
          </button>
        </div>
      ) : (
        <Link to="/login" className="text-sm underline">
          Log in
        </Link>
      )}
    </header>
  );
}
