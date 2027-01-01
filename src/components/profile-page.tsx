"use client";

import { useEffect, useState } from "react";

import { pb, playerStatsSchema, raceResultSchema, type GameUser } from "../lib/pb";
import { VEHICLE_IDS, VEHICLES } from "../game/vehicles";
import { useAuthStore } from "../stores/use-auth-store";
import { VehiclePreview } from "./vehicle-preview";
import { IconAlert, IconClock, IconFinish, IconPodium, IconTrophy, IconWheel } from "./icons";

function medal(position: number): string | null {
  if (position === 1) return "var(--brewpub-win)";
  if (position === 2) return "var(--brewpub-steel)";
  if (position === 3) return "var(--brewpub-malt)";
  return null;
}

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
  const authReady = useAuthStore((s) => s.authReady);
  const refresh = useAuthStore((s) => s.refresh);
  const [data, setData] = useState<ProfileData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [vehicle, setVehicle] = useState<GameUser["vehicleId"]>("truck");
  const [savingVehicle, setSavingVehicle] = useState(false);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Sync the local vehicle choice with the signed-in user's record. While the
  // PB field does not exist yet (pre-migration), the record has no vehicleId:
  // never clobber an optimistic selection with the zod fallback.
  useEffect(() => {
    if (!authUser) return;
    const raw = pb.authStore.record as Record<string, unknown> | null;
    const rawId = raw?.vehicleId;
    if (typeof rawId === "string" && (VEHICLE_IDS as readonly string[]).includes(rawId)) {
      setVehicle(rawId as GameUser["vehicleId"]);
    }
  }, [authUser]);

  const onVehicleChange = async (vehicleId: GameUser["vehicleId"]) => {
    if (!authUser || savingVehicle) return;
    setSavingVehicle(true);
    setVehicle(vehicleId); // optimistic
    try {
      await pb.collection("users").update(authUser.id, { vehicleId });
      await refresh(); // re-auth + update the store user
    } catch {
      setVehicle(authUser.vehicleId); // roll back on failure
    } finally {
      setSavingVehicle(false);
    }
  };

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

  // Session resolution (SSR render + hydration included) shows a loader; the
  // logged-out card only appears once the auth state is actually resolved.
  if (!authReady) {
    return <main className="opacity-70">Loading profile…</main>;
  }

  if (!authUser && !data) {
    return (
      <main className="card mx-auto flex w-full max-w-sm flex-col items-center gap-4 p-8 text-center">
        <IconWheel className="h-10 w-10 text-[var(--brewpub-amber)]" />
        <p className="chalk text-2xl">Who's driving?</p>
        <p className="text-sm text-[var(--brewpub-chalk-dim)]">
          Sign in to see your stats and last races.
        </p>
        <a href="/login" className="btn-primary w-full py-3">
          Log in
        </a>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex items-start gap-2 text-sm text-[var(--brewpub-danger)]" role="alert">
        <IconAlert className="h-4 w-4 shrink-0" />
        {error}
      </main>
    );
  }

  if (!data) {
    return <main className="opacity-70">Loading profile…</main>;
  }

  const stats = [
    { icon: IconFinish, label: "Races", value: String(data.races), testid: "stat-races" },
    { icon: IconTrophy, label: "Wins", value: String(data.wins), testid: "stat-wins" },
    { icon: IconPodium, label: "Podiums", value: String(data.podiums), testid: "stat-podiums" },
    {
      icon: IconClock,
      label: "Best time",
      value: data.bestTimeMs > 0 ? `${(data.bestTimeMs / 1000).toFixed(1)}s` : "—",
      testid: "stat-best",
    },
  ];

  return (
    <main className="flex w-full flex-col gap-8">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-3xl tracking-[0.04em] text-[var(--brewpub-chalk)]">Driver profile</h1>
        <p className="text-sm text-[var(--brewpub-chalk-dim)]">
          {data.name} · brewery yard veteran
        </p>
      </header>

      {/* Phase 12: pick the ride for your next race (live 3D preview). */}
      <section className="card flex flex-col gap-3 p-5" data-testid="profile-vehicle">
        <VehiclePreview vehicleId={vehicle} />
        <label className="field-label">
          Your ride
          <select
            value={vehicle}
            onChange={(e) => void onVehicleChange(e.target.value as GameUser["vehicleId"])}
            disabled={savingVehicle}
            className="field"
            data-testid="vehicle-select"
          >
            {VEHICLE_IDS.map((id) => (
              <option key={id} value={id}>
                {VEHICLES[id].name}
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs text-[var(--brewpub-chalk-dim)]">
          {VEHICLES[vehicle].name} · balanced within ±10% of the fleet. Applies to your next race.
        </p>
      </section>

      <section
        className="card grid grid-cols-2 gap-px overflow-hidden sm:grid-cols-4"
        data-testid="profile-stats"
      >
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="flex flex-col items-center gap-1.5 bg-[var(--brewpub-ground-raise)] px-4 py-5"
          >
            <stat.icon className="h-5 w-5 text-[var(--brewpub-amber)]" aria-hidden />
            <div
              className="chalk text-3xl chalk-write text-[var(--brewpub-chalk)]"
              data-testid={stat.testid}
            >
              {stat.value}
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.09em] text-[var(--brewpub-steel)]">
              {stat.label}
            </div>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-base tracking-[0.04em] text-[var(--brewpub-chalk)]">Last races</h2>
        <ul className="flex flex-col gap-2 text-sm" data-testid="profile-results">
          {data.results.map((r) => (
            <li key={r.id} className="card flex items-center gap-3 px-4 py-3">
              <span
                className="chalk flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-base"
                style={{
                  borderColor: medal(r.position) ?? "var(--brewpub-steel-dim)",
                  color: medal(r.position) ?? "var(--brewpub-chalk-dim)",
                }}
              >
                {r.position}
              </span>
              <span className="flex-1 text-xs text-[var(--brewpub-steel)]">
                {r.created.slice(0, 10)}
              </span>
              <span className="chalk text-xl">{(r.timeMs / 1000).toFixed(2)}s</span>
            </li>
          ))}
          {data.results.length === 0 && (
            <li className="card-sunken px-4 py-6 text-center text-[var(--brewpub-chalk-dim)]">
              No races yet. Grab a truck and go!
            </li>
          )}
        </ul>
      </section>
    </main>
  );
}
