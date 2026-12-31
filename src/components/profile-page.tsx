"use client";

import { useEffect, useState } from "react";

import { pb, playerStatsSchema, raceResultSchema } from "../lib/pb";
import { useAuthStore } from "../stores/use-auth-store";

interface ProfileData {
  name: string;
  races: number;
  wins: number;
  podiums: number;
  bestTimeMs: number;
  results: Array<{ id: string; position: number; timeMs: number; created: string }>;
}

/**
 * Player profile: aggregated stats and the last 5 race results.
 *
 * @example
 * <ProfilePage />
 */
export default function ProfilePage() {
  const authUser = useAuthStore((s) => s.user);
  const refresh = useAuthStore((s) => s.refresh);
  const [data, setData] = useState<ProfileData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const user = pb.authStore.record;
      if (!user) return;
      try {
        let stats: Record<string, unknown> | null = null;
        try {
          stats = await pb.collection("player_stats").getFirstListItem(`user = '${user.id}'`);
        } catch {
          stats = null;
        }
        const parsedStats = stats ? playerStatsSchema.safeParse(stats) : null;
        const results = await pb.collection("race_results").getList(1, 5, {
          filter: `user = '${user.id}'`,
          sort: "-created",
        });
        const validResults = results.items
          .map((r) => raceResultSchema.safeParse(r))
          .filter((r) => r.success)
          .map((r) => ({
            id: r.data.id,
            position: r.data.position,
            timeMs: r.data.timeMs,
            created: r.data.created,
          }));
        if (!cancelled) {
          setData({
            name: String(user.name ?? user.id),
            races: parsedStats?.success ? parsedStats.data.races : 0,
            wins: parsedStats?.success ? parsedStats.data.wins : 0,
            podiums: parsedStats?.success ? parsedStats.data.podiums : 0,
            bestTimeMs: parsedStats?.success ? parsedStats.data.bestTimeMs : 0,
            results: validResults,
          });
        }
      } catch {
        if (!cancelled) setError("Could not load the profile");
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!authUser && !data) {
    return (
      <main className="flex flex-col items-center gap-3">
        <p>
          <a href="/login" className="underline">
            Sign in
          </a>{" "}
          to see your profile.
        </p>
      </main>
    );
  }

  if (error) {
    return <main className="text-red-300">{error}</main>;
  }

  if (!data) {
    return <main className="opacity-70">Loading profile…</main>;
  }

  return (
    <main className="flex w-full flex-col gap-6">
      <h1 className="text-2xl font-bold uppercase tracking-[0.08em] text-[var(--brewpub-chalk)]">
        Driver profile
      </h1>

      <section
        className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-raise)] p-5 sm:grid-cols-4"
        data-testid="profile-stats"
      >
        <div className="rounded-xl bg-[var(--brewpub-ground-sink)] p-4 text-center">
          <div className="chalk chalk-write text-4xl" data-testid="stat-races">
            {data.races}
          </div>
          <div className="text-[10px] uppercase tracking-[0.08em] text-[var(--brewpub-steel)]">
            Races
          </div>
        </div>
        <div className="rounded-xl bg-[var(--brewpub-ground-sink)] p-4 text-center">
          <div className="chalk chalk-write text-4xl" data-testid="stat-wins">
            {data.wins}
          </div>
          <div className="text-[10px] uppercase tracking-[0.08em] text-[var(--brewpub-steel)]">
            Wins
          </div>
        </div>
        <div className="rounded-xl bg-[var(--brewpub-ground-sink)] p-4 text-center">
          <div className="chalk chalk-write text-4xl" data-testid="stat-podiums">
            {data.podiums}
          </div>
          <div className="text-[10px] uppercase tracking-[0.08em] text-[var(--brewpub-steel)]">
            Podiums
          </div>
        </div>
        <div className="rounded-xl bg-[var(--brewpub-ground-sink)] p-4 text-center">
          <div className="chalk chalk-write text-4xl" data-testid="stat-best">
            {data.bestTimeMs > 0 ? `${(data.bestTimeMs / 1000).toFixed(1)}s` : "—"}
          </div>
          <div className="text-[10px] uppercase tracking-[0.08em] text-[var(--brewpub-steel)]">
            Best time
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-[var(--brewpub-steel)]">
          Last races
        </h2>
        <ul className="flex flex-col gap-1 text-sm" data-testid="profile-results">
          {data.results.map((r) => (
            <li
              key={r.id}
              className="flex items-center justify-between rounded-lg border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-raise)] px-4 py-2.5"
            >
              <span>
                Position <strong>{r.position}</strong>
              </span>
              <span className="chalk text-xl">{(r.timeMs / 1000).toFixed(2)}s</span>
              <span className="text-xs text-[var(--brewpub-steel)]">{r.created.slice(0, 10)}</span>
            </li>
          ))}
          {data.results.length === 0 && <li className="opacity-60">No races yet. Go race!</li>}
        </ul>
      </section>
    </main>
  );
}
