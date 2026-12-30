"use client";

import { useEffect, useState } from "react";

import { pb, raceSchema } from "../lib/pb";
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
  const [meta, setMeta] = useState<{
    trackId: string;
    botSeed: number;
    botCount: number;
  } | null>(null);
  const [myUserId, setMyUserId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      let parsedTrack = "brewery-yard";
      let parsedSeed = 1;
      let parsedCount = 0;
      try {
        const race = await pb.collection("races").getOne(raceId);
        const parsed = raceSchema.safeParse(race);
        if (parsed.success) {
          parsedTrack = parsed.data.trackId;
          parsedSeed = parsed.data.botSeed ?? 1;
          parsedCount = parsed.data.botCount ?? 0;
        }
      } catch {
        // Offline/direct access: fall back to the defaults.
      }
      if (!cancelled) {
        setMeta({ trackId: parsedTrack, botSeed: parsedSeed, botCount: parsedCount });
        setMyUserId(pb.authStore.record?.id ?? null);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [raceId]);

  if (!meta) {
    return <main className="opacity-70">Loading race…</main>;
  }

  return (
    <div>
      <RaceCanvas
        trackId={meta.trackId}
        raceId={raceId}
        botSeed={meta.botSeed}
        botCount={meta.botCount}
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
}): void {
  setRaceSession(args);
}
