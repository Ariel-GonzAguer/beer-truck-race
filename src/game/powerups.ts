/** Power-up ids. */
export type PowerUpId = "lupulo" | "malta" | "agua" | "levadura";

export interface PowerUpDef {
  id: PowerUpId;
  /** Display name. */
  name: string;
  /** Sprite path under public/. */
  sprite: string;
  /** Effect duration once USED, in ms (0 = instant: bomb/puddle). */
  effectMs: number;
  /** HUD hint shown in the slot. */
  hint: string;
}

/** Ordered registry of the four beer power-ups. */
export const POWERUPS: Record<PowerUpId, PowerUpDef> = {
  lupulo: {
    id: "lupulo",
    name: "Lúpulo",
    sprite: "/sprites/powerup-lupulo.jpg",
    effectMs: 3000,
    hint: "Turbo +50% (3s)",
  },
  malta: {
    id: "malta",
    name: "Malta",
    sprite: "/sprites/powerup-malta.jpg",
    effectMs: 0,
    hint: "Bomba de malta hacia adelante",
  },
  agua: {
    id: "agua",
    name: "Agua",
    sprite: "/sprites/powerup-agua.jpg",
    effectMs: 0,
    hint: "Charco resbaladizo hacia atrás",
  },
  levadura: {
    id: "levadura",
    name: "Levadura",
    sprite: "/sprites/powerup-levadura.jpg",
    effectMs: 4000,
    hint: "Crece x2 (4s)",
  },
};

export const POWERUP_IDS: PowerUpId[] = ["lupulo", "malta", "agua", "levadura"];

/** Slot hold time: how long you may carry a power-up before it expires. */
export const POWERUP_HOLD_MS = 30000;
/** Turbo multiplier while Lúpulo effect is active. */
export const TURBO_MULTIPLIER = 1.5;
/** Turbo effect duration once used. */
export const TURBO_MS = 3000;
/** Growth factor while Levadura is active (x2). */
export const GROWTH_FACTOR = 2;
/** Growth effect duration once used. */
export const GROWTH_MS = 4000;
/** Malta bomb travel speed (world units/second). */
export const MALTA_SPEED = 26;
/** Malta bomb flight time (kills the projectile past ~40 units). */
export const MALTA_TTL_MS = 1600;
/** Malta bomb hit radius against rivals. */
export const MALTA_HIT_RADIUS = 2.4;
/** Stun time of a malta hit (the rival stops and spins). */
/** Stun window applied to a rival hit by a malta bomb (Ariel: 0.5s stop). */
export const MALTA_STUN_MS = 500;
/** Slippery puddle radius. */
export const PUDDLE_RADIUS = 4;
/** Slippery puddle lifetime. */
export const PUDDLE_MS = 6000;
/** Extra steering rate while slipping (puddle). */
export const PUDDLE_STEER_BOOST = 1.7;
/** Speed damp per second while slipping. */
export const PUDDLE_SPEED_KEEP = 0.94;
/** Pickup respawn delay in ms. */
export const PICKUP_RESPAWN_MS = 10000;
/** Pickup trigger radius (world units). */
export const PICKUP_RADIUS = 2.2;

/** Active timed effect on a truck (turbo / growth). */
export interface ActiveEffect {
  id: PowerUpId;
  /** Expiry in the caller's clock (ms since race start). */
  expiresAt: number;
}

/** Instant power-ups apply their thing on use instead of a timed effect. */
export function isInstant(id: PowerUpId): boolean {
  return id === "malta" || id === "agua";
}

/**
 * Picks up a power-up into the slot. The slot holds the power-up for
 * POWERUP_HOLD_MS: the user decides when to fire it.
 *
 * @example
 * const slot = pickup(null, "malta", 1000); // expires at 31000
 */
export function pickup(current: ActiveEffect | null, id: PowerUpId, now: number): ActiveEffect {
  void current;
  return { id, expiresAt: now + POWERUP_HOLD_MS };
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

/** Drops expired slot holds; returns the remaining slot (or null). */
export function tickSlot(effect: ActiveEffect | null, now: number): ActiveEffect | null {
  return isActive(effect, now) ? effect : null;
}

/**
 * Builds the timed effect a used power-up starts (null for instant ones).
 *
 * @example
 * makeEffect("lupulo", 1000); // { id: "lupulo", expiresAt: 4000 }
 */
export function makeEffect(id: PowerUpId, now: number): ActiveEffect | null {
  const def = POWERUPS[id];
  if (def.effectMs === 0) return null;
  return { id, expiresAt: now + POWERUPS[id].effectMs };
}

/** Prunes expired timed effects. */
export function tickEffects(effects: ActiveEffect[], now: number): ActiveEffect[] {
  return effects.filter((e) => now < e.expiresAt);
}

/** Turbo multiplier while any Lúpulo effect is active. */
export function speedMultiplier(effects: ActiveEffect[], now: number): number {
  return effects.some((e) => e.id === "lupulo" && now < e.expiresAt) ? TURBO_MULTIPLIER : 1;
}

/** Whether the truck is currently grown x2 (Levadura). */
export function isGrown(effects: ActiveEffect[], now: number): boolean {
  return effects.some((e) => e.id === "levadura" && now < e.expiresAt);
}

/**
 * Whether a point sits inside a slippery puddle (drink spills).
 *
 * @example
 * inPuddle([{ x: 0, z: 0, r: 4, until: 9000 }], 1, 1, 2000); // true
 */
export function inPuddle(
  puddles: Array<{ x: number; z: number; r: number; until: number }>,
  x: number,
  z: number,
  now: number,
): boolean {
  for (const p of puddles) {
    if (p.until <= now) continue;
    const dx = x - p.x;
    const dz = z - p.z;
    if (dx * dx + dz * dz <= p.r * p.r) return true;
  }
  return false;
}

/**
 * Advances a malta bomb one step and reports the flight position, or null
 * when the bomb expired.
 *
 * @example
 * const pos = maltaStep({ x: 0, z: 0, vx: 1, vz: 0, bornAt: 0 }, 0.5); // { x: 0.5, z: 0 }
 */
export function maltaStep(
  bomb: { x: number; z: number; vx: number; vz: number; bornAt: number },
  dt: number,
): { x: number; z: number } {
  return { x: bomb.x + bomb.vx * dt, z: bomb.z + bomb.vz * dt };
}

/** True when a bomb is within hit radius of a rival truck. */
export function maltaHits(
  bomb: { x: number; z: number },
  target: { x: number; z: number },
): boolean {
  const dx = bomb.x - target.x;
  const dz = bomb.z - target.z;
  return dx * dx + dz * dz <= MALTA_HIT_RADIUS * MALTA_HIT_RADIUS;
}
