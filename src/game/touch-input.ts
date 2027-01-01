/**
 * Shared touch input state written by the on-screen button controller and
 * read by the race scene each frame. Keyboard input stays in Phaser; this
 * only adds the touch vector on coarse-pointer devices.
 */

export interface TouchInput {
  /** -1..1 (left negative, right positive). */
  steer: number;
  /** -1..1 (accelerate positive, brake/reverse negative). */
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
