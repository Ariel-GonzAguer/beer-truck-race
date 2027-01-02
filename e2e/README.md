# Browser E2E tests

The race-clock regression starts the real Waku app and two isolated Chromium clients. Playwright intercepts PocketBase with a small stateful mock, so the test needs no production credentials and makes no changes to production data.

The scenario reproduces finish times of **122.903 s** and **214.006 s** on two clients with deliberately skewed wall clocks. It checks the real results modal, cross-client standings, and persisted `race_results`. Client-supplied finish times are intentionally wrong so the test proves that the server-sealed `finishTimeMs` wins.

Realtime is unavailable in the mock. The test invokes the same `refreshFinalStandings()` reconciliation that a realtime finish event invokes; finish transitions themselves still run through the actual scene and mocked PocketBase hooks.

```sh
pnpm exec playwright install chromium
pnpm test:e2e
```

Playwright starts `pnpm dev --port 3000` with `VITE_POCKETBASE_URL=https://pb.e2e.test`. Traces and screenshots for failures stay in the ignored `test-results/` directory.
