import type { BrowserContext, Page, Route } from "@playwright/test";

const API_ORIGIN = "https://pb.e2e.test";
const RACE_ID = "race_e2e";

type UserId = "u1" | "u2";

interface RaceStateRecord {
  id: string;
  race: string;
  user: UserId;
  x: number;
  z: number;
  heading: number;
  speed: number;
  lap: number;
  checkpointIndex: number;
  position: number;
  finished: boolean;
  finishTimeMs: number;
  vehicleId: string;
  updated: string;
}

interface RaceResultRecord {
  id: string;
  race: string;
  user: UserId;
  position: number;
  timeMs: number;
  created: string;
  updated: string;
}

const USERS: Record<UserId, { id: UserId; name: string; email: string }> = {
  u1: { id: "u1", name: "Ariel", email: "ariel@e2e.test" },
  u2: { id: "u2", name: "Gonza", email: "gonza@e2e.test" },
};

const isoNow = () => new Date().toISOString();

function list(items: unknown[], perPage = 50) {
  return { page: 1, perPage, totalItems: items.length, totalPages: 1, items };
}

async function json(route: Route, body: unknown, status = 200) {
  await route.fulfill({
    status,
    contentType: "application/json",
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Authorization,Content-Type",
      "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
    },
    body: JSON.stringify(body),
  });
}

/**
 * Minimal stateful PocketBase stand-in for this regression. Its update path
 * mirrors race-clock.pb.js: finishTimeMs is server-owned and race_results
 * inherits that value instead of trusting the browser's totalTimeMs.
 */
export class MockPocketBase {
  readonly startAt: number;
  readonly finishTimes: Record<UserId, number>;
  readonly states: Map<UserId, RaceStateRecord>;
  readonly results = new Map<UserId, RaceResultRecord>();
  private readonly stats = new Map<UserId, Record<string, unknown>>();

  constructor(startAt: number, finishTimes: Record<UserId, number>) {
    this.startAt = startAt;
    this.finishTimes = finishTimes;
    this.states = new Map(
      (Object.keys(USERS) as UserId[]).map((user, index) => [
        user,
        {
          id: `state_${user}`,
          race: RACE_ID,
          user,
          x: 0,
          z: index * 5,
          heading: 0,
          speed: 0,
          lap: 1,
          checkpointIndex: 0,
          position: index + 1,
          finished: false,
          finishTimeMs: 0,
          vehicleId: "truck",
          updated: isoNow(),
        },
      ]),
    );
  }

  /** Installs isolated auth, a deliberately skewed clock, and API routes. */
  async attach(context: BrowserContext, page: Page, user: UserId, localNow: number) {
    const authRecord = {
      ...USERS[user],
      vehicleId: "truck",
      created: isoNow(),
      updated: isoNow(),
    };
    await context.addInitScript(
      ({ token, record, now }) => {
        localStorage.setItem("pocketbase_auth", JSON.stringify({ token, record }));
        Date.now = () => now;
      },
      { token: `e2e-token-${user}`, record: authRecord, now: localNow },
    );
    await page.route(`${API_ORIGIN}/**`, (route) => this.handle(route));
  }

  private async handle(route: Route) {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();

    if (method === "OPTIONS") return json(route, {}, 204);
    // Realtime is deliberately unavailable: the test explicitly calls the
    // same server refresh used by production after a realtime finish event.
    if (path === "/api/realtime") return route.abort("failed");
    if (path === "/api/race-time") return json(route, { now: this.startAt - 3_500 });

    if (path === `/api/collections/races/records/${RACE_ID}` && method === "GET") {
      return json(route, {
        id: RACE_ID,
        room: "room_e2e",
        trackId: "grand-circuit",
        status: "running",
        botSeed: 42,
        botCount: 0,
        startAt: this.startAt,
        created: isoNow(),
        updated: isoNow(),
      });
    }

    if (path === "/api/collections/race_states/records" && method === "GET") {
      const filter = url.searchParams.get("filter") ?? "";
      const user = (Object.keys(USERS) as UserId[]).find((id) => filter.includes(`user = '${id}'`));
      const items = [...this.states.values()].filter((state) => !user || state.user === user);
      return json(route, list(items, Number(url.searchParams.get("perPage") ?? 50)));
    }

    const stateMatch = path.match(/^\/api\/collections\/race_states\/records\/(state_u[12])$/);
    if (stateMatch && method === "PATCH") {
      const user = stateMatch[1]!.slice(-2) as UserId;
      const current = this.states.get(user)!;
      const patch = request.postDataJSON() as Partial<RaceStateRecord>;
      // This is the important server-hook behavior under test: ignore the
      // client-supplied finishTimeMs and replace it with the sealed time.
      const finishTimeMs = patch.finished ? this.finishTimes[user] : 0;
      const updated = { ...current, ...patch, finishTimeMs, updated: isoNow() };
      this.states.set(user, updated);
      return json(route, updated);
    }

    if (path === "/api/collections/race_results/records" && method === "POST") {
      const body = request.postDataJSON() as { user: UserId; position: number; timeMs: number };
      const finished = this.states.get(body.user)!;
      const result: RaceResultRecord = {
        id: `result_${body.user}`,
        race: RACE_ID,
        user: body.user,
        position: body.position,
        timeMs: finished.finishTimeMs,
        created: isoNow(),
        updated: isoNow(),
      };
      this.results.set(body.user, result);
      return json(route, result);
    }

    const resultMatch = path.match(/^\/api\/collections\/race_results\/records\/result_(u[12])$/);
    if (resultMatch && method === "PATCH") {
      const user = resultMatch[1]! as UserId;
      const result = { ...this.results.get(user)!, ...request.postDataJSON(), updated: isoNow() };
      this.results.set(user, result);
      return json(route, result);
    }

    if (path === "/api/collections/race_results/records" && method === "GET") {
      return json(route, list([...this.results.values()]));
    }

    if (path === "/api/collections/player_stats/records" && method === "GET") {
      const filter = url.searchParams.get("filter") ?? "";
      const user = (Object.keys(USERS) as UserId[]).find((id) =>
        filter.includes(`user = '${id}'`),
      )!;
      if (!this.stats.has(user)) {
        this.stats.set(user, {
          id: `stats_${user}`,
          user,
          races: 0,
          wins: 0,
          podiums: 0,
          bestTimeMs: 0,
        });
      }
      return json(route, list([this.stats.get(user)], 1));
    }

    const statsMatch = path.match(/^\/api\/collections\/player_stats\/records\/stats_(u[12])$/);
    if (statsMatch && method === "PATCH") {
      const user = statsMatch[1]! as UserId;
      const stats = { ...this.stats.get(user), ...request.postDataJSON() };
      this.stats.set(user, stats);
      return json(route, stats);
    }

    const nameMatch = path.match(/^\/api\/collections\/player_names\/records\/(u[12])$/);
    if (nameMatch && method === "GET") {
      const user = USERS[nameMatch[1]! as UserId];
      return json(route, { id: user.id, name: user.name });
    }

    return json(route, { message: `Unhandled mock request: ${method} ${path}`, status: 500 }, 500);
  }
}
