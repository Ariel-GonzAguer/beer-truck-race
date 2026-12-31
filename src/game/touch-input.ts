/**
 * Shared touch input state written by the on-screen joystick overlay and read
 * by the race scene each frame (same pattern as the adn project's
 * `externalInput`). Keyboard input stays in Phaser; this only adds the
 * analog vector on coarse-pointer devices.
 */

export interface TouchInput {
  /** -1..1 (left negative, right positive). */
  steer: number;
  /** -1..1 (up positive = accelerate, down negative = brake/reverse). */
  throttle: number;
}

/** The single shared touch input vector consumed by the scene. */
export const touchInput: TouchInput = { steer: 0, throttle: 0 };

/** Neutralizes the shared vector (on unmount or when the overlay hides). */
export function resetTouchInput(): void {
  touchInput.steer = 0;
  touchInput.throttle = 0;
}

/** Read-only view of the shared vector for the scene. */
export function getTouchInput(): TouchInput {
  return touchInput;
}

/**
 * Maps a drag offset from the joystick center to a drive vector, clamped to
 * the joystick radius. Screen up = accelerate, screen down = brake.
 *
 * @example
 * joystickVector(0, -56); // { steer: 0, throttle: 1 } (full throttle)
 */
export function joystickVector(dx: number, dy: number, radius = 56): TouchInput {
  const len = Math.hypot(dx, dy);
  const nx = len > radius && len > 0 ? dx / len : dx / radius;
  const ny = len > radius && len > 0 ? dy / len : dy / radius;
  return {
    steer: Math.max(-1, Math.min(1, nx)),
    throttle: Math.max(-1, Math.min(1, -ny)),
  };
}

/** True on devices with a coarse pointer (phones/tablets, no fine mouse). */
export function isTouchDevice(): boolean {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.("(pointer: coarse)").matches);
}
