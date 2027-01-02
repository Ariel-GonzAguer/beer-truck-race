import { expect, test, type Page } from "@playwright/test";

import { MockPocketBase } from "./support/mock-pocketbase";

const SERVER_NOW = 1_800_000_000_000;
const START_AT = SERVER_NOW + 3_500;
const WINNER_TIME = 122_903;
const SECOND_TIME = 214_006;

interface RaceSceneHandle {
  raceStartAt: number;
  myFinishTimeMs: number | null;
  lapTracker: { lap: number; checkpointIndex: number; finished: boolean };
  buildRank: () => unknown;
  finishRace: (rank: unknown) => void;
  syncStatesFromServer: () => Promise<void>;
  refreshFinalStandings: () => Promise<void>;
}

declare global {
  interface Window {
    __raceScene?: RaceSceneHandle;
  }
}

function sceneHandle(page: Page) {
  return page.waitForFunction((startAt) => window.__raceScene?.raceStartAt === startAt, START_AT, {
    timeout: 30_000,
  });
}

async function refreshStandings(page: Page) {
  await page.evaluate(async () => {
    // This is the production reconciliation path invoked after a realtime
    // finish. Realtime is mocked out, so the E2E triggers that same refresh.
    await window.__raceScene!.refreshFinalStandings();
  });
}

async function finishHuman(page: Page, timeMs: number) {
  await page.evaluate((finishTimeMs) => {
    const scene = window.__raceScene!;
    // Place the real scene at its finish transition without relying on
    // keyboard timing or a GPU-dependent three-lap drive. finishRace still
    // executes the actual persistence, server reconciliation and results UI.
    scene.lapTracker = { lap: 3, checkpointIndex: 3, finished: true };
    scene.myFinishTimeMs = finishTimeMs;
    scene.finishRace(scene.buildRank());
  }, timeMs);
}

test("two clock-skewed clients see the same server-sealed times and final podium", async ({
  browser,
}) => {
  const backend = new MockPocketBase(START_AT, { u1: WINNER_TIME, u2: SECOND_TIME });
  const contextA = await browser.newContext({ baseURL: "http://localhost:3000" });
  const contextB = await browser.newContext({ baseURL: "http://localhost:3000" });
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();
  const browserErrors: string[] = [];
  for (const page of [pageA, pageB]) {
    page.on("pageerror", (error) => browserErrors.push(error.message));
  }

  try {
    // Neither wall clock agrees with the server. syncServerClock must correct
    // both before RaceBody decides countdown vs. late-join spectator mode.
    await backend.attach(contextA, pageA, "u1", SERVER_NOW - 120_000);
    await backend.attach(contextB, pageB, "u2", SERVER_NOW + 240_000);

    await Promise.all([pageA.goto("/race/race_e2e"), pageB.goto("/race/race_e2e")]);
    await Promise.all([sceneHandle(pageA), sceneHandle(pageB)]);
    await Promise.all([
      pageA.evaluate(() => window.__raceScene!.syncStatesFromServer()),
      pageB.evaluate(() => window.__raceScene!.syncStatesFromServer()),
    ]);

    // Reproduce the observed race: u1 finishes in 122.903 s; u2 takes
    // 214.006 s. The client guesses are intentionally wrong: the mock PB hook
    // must replace them with the server-sealed values in UI and persistence.
    await finishHuman(pageA, 5_000);
    await expect.poll(() => backend.results.get("u1")?.timeMs).toBe(WINNER_TIME);
    await expect(pageA.getByTestId("result-time")).toContainText("122.90s");

    await finishHuman(pageB, 6_000);
    await expect.poll(() => backend.results.get("u2")?.timeMs).toBe(SECOND_TIME);
    await expect(pageB.getByTestId("result-time")).toContainText("214.01s");

    await Promise.all([refreshStandings(pageA), refreshStandings(pageB)]);

    const podiumA = pageA.getByTestId("result-podium").locator("li");
    const podiumB = pageB.getByTestId("result-podium").locator("li");
    await expect(podiumA).toHaveCount(2);
    await expect(podiumB).toHaveCount(2);

    // Both browsers agree on the winner and on both absolute finish times.
    for (const podium of [podiumA, podiumB]) {
      await expect(podium.nth(0)).toContainText("122.90s");
      await expect(podium.nth(1)).toContainText("214.01s");
    }
    await expect(podiumA.nth(0)).toContainText("You");
    await expect(podiumA.nth(1)).toContainText("Gonza");
    await expect(podiumB.nth(0)).toContainText("Ariel");
    await expect(podiumB.nth(1)).toContainText("You");

    // The durable records agree with what both users see; neither result
    // contains elapsed time from the other browser's local clock.
    expect(
      [...backend.results.values()].map(({ user, position, timeMs }) => ({
        user,
        position,
        timeMs,
      })),
    ).toEqual([
      { user: "u1", position: 1, timeMs: WINNER_TIME },
      { user: "u2", position: 2, timeMs: SECOND_TIME },
    ]);
    expect(browserErrors).toEqual([]);
  } finally {
    await Promise.all([contextA.close(), contextB.close()]);
  }
});
