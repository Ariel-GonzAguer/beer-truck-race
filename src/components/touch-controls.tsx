"use client";

import { useEffect, useState } from "react";

import { resetTouchInput, touchInput } from "../game/touch-input";

/**
 * Button controller for the race on touch devices: left/right arrow buttons
 * (bottom-left), accelerate + reverse buttons (bottom-right) and the power-up
 * fire button (rendered by the RaceHud dock). Each press writes into the
 * shared `touchInput` consumed by the race scene; only rendered on
 * coarse-pointer devices.
 *
 * @example
 * <TouchControls />
 */
export function TouchControls() {
  const [visible] = useState(() => isTouchDevice());
  const [steer, setSteer] = useState(0);
  const [throttle, setThrottle] = useState(0);

  // Mirror the button state into the shared vector (clamped) on every change.
  useEffect(() => {
    touchInput.steer = Math.max(-1, Math.min(1, steer));
    touchInput.throttle = Math.max(-1, Math.min(1, throttle));
  }, [steer, throttle]);

  // Never leave stale input behind when the controls unmount.
  useEffect(() => {
    if (visible) return () => resetTouchInput();
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-40 select-none"
      style={{ touchAction: "none" }}
    >
      {/* Bottom-left: left/right steering arrows (above the speedometer). */}
      <div
        className="pointer-events-auto absolute flex gap-3"
        style={{
          bottom: "calc(5.5rem + var(--safe-bottom))",
          left: "calc(0.75rem + var(--safe-left))",
        }}
      >
        <ControlButton
          label="Steer left"
          onPress={() => setSteer(1)}
          onRelease={() => setSteer(0)}
          glyph={
            <svg
              viewBox="0 0 24 24"
              className="h-8 w-8"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 4.5 7.5 12l7.5 7.5" />
            </svg>
          }
        />
        <ControlButton
          label="Steer right"
          onPress={() => setSteer(-1)}
          onRelease={() => setSteer(0)}
          glyph={
            <svg
              viewBox="0 0 24 24"
              className="h-8 w-8"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m9 4.5 7.5 7.5L9 19.5" />
            </svg>
          }
        />
      </div>

      {/* Bottom-right (above the power-up dock): accelerate and reverse. */}
      <div
        className="pointer-events-auto absolute flex flex-col items-end gap-3"
        style={{
          bottom: "calc(11rem + var(--safe-bottom))",
          right: "calc(0.75rem + var(--safe-right))",
        }}
      >
        <ControlButton
          label="Accelerate"
          onPress={() => setThrottle(1)}
          onRelease={() => setThrottle(0)}
          glyph={
            <svg
              viewBox="0 0 24 24"
              className="h-8 w-8"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 19.5V4.5" />
              <path d="m6 10.5 6-6 6 6" />
            </svg>
          }
        />
        <ControlButton
          label="Reverse"
          onPress={() => setThrottle(-1)}
          onRelease={() => setThrottle(0)}
          glyph={
            <svg
              viewBox="0 0 24 24"
              className="h-8 w-8"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 4.5v15" />
              <path d="m6 13.5 6 6 6-6" />
            </svg>
          }
        />
      </div>
    </div>
  );
}

/** True on devices with a coarse pointer (phones/tablets, no fine mouse). */
function isTouchDevice(): boolean {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.("(pointer: coarse)").matches);
}

/**
 * Big touch button that writes a vector while held and neutralizes it on
 * release (pointer capture keeps the press even if the finger slides off).
 *
 * @example
 * <ControlButton label="Go" onPress={() => setGo(true)} onRelease={() => setGo(false)} glyph={<span />} />
 */
function ControlButton({
  label,
  glyph,
  onPress,
  onRelease,
}: {
  label: string;
  glyph: React.ReactNode;
  onPress: () => void;
  onRelease: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[rgba(245,166,35,0.45)] bg-[#12100c]/75 text-[#f5f1e8] shadow-[0_10px_28px_rgba(0,0,0,0.5)] backdrop-blur-md transition-transform enabled:active:scale-95"
      onPointerDown={(e) => {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Synthetic/edge-case pointers may have no active id to capture.
        }
        onPress();
      }}
      onPointerUp={onRelease}
      onPointerCancel={onRelease}
      onContextMenu={(e) => e.preventDefault()}
    >
      {glyph}
    </button>
  );
}
