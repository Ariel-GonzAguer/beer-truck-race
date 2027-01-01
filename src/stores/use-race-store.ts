import { create } from "zustand";

import type { RaceRankView, RaceResult } from "../game/race-scene";
import type { PowerUpId } from "../game/powerups";

interface RaceHud {
  lap: number;
  checkpointIndex: number;
  timeMs: number;
  position: number;
  truckX: number;
  truckZ: number;
  heading: number;
  speed: number;
  /** Currently running timed power-up (turbo or growth) for HUD countdown. */
  activeEffect: { id: PowerUpId; remainingMs: number } | null;
}

interface RaceState {
  hud: RaceHud;
  finished: boolean;
  result: RaceResult | null;
  /** Live ranking of all racers (humans + bots). */
  ranking: RaceRankView[];
  /** Current power-up in the slot (null = empty). */
  powerUp: PowerUpId | null;
  /** Remaining ms of the pre-race countdown (0 = race is running). */
  countdownMs: number;
  setHud: (hud: Partial<RaceHud>) => void;
  setFinished: (finished: boolean) => void;
  setResult: (result: RaceResult) => void;
  setRanking: (ranking: RaceRankView[]) => void;
  setPowerUp: (id: PowerUpId | null) => void;
  setCountdown: (ms: number) => void;
  reset: () => void;
}

/**
 * Race HUD state written by the game loop (~10 Hz throttle) and read by
 * the React HUD overlay.
 *
 * @example
 * const lap = useRaceStore((s) => s.hud.lap);
 */
export const useRaceStore = create<RaceState>((set) => ({
  hud: {
    lap: 1,
    checkpointIndex: 0,
    timeMs: 0,
    position: 1,
    truckX: 0,
    truckZ: 0,
    heading: 0,
    speed: 0,
    activeEffect: null,
  },
  finished: false,
  result: null,
  ranking: [],
  powerUp: null,
  countdownMs: 3000,
  setHud: (hud) => set((s) => ({ hud: { ...s.hud, ...hud } })),
  setFinished: (finished) => set({ finished }),
  setResult: (result) => set({ result }),
  setRanking: (ranking) => set({ ranking }),
  setPowerUp: (id) => set({ powerUp: id }),
  setCountdown: (ms) => set({ countdownMs: ms }),
  reset: () =>
    set({
      hud: {
        lap: 1,
        checkpointIndex: 0,
        timeMs: 0,
        position: 1,
        truckX: 0,
        truckZ: 0,
        heading: 0,
        speed: 0,
        activeEffect: null,
      },
      finished: false,
      result: null,
      ranking: [],
      powerUp: null,
      countdownMs: 3000,
    }),
}));
