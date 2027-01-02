/**
 * Shared race session data passed from React to the Phaser scene.
 * The scene reads it in `init()` via `getRaceSession()`.
 */
export interface RaceSession {
  trackId?: string;
  raceId?: string;
  botSeed?: number;
  botCount?: number;
  myUserId?: string;
  /**
   * Shared race start instant (epoch ms), announced by the host once every
   * room player reports its scene loaded (or the ready timeout expires), so
   * every client counts down to the same wall-clock moment.
   */
  startAt?: number;
}

/**
 * Lead between announcing the shared start instant and the green light:
 * fits the 3-2-1 countdown (a brief READY, then 3, 2, 1).
 */
export const RACE_START_LEAD_MS = 3500;

/**
 * Host waits at most this long for every room seat to report its scene
 * loaded before starting anyway (e.g. a player that closed the tab).
 */
export const RACE_READY_TIMEOUT_MS = 10000;

let session: RaceSession = {};

/**
 * Sets the current race session (call before creating the game).
 *
 * @example
 * setRaceSession({ raceId: "abc", botSeed: 42, botCount: 6 });
 */
export function setRaceSession(data: RaceSession): void {
  session = data;
}

/** Reads and clears the pending race session. */
export function takeRaceSession(): RaceSession {
  const data = session;
  session = {};
  return data;
}
