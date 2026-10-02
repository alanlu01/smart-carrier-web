import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  shuffledIds,
  taipeiDate,
  currentEvents,
  upcomingEvents,
  pauseVenueContent,
  type VenueContent,
} from "../src/lib/venue-content.ts";

const venue: VenueContent = JSON.parse(
  readFileSync(new URL("../src/data/venue/palace.json", import.meta.url), "utf8"),
);

test("rotation visits every item before repeating and avoids a boundary duplicate", () => {
  const ids = venue.snippets.map((item) => item.id);
  const original = [...ids];
  for (const random of [() => 0, () => 0.99, Math.random]) {
    const first = shuffledIds(ids, random);
    assert.deepEqual([...first].sort(), [...ids].sort());
    const next = shuffledIds(ids, random, first.at(-1));
    assert.notEqual(next[0], first.at(-1));
  }
  assert.deepEqual(ids, original);
  assert.deepEqual(shuffledIds([]), []);
  assert.deepEqual(
    shuffledIds(["a", "a"], () => 0, "a"),
    ["a"],
  );
});

test("Taipei dates and inclusive exhibition boundaries exclude expired events", () => {
  assert.equal(taipeiDate(new Date("2026-10-02T16:00:00Z")), "2026-10-03");
  assert.equal(taipeiDate(new Date("2026-10-02T15:59:59Z")), "2026-10-02");
  const event = venue.events[0];
  assert.equal(currentEvents([event], event.startDate).length, 1);
  assert.equal(currentEvents([event], event.endDate).length, 1);
  assert.equal(currentEvents([event], "2026-12-28").length, 0);
  assert.equal(upcomingEvents([event], "2026-09-24").length, 1);
  assert.equal(upcomingEvents([event], event.startDate).length, 0);
  assert.equal(currentEvents(venue.events, "2030-01-01").length, 0);
});

test("required actions and pending results pause venue content without deciding completion", () => {
  for (const state of [
    "arrived",
    "waiting_action",
    "wrong_slot",
    "verifying_action",
    "result_pending",
    "recovery_required",
    "result_acked",
  ])
    assert.equal(pauseVenueContent({ status: "in_progress", progress_state: state }), true);
  assert.equal(pauseVenueContent({ status: "in_progress", cancel_requested_at: "now" }), true);
  assert.equal(pauseVenueContent({ status: "in_progress", progress_state: "navigating" }), false);
  assert.equal(pauseVenueContent({ status: "done", progress_state: "wrong_slot" }), false);
  assert.equal(pauseVenueContent(null), false);
});

test("default venue dataset has unique brief, attributed facts and valid official event dates", () => {
  assert.equal(new Set(venue.snippets.map((item) => item.id)).size, venue.snippets.length);
  assert.equal(venue.snippets.filter((item) => item.kind === "artifact").length, 3);
  assert.equal(venue.snippets.filter((item) => item.kind === "fact").length, 3);
  assert.equal(venue.rotationMs, 8000);
  for (const item of venue.snippets) {
    assert.equal(item.lines.length, 2);
    assert.ok(item.lines.every((line) => line.length < 45));
    assert.equal(new URL(item.sourceUrl).hostname, "digitalarchive.npm.gov.tw");
    assert.ok(item.attribution.includes("CC BY 4.0"));
    assert.ok(item.evidence.length > 0);
  }
  for (const event of venue.events) {
    assert.ok(event.startDate <= event.endDate);
    assert.equal(new URL(event.url).hostname, "www.npm.gov.tw");
  }
  const snapshot = JSON.parse(
    readFileSync(new URL("../src/data/tourism/snapshot.json", import.meta.url), "utf8"),
  );
  assert.ok(
    snapshot.attractions.some((item: { id: string }) => item.id === venue.profile?.attractionId),
  );
});
