import { Link } from "waku";

import { IconArrow, IconFinish } from "../components/icons";

const POWERUP_CARDS = [
  { sprite: "/sprites/powerup-lupulo.jpg", name: "Lúpulo", hint: "Turbo +50% for 3s" },
  { sprite: "/sprites/powerup-malta.jpg", name: "Malta", hint: "Malt bomb down the straight" },
  { sprite: "/sprites/powerup-agua.jpg", name: "Agua", hint: "Slick puddle behind you" },
  { sprite: "/sprites/powerup-levadura.jpg", name: "Levadura", hint: "Grow x2 for 4s" },
] as const;

/**
 * Landing page: one committed hero (Brewpub nocturno) plus a single tap-wall
 * band explaining the four power-ups. Copy mirrors the real rules in
 * `src/game/powerups.ts`; no invented mechanics.
 *
 * @example
 * <HomePage />
 */
export default function HomePage() {
  return (
    <main className="relative flex w-full flex-col items-center gap-10 overflow-hidden">
      {/* Checkered start-flag bands frame the whole landing. */}
      <div className="mk-checkers w-full" aria-hidden />

      <section className="relative flex w-full flex-col items-center gap-5 overflow-hidden px-2 pt-10 pb-12 text-center sm:rounded-3xl sm:border-4 sm:border-[#0d0b08] sm:shadow-[0_10px_0_rgba(0,0,0,0.5)]">
        {/* Kart sunburst + CRT scanlines behind the hero. */}
        <div className="mk-sunburst" aria-hidden />
        <div className="mk-scanlines" aria-hidden />

        <div className="relative flex flex-col items-center gap-5 px-4">
          <p className="rounded-lg border-2 border-[#0d0b08] bg-[#e05252] px-3 py-1 text-xs font-black uppercase tracking-[0.2em] text-white shadow-[0_4px_0_rgba(0,0,0,0.5)]">
            ★ Retro Grand Prix ★
          </p>
          <h1 className="mk-title chalk-write text-4xl font-black uppercase leading-none tracking-[0.02em] sm:text-6xl">
            Beer Truck Race
          </h1>
          <p className="chalk text-2xl text-[var(--brewpub-chalk)] sm:text-3xl">
            Deliver the brew. Steal the lead.
          </p>
          <p className="max-w-[65ch] text-[15px] leading-relaxed text-[var(--brewpub-chalk-dim)]">
            Online 3D races with beer delivery trucks: three laps around the brewery yard, bots to
            fill the grid, and four beer power-ups that turn the race around. 2 to 8 drivers, three
            laps, one winner.
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/lobby"
              className="btn-primary mk-chunky px-8 py-3.5 text-lg"
              data-testid="cta-race"
            >
              <IconFinish className="h-5 w-5" />
              Race now
            </Link>
            <a href="/profile" className="btn-ghost mk-chunky px-6 py-3.5 text-base">
              My profile
              <IconArrow className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      <div className="mk-checkers w-full" aria-hidden />

      <section aria-label="Power-ups" className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
        {POWERUP_CARDS.map((pu) => (
          <figure
            key={pu.name}
            className="mk-item group flex flex-col items-center gap-2 rounded-2xl px-4 py-5 text-center"
          >
            <img
              src={pu.sprite}
              alt={pu.name}
              width={64}
              height={64}
              loading="lazy"
              className="h-16 w-16 rounded-full border-2 border-[var(--brewpub-steel-dim)] object-cover"
            />
            <figcaption className="flex flex-col gap-0.5">
              <span className="text-sm font-black uppercase tracking-wide text-[var(--brewpub-chalk)]">
                {pu.name}
              </span>
              <span className="text-xs leading-snug text-[var(--brewpub-chalk-dim)]">
                {pu.hint}
              </span>
            </figcaption>
          </figure>
        ))}
      </section>

      <div className="mk-checkers w-full" aria-hidden />

      <p className="pb-2 text-center text-xs text-[var(--brewpub-steel)]">
        Plays on phone and desktop · Share a room code, race in under a minute
      </p>
    </main>
  );
}

export const getConfig = async () => {
  return {
    render: "static",
  } as const;
};
