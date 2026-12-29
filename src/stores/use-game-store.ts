import { create } from "zustand";

interface GameState {
  /** Demo speed value shown on the HUD, driven by the Phaser scene. */
  speed: number;
  /** Increments every time the demo truck grabs a pickup. */
  hops: number;
  setSpeed: (speed: number) => void;
  collectHop: () => void;
  reset: () => void;
}

/**
 * Global game state shared between the Phaser scene and the React HUD.
 *
 * @example
 * const speed = useGameStore((s) => s.speed);
 * useGameStore.getState().collectHop();
 */
export const useGameStore = create<GameState>((set) => ({
  speed: 0,
  hops: 0,
  setSpeed: (speed) => set({ speed }),
  collectHop: () => set((s) => ({ hops: s.hops + 1 })),
  reset: () => set({ speed: 0, hops: 0 }),
}));
