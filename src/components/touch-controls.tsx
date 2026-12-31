"use client";

import { useEffect, useRef, useState } from "react";

import { isTouchDevice, joystickVector, resetTouchInput, touchInput } from "../game/touch-input";

/** Knob offset from joystick center in px (mirrors the clamped vector). */
const MAX_KNOB_PX = 40;

/**
 * Touch controls overlay for the race: a drive joystick (bottom-left) styled
 * after the adn project's controller. Writes into the shared `touchInput`
 * consumed by the race scene; rendered only on coarse-pointer devices.
 *
 * @example
 * <TouchControls />
 */
export function TouchControls() {
  const [visible] = useState(isTouchDevice);
  const originRef = useRef<{ x: number; y: number } | null>(null);
  const knobRef = useRef<HTMLDivElement>(null);

  // Never leave stale input behind when the controls unmount.
  useEffect(() => {
    if (visible) return () => resetTouchInput();
  }, [visible]);

  if (!visible) return null;

  /** Starts a drag: the origin is the contact point. */
  function onStickDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    originRef.current = { x: e.clientX, y: e.clientY };
  }

  /** Updates the drive vector and the knob position while dragging. */
  function onStickMove(e: React.PointerEvent<HTMLDivElement>) {
    const origin = originRef.current;
    if (!origin) return;
    const v = joystickVector(e.clientX - origin.x, e.clientY - origin.y);
    touchInput.steer = v.steer;
    touchInput.throttle = v.throttle;
    if (knobRef.current) {
      const px = Math.max(-MAX_KNOB_PX, Math.min(MAX_KNOB_PX, v.steer * MAX_KNOB_PX));
      const py = Math.max(-MAX_KNOB_PX, Math.min(MAX_KNOB_PX, v.throttle * -MAX_KNOB_PX));
      knobRef.current.style.transform = `translate(${px}px, ${py}px)`;
    }
  }

  /** Ends the drag: neutral vector and centered knob. */
  function onStickUp() {
    originRef.current = null;
    resetTouchInput();
    if (knobRef.current) knobRef.current.style.transform = "translate(0, 0)";
  }

  return (
    <div
      className="pointer-events-none absolute inset-0 z-40 select-none"
      style={{ touchAction: "none" }}
    >
      <div
        aria-label="Drive joystick"
        role="group"
        className="pointer-events-auto absolute bottom-24 left-6 h-32 w-32 rounded-full border-2 border-[rgba(245,166,35,0.4)] bg-[#12100c]/60"
        style={{
          marginBottom: "env(safe-area-inset-bottom)",
          marginLeft: "env(safe-area-inset-left)",
        }}
        onPointerDown={onStickDown}
        onPointerMove={onStickMove}
        onPointerUp={onStickUp}
        onPointerCancel={onStickUp}
      >
        <div
          ref={knobRef}
          className="absolute top-1/2 left-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[rgba(245,166,35,0.75)]"
        />
      </div>
    </div>
  );
}
