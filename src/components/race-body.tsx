"use client";

import { useEffect, useState } from "react";

import { pb, raceSchema } from "../lib/pb";
import { RaceCanvas } from "../components/race-canvas";

/**
 * Race route body: waits for the race record (by id) to resolve its
 * trackId, then mounts the 3D race canvas with the HUD.
 *
 * @example
 * <RaceBody raceId="abc123" />
 */
export default function RaceBody({ raceId }: { raceId: string }) {
  const [trackId, setTrackId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const race = await pb.collection("races").getOne(raceId);
        const parsed = raceSchema.safeParse(race);
        if (parsed.success && !cancelled) setTrackId(parsed.data.trackId);
      } catch {
        // Offline/direct access: fall back to the default track.
        if (!cancelled) setTrackId("brewery-yard");
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [raceId]);

  return (
    <div>
      <RaceCanvas trackId={trackId ?? undefined} raceId={raceId} />
    </div>
  );
}
