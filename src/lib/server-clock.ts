import { pb } from "./pb";

let offsetMs = 0;

/**
 * Pure helper: offset between the server clock and the local clock, measured
 * at the midpoint of the request round trip (NTP-style).
 *
 * @example
 * computeClockOffset(1000, 900, 1100); // 0
 */
export function computeClockOffset(
  serverNowMs: number,
  requestStartedAt: number,
  requestFinishedAt: number,
): number {
  return Math.round(serverNowMs - (requestStartedAt + requestFinishedAt) / 2);
}

/** Estimated server clock (epoch ms): local time corrected by the offset. */
export function serverNow(): number {
  return Date.now() + offsetMs;
}

/**
 * Measures the offset to the PocketBase clock via GET /api/race-time.
 * Falls back to the previous offset (0 = raw local clock) on failure.
 *
 * @example
 * await syncServerClock();
 * serverNow(); // server-aligned epoch ms
 */
export async function syncServerClock(): Promise<void> {
  try {
    const requestStartedAt = Date.now();
    const data = await pb.send<{ now?: unknown }>("/api/race-time", { method: "GET" });
    const requestFinishedAt = Date.now();
    const now = Number(data?.now);
    if (Number.isFinite(now) && now > 0) {
      offsetMs = computeClockOffset(now, requestStartedAt, requestFinishedAt);
    }
  } catch {
    // Keep the previous offset; the race still runs on the local clock.
  }
}
