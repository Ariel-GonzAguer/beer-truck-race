import { Link } from "waku";

export default function HomePage() {
  return (
    <main className="flex w-full flex-col items-center gap-10 text-center">
      <section className="flex flex-col items-center gap-4">
        <h1 className="text-4xl font-bold uppercase tracking-[0.1em] text-[var(--brewpub-chalk)] sm:text-5xl">
          Beer Truck Race
        </h1>
        <p className="chalk text-3xl text-[var(--brewpub-amber)]">Deliver beer. Steal the lead.</p>
        <p className="max-w-[65ch] text-[15px] leading-relaxed text-[var(--brewpub-chalk-dim)]">
          Online 3D kart races with beer trucks: grab hops for turbo, shield with malt, spray your
          rivals and smash them with yeast. 2 to 8 drivers, human or bot, three laps, one winner.
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/lobby"
            className="rounded-lg bg-[var(--brewpub-amber)] px-8 py-3.5 text-lg font-bold uppercase tracking-wide text-[var(--brewpub-ground)] no-underline transition-transform hover:-translate-y-1"
            data-testid="cta-race"
          >
            Race now
          </Link>
          <a
            href="/profile"
            className="rounded-lg border border-[var(--brewpub-steel-dim)] px-6 py-3.5 text-lg text-[var(--brewpub-chalk)] no-underline hover:border-[var(--brewpub-amber)]"
          >
            My profile
          </a>
        </div>
      </section>

      <section className="grid w-full max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="flex flex-col items-center gap-1 rounded-xl border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-raise)] p-3">
          <img
            src="/sprites/powerup-lupulo.jpg"
            alt="Lúpulo"
            className="h-14 w-14 rounded-lg object-cover"
          />
          <span className="text-sm text-[var(--brewpub-chalk)]">Lúpulo · turbo</span>
        </div>
        <div className="flex flex-col items-center gap-1 rounded-xl border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-raise)] p-3">
          <img
            src="/sprites/powerup-malta.jpg"
            alt="Malta"
            className="h-14 w-14 rounded-lg object-cover"
          />
          <span className="text-sm text-[var(--brewpub-chalk)]">Malta · escudo</span>
        </div>
        <div className="flex flex-col items-center gap-1 rounded-xl border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-raise)] p-3">
          <img
            src="/sprites/powerup-agua.jpg"
            alt="Agua"
            className="h-14 w-14 rounded-lg object-cover"
          />
          <span className="text-sm text-[var(--brewpub-chalk)]">Agua · spray</span>
        </div>
        <div className="flex flex-col items-center gap-1 rounded-xl border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-raise)] p-3">
          <img
            src="/sprites/powerup-levadura.jpg"
            alt="Levadura"
            className="h-14 w-14 rounded-lg object-cover"
          />
          <span className="text-sm text-[var(--brewpub-chalk)]">Levadura · aplasta</span>
        </div>
      </section>

      <section className="flex flex-col items-center gap-2">
        <p className="text-sm text-[var(--brewpub-steel)]">
          Web app with 3D races — playable on phone and desktop.
        </p>
        <p className="chalk text-xl text-[var(--brewpub-steel)]">
          Built with Phaser + Waku + PocketBase
        </p>
      </section>
    </main>
  );
}

export const getConfig = async () => {
  return {
    render: "static",
  } as const;
};
