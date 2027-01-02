import type { Vec2 } from "./track";
import { distTo } from "./truck-physics";

export interface RankEntry {
  id: string;
  /** Human or bot label for the results screen. */
  name: string;
  finished: boolean;
  lap: number;
  checkpointIndex: number;
  /** Position in the track bounds; used as tie-breaker distance. */
  point: Vec2;
  /** Next checkpoint the racer must reach (null when finished). */
  nextCheckpoint: Vec2 | null;
  totalTimeMs: number;
  bestLapMs: number | null;
}

/**
 * Sorts racers into live positions: finished first (by time), then by lap,
 * checkpoint progress and distance to the next checkpoint.
 *
 * @example
 * const ranked = rankRacers(entries);
 * ranked[0].id; // leader
 */
export function rankRacers(entries: RankEntry[]): RankEntry[] {
  return [...entries].sort((a, b) => {
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    if (a.finished && b.finished) {
      return a.totalTimeMs - b.totalTimeMs || compareIds(a.id, b.id);
    }
    if (a.lap !== b.lap) return b.lap - a.lap;
    if (a.checkpointIndex !== b.checkpointIndex) return b.checkpointIndex - a.checkpointIndex;
    const da = a.nextCheckpoint ? distTo(a.point, a.nextCheckpoint) : 0;
    const db = b.nextCheckpoint ? distTo(b.point, b.nextCheckpoint) : 0;
    return da - db || compareIds(a.id, b.id);
  });
}

/**
 * Locale-independent id tie-breaker: every client must order exact ties the
 * same way (Array.prototype.sort is stable, but the input order differs per
 * client because each client inserts itself first).
 */
function compareIds(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** 1-based position of a racer id within the ranked list. */
export function positionOf(entries: RankEntry[], id: string): number {
  const idx = rankRacers(entries).findIndex((e) => e.id === id);
  return idx === -1 ? entries.length : idx + 1;
}
