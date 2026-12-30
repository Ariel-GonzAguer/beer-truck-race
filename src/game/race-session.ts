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
}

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
