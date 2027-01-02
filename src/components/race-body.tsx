"use client";

import { useEffect, useState } from "react";

import { pb, raceSchema } from "../lib/pb";
import { DEFAULT_TRACK, getTrack } from "../game/track";
import { setRaceSession } from "../game/race-session";
import { RaceCanvas } from "../components/race-canvas";

/**
 * Race route body: loads the race record (trackId, botSeed, botCount) and
 * mounts the online 3D race canvas with the HUD.
 *
 * @example
 * <RaceBody raceId="abc123" />
 */
export default function RaceBody({ raceId }: { raceId: string }) {
  const isLocal = raceId === "local";
  const [meta, setMeta] = useState<{
    trackId: string;
    botSeed: number;
    botCount: number;
    startAt?: number;
  } | null>(null);
  const [myUserId, setMyUserId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (isLocal) {
        const params = new URLSearchParams(window.location.search);
        const rawBots = Number(params.get("bots") ?? "7");
        const botCount = Number.isFinite(rawBots)
          ? Math.min(7, Math.max(0, Math.floor(rawBots)))
          : 7;
        // QA can run the old ring via ?track=brewery-yard.
        const requestedTrack = params.get("track") ?? undefined;
        if (!cancelled) {
          setMeta({
            trackId: getTrack(requestedTrack).id,
            botSeed: 42,
            botCount,
          });
          setMyUserId(pb.authStore.record?.id ?? null);
        }
        return;
      }
      let parsedTrack: string = DEFAULT_TRACK;
      let parsedSeed = 1;
      let parsedCount = 0;
      let parsedStartAt: number | undefined;
      try {
        const race = await pb.collection("races").getOne(raceId);
        const parsed = raceSchema.safeParse(race);
        if (parsed.success) {
          // Unknown ids (or stale records) fall back to the default track.
          parsedTrack = getTrack(parsed.data.trackId).id;
          parsedSeed = parsed.data.botSeed ?? 1;
          parsedCount = parsed.data.botCount ?? 0;
          parsedStartAt = parsed.data.startAt;
        }
      } catch {
        // Offline/direct access: fall back to the defaults.
      }
      if (!cancelled) {
        setMeta({
          trackId: parsedTrack,
          botSeed: parsedSeed,
          botCount: parsedCount,
          startAt: parsedStartAt,
        });
        setMyUserId(pb.authStore.record?.id ?? null);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [raceId, isLocal]);

  if (!meta) {
    return <main className="opacity-70">Loading race…</main>;
  }

  return (
    <div>
      <RaceCanvas
        trackId={meta.trackId}
        raceId={isLocal ? undefined : raceId}
        botSeed={meta.botSeed}
        botCount={meta.botCount}
        startAt={meta.startAt}
        myUserId={myUserId ?? undefined}
      />
    </div>
  );
}

/** Exposed for RaceCanvas to seed the scene session. */
export function seedRaceSession(args: {
  trackId?: string;
  raceId?: string;
  botSeed?: number;
  botCount?: number;
  myUserId?: string;
  startAt?: number;
}): void {
  setRaceSession(args);
}
