import { create } from "zustand";

import type { RaceResult } from "../game/race-scene";

interface RaceHud {
  lap: number;
  checkpointIndex: number;
  timeMs: number;
  position: number;
  truckX: number;
  truckZ: number;
  speed: number;
}

interface RaceState {
  hud: RaceHud;
  finished: boolean;
  result: RaceResult | null;
  setHud: (hud: Partial<RaceHud>) => void;
  setFinished: (finished: boolean) => void;
  setResult: (result: RaceResult) => void;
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
    speed: 0,
  },
  finished: false,
  result: null,
  setHud: (hud) => set((s) => ({ hud: { ...s.hud, ...hud } })),
  setFinished: (finished) => set({ finished }),
  setResult: (result) => set({ result }),
  reset: () =>
    set({
      hud: { lap: 1, checkpointIndex: 0, timeMs: 0, position: 1, truckX: 0, truckZ: 0, speed: 0 },
      finished: false,
      result: null,
    }),
}));
