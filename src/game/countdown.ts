/**
 * Shared pre-race countdown state: written by the race scene each frame and
 * read by the React HUD overlay. Same pattern as touch-input.ts (a mutable
 * object shared across the dynamic-import boundary, which duplicates the
 * zustand store module but not plain modules).
 */

export interface CountdownState {
  /** Remaining ms of the pre-race countdown (0 = race is running). */
  ms: number;
  /** performance.now() of the last write; the HUD uses it to tell "scene not
   * ready yet" (never written) from "countdown finished" (kept at 0). */
  writtenAt: number;
}

/** The single shared countdown state consumed by the HUD overlay. */
export const countdown: CountdownState = { ms: 0, writtenAt: 0 };

/** Sets the countdown value (clamped to >= 0). */
export function setCountdown(ms: number): void {
  countdown.ms = Math.max(0, ms);
  countdown.writtenAt = performance.now();
}

/** Read-only view of the countdown for the HUD. */
export function getCountdown(): number {
  return countdown.ms;
}

/**
 * True while the race scene is feeding the countdown (or reporting the race
 * as running with ms = 0). False before the scene exists: the HUD uses this
 * to keep the cover overlay visible during the loading gap instead of
 * flashing the track.
 */
export function countdownLive(): boolean {
  return performance.now() - countdown.writtenAt < 500;
}
