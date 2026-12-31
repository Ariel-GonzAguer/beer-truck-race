/** Power-up ids. */
export type PowerUpId = "lupulo" | "malta" | "agua" | "levadura";

export interface PowerUpDef {
  id: PowerUpId;
  /** Display name. */
  name: string;
  /** Sprite path under public/. */
  sprite: string;
  /** Effect duration in ms (0 = instant, like agua which is single-use). */
  durationMs: number;
  /** HUD hint shown in the slot. */
  hint: string;
}

/** Ordered registry of the four beer power-ups. */
export const POWERUPS: Record<PowerUpId, PowerUpDef> = {
  lupulo: {
    id: "lupulo",
    name: "Lúpulo",
    sprite: "/sprites/powerup-lupulo.jpg",
    durationMs: 3000,
    hint: "Turbo +50% (3s)",
  },
  malta: {
    id: "malta",
    name: "Malta",
    sprite: "/sprites/powerup-malta.jpg",
    durationMs: 5000,
    hint: "Escudo (5s)",
  },
  agua: {
    id: "agua",
    name: "Agua",
    sprite: "/sprites/powerup-agua.jpg",
    durationMs: 0,
    hint: "Spray: frena rivales",
  },
  levadura: {
    id: "levadura",
    name: "Levadura",
    sprite: "/sprites/powerup-levadura.jpg",
    durationMs: 4000,
    hint: "Crece y aplasta (4s)",
  },
};

export const POWERUP_IDS: PowerUpId[] = ["lupulo", "malta", "agua", "levadura"];

/** Turbo multiplier while Lúpulo is active. */
export const TURBO_MULTIPLIER = 1.5;
/** Growth factor while Levadura is active. */
export const GROWTH_FACTOR = 1.4;
/** Speed kept by a sprayed rival (fraction). */
export const SPRAY_SLOWDOWN = 0.6;
/** Spray effect duration in ms. */
export const SPRAY_DURATION_MS = 2000;
/** Speed kept by a squashed rival (fraction, briefly 0). */
export const SQUASH_MS = 1500;
/** Spray cone range in world units. */
export const SPRAY_RANGE = 12;
/** Spray cone half-angle in radians. */
export const SPRAY_HALF_ANGLE = Math.PI / 5;
/** Pickup respawn delay in ms. */
export const PICKUP_RESPAWN_MS = 10000;
/** Pickup pickup radius in world units. */
export const PICKUP_RADIUS = 2.2;

/** Active effect state on a truck. */
export interface ActiveEffect {
  id: PowerUpId;
  /** Expiry in the local clock (ms since race start or Date.now; caller decides). */
  expiresAt: number;
}

/**
 * Picks up a power-up into the slot: the new one replaces the current.
 *
 * @example
 * const slot = pickup(null, "malta", now); // { id: "malta", expiresAt: now + 5000 }
 */
export function pickup(current: ActiveEffect | null, id: PowerUpId, now: number): ActiveEffect {
  const def = POWERUPS[id];
  // Instant power-ups (agua) sit in the slot until used, not time-limited.
  const expiresAt = def.durationMs > 0 ? now + def.durationMs : Number.MAX_SAFE_INTEGER;
  return { id, expiresAt };
}

/**
 * True when the effect is still active at `now`.
 *
 * @example
 * isActive({ id: "lupulo", expiresAt: 1000 }, 999); // true
 */
export function isActive(effect: ActiveEffect | null, now: number): boolean {
  if (!effect) return false;
  return now < effect.expiresAt;
}

/** Clears expired effects; returns the remaining slot (or null). */
export function tickSlot(effect: ActiveEffect | null, now: number): ActiveEffect | null {
  return isActive(effect, now) ? effect : null;
}

/** Speed multiplier applied by the active effect (turbo only). */
export function speedMultiplier(effect: ActiveEffect | null, now: number): number {
  return isActive(effect, now) && effect?.id === "lupulo" ? TURBO_MULTIPLIER : 1;
}

/** Whether the shield (malta) currently blocks incoming effects. */
export function hasShield(effect: ActiveEffect | null, now: number): boolean {
  return isActive(effect, now) && effect?.id === "malta";
}

/** Whether the truck is currently grown (levadura). */
export function isGrown(effect: ActiveEffect | null, now: number): boolean {
  return isActive(effect, now) && effect?.id === "levadura";
}

/**
 * Applies a frontal spray hit test: is `target` inside the cone of a truck
 * at `origin` facing `heading`?
 *
 * @example
 * inSprayCone({ x: 5, z: 0 }, { x: 0, z: 0 }, 0); // inside forward cone?
 */
export function inSprayCone(
  target: { x: number; z: number },
  origin: { x: number; z: number },
  heading: number,
): boolean {
  const dx = target.x - origin.x;
  const dz = target.z - origin.z;
  const dist = Math.sqrt(dx * dx + dz * dz);
  if (dist > SPRAY_RANGE) return false;
  // Heading convention (truck-physics): x = -sin(h)*d, z = -cos(h)*d at
  // heading h, so the target's equivalent heading is atan2(-dx, -dz).
  const targetHeading = Math.atan2(-dx, -dz);
  let diff = Math.abs(targetHeading - heading);
  while (diff > Math.PI) diff = Math.PI * 2 - diff;
  return diff <= SPRAY_HALF_ANGLE;
}
