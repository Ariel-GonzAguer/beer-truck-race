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
   * Shared race start instant (epoch ms), set by the host when creating the
   * race record so every client counts down to the same wall-clock moment.
   */
  startAt?: number;
}

/**
 * Grace between creating the race record and the green light: gives every
 * client time to navigate to the race page and load the scene. The host
 * writes `startAt = Date.now() + RACE_START_DELAY_MS` on creation.
 */
export const RACE_START_DELAY_MS = 8000;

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
