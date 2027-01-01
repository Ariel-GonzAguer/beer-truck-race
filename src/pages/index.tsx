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
    <main className="relative flex w-full flex-col items-center gap-12 overflow-hidden">
      {/* Decorative floating sprites behind the hero (arcade presence). */}
      <img
        src="/sprites/powerup-lupulo.jpg"
        alt=""
        aria-hidden
        className="anim-hero-float pointer-events-none absolute -left-6 top-24 h-16 w-16 rounded-full object-cover opacity-25 blur-[1px] sm:h-20 sm:w-20"
      />
      <img
        src="/sprites/powerup-malta.jpg"
        alt=""
        aria-hidden
        className="anim-hero-float pointer-events-none absolute -right-4 top-64 h-14 w-14 rounded-full object-cover opacity-20 blur-[1px] sm:h-18 sm:w-18"
        style={{ animationDelay: "-2.2s" }}
      />
      <img
        src="/sprites/powerup-levadura.jpg"
        alt=""
        aria-hidden
        className="anim-hero-float pointer-events-none absolute left-8 top-[26rem] h-12 w-12 rounded-full object-cover opacity-15 blur-[1px]"
        style={{ animationDelay: "-4s" }}
      />

      <section className="relative flex flex-col items-center gap-5 pt-6 text-center">
        <h1 className="anim-glow chalk-write text-4xl font-extrabold uppercase leading-none tracking-[0.04em] text-[var(--brewpub-chalk)] sm:text-6xl">
          Beer Truck Race
        </h1>
        <p className="chalk text-2xl text-[var(--brewpub-amber)] sm:text-3xl">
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
            className="btn-primary px-8 py-3.5 text-lg shadow-[0_6px_20px_rgba(245,166,35,0.35)]"
            data-testid="cta-race"
          >
            <IconFinish className="h-5 w-5" />
            Race now
          </Link>
          <a href="/profile" className="btn-ghost px-6 py-3.5 text-base">
            My profile
            <IconArrow className="h-4 w-4" />
          </a>
        </div>
      </section>

      <section
        aria-label="Power-ups"
        className="card grid w-full grid-cols-2 gap-px overflow-hidden sm:grid-cols-4"
      >
        {POWERUP_CARDS.map((pu) => (
          <figure
            key={pu.name}
            className="group flex flex-col items-center gap-2 px-4 py-5 text-center transition-colors hover:bg-[rgba(245,166,35,0.06)]"
          >
            <img
              src={pu.sprite}
              alt={pu.name}
              width={64}
              height={64}
              loading="lazy"
              className="h-16 w-16 rounded-full border border-[var(--brewpub-steel-dim)] object-cover transition-transform duration-200 group-hover:-translate-y-1 group-hover:scale-105"
            />
            <figcaption className="flex flex-col gap-0.5">
              <span className="text-sm font-bold uppercase tracking-wide text-[var(--brewpub-chalk)]">
                {pu.name}
              </span>
              <span className="text-xs leading-snug text-[var(--brewpub-chalk-dim)]">
                {pu.hint}
              </span>
            </figcaption>
          </figure>
        ))}
      </section>

      <p className="text-center text-xs text-[var(--brewpub-steel)]">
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
