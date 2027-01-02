/// <reference path="../pb_data/types.d.ts" />

/**
 * Server clock authority for pb-beer-race.
 *
 * - GET /api/race-time (authenticated) returns the PocketBase clock so clients
 *   can estimate their clock offset and schedule the shared race start.
 * - races.startAt is server-owned: the host's first announcement is sealed to
 *   server time (+ the countdown lead) and becomes immutable afterwards.
 * - race_states.finishTimeMs is server-owned: stamped when a racer flips
 *   finished = true (elapsed from the sealed startAt), immutable once finished.
 * - race_results.timeMs is derived from the sealed race_states.finishTimeMs.
 */

const RACE_START_LEAD_MS = 3500;

/** Authenticated clock endpoint for client/server clock alignment. */
routerAdd(
  "GET",
  "/api/race-time",
  (e) => {
    return e.json(200, { now: Date.now() });
  },
  $apis.requireAuth(),
);

/** Race creation: clients never set startAt; the host announces it later. */
onRecordCreateRequest((e) => {
  if (!e.hasSuperuserAuth() && e.record) {
    e.record.set("startAt", 0);
  }
  e.next();
}, "races");

/**
 * startAt is sealed on the server clock when the host announces the start;
 * once positive it is immutable (a crafted PATCH cannot move the race clock).
 */
onRecordUpdateRequest((e) => {
  if (e.hasSuperuserAuth() || !e.record) return e.next();
  const original = e.record.original();
  const originalStart = original.getFloat("startAt");
  if (originalStart > 0) {
    e.record.set("startAt", originalStart);
  } else if (e.record.getFloat("startAt") > 0) {
    e.record.set("startAt", Date.now() + RACE_START_LEAD_MS);
  } else {
    e.record.set("startAt", 0);
  }
  e.next();
}, "races");

/** race_states create: finish metadata is always server-owned. */
onRecordCreateRequest((e) => {
  if (!e.hasSuperuserAuth() && e.record) {
    e.record.set("finished", false);
    e.record.set("finishTimeMs", 0);
  }
  e.next();
}, "race_states");

/**
 * race_states update: stamp finishTimeMs with the server clock on the
 * racing -> finished transition; once finished the finish data is immutable.
 */
onRecordUpdateRequest((e) => {
  if (e.hasSuperuserAuth() || !e.record) return e.next();
  const original = e.record.original();
  if (original.getBool("finished")) {
    e.record.set("finished", true);
    e.record.set("finishTimeMs", original.getFloat("finishTimeMs"));
    e.record.set("position", original.getFloat("position"));
    e.record.set("lap", original.getFloat("lap"));
    return e.next();
  }
  if (e.record.getBool("finished")) {
    let startAt = 0;
    try {
      const race = e.app.findRecordById("races", e.record.getString("race"));
      startAt = race.getFloat("startAt");
    } catch {
      startAt = 0;
    }
    const elapsed = startAt > 0 ? Math.max(0, Date.now() - startAt) : 0;
    e.record.set("finishTimeMs", Math.round(elapsed));
  } else {
    e.record.set("finishTimeMs", 0);
  }
  e.next();
}, "race_states");

/** race_results.timeMs is derived from the server-sealed finish time. */
function sealResultTime(e) {
  if (!e.record) return;
  try {
    const state = e.app.findFirstRecordByFilter("race_states", "race = {:race} && user = {:user}", {
      race: e.record.getString("race"),
      user: e.record.getString("user"),
    });
    if (state && state.getBool("finished")) {
      e.record.set("timeMs", Math.round(state.getFloat("finishTimeMs")));
    }
  } catch {
    // No finished state row yet: keep the client value as fallback.
  }
}

onRecordCreateRequest((e) => {
  if (!e.hasSuperuserAuth()) sealResultTime(e);
  e.next();
}, "race_results");

onRecordUpdateRequest((e) => {
  if (!e.hasSuperuserAuth()) sealResultTime(e);
  e.next();
}, "race_results");
