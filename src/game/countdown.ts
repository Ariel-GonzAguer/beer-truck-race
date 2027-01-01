/**
 * Shared pre-race countdown state: written by the race scene each frame and
 * read by the React HUD overlay. Same pattern as touch-input.ts (a mutable
 * object shared across the dynamic-import boundary, which duplicates the
 * zustand store module but not plain modules).
 */

export interface CountdownState {
  /** Remaining ms of the pre-race countdown (0 = race is running). */
  ms: number;
}

/** The single shared countdown state consumed by the HUD overlay. */
export const countdown: CountdownState = { ms: 0 };

/** Sets the countdown value (clamped to >= 0). */
export function setCountdown(ms: number): void {
  countdown.ms = Math.max(0, ms);
}

/** Read-only view of the countdown for the HUD. */
export function getCountdown(): number {
  return countdown.ms;
}
