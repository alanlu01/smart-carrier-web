import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  shuffledIds,
  taipeiDate,
  currentEvents,
  upcomingEvents,
  pauseVenueContent,
  filterVenueSnippets,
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
  assert.equal(venue.snippets.filter((item) => item.kind === "artifact").length, 30);
  assert.equal(venue.snippets.filter((item) => item.kind === "fact").length, 42);
  assert.equal(venue.rotationMs, 8000);
  for (const item of venue.snippets) {
    assert.equal(item.lines.length, 2);
    assert.ok(item.lines.every((line) => line.length < 45));
    assert.ok(
      ["digitalarchive.npm.gov.tw", "media.taiwan.net.tw"].includes(
        new URL(item.sourceUrl).hostname,
      ),
    );
    assert.ok(
      item.attribution.includes("CC BY 4.0") || item.attribution.includes("政府資料開放授權條款"),
    );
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

test("all summaries trace to selected official records and literal evidence", () => {
  const sources = JSON.parse(
    readFileSync(new URL("../src/data/venue/sources.json", import.meta.url), "utf8"),
  );
  const records = new Map<string, { description: string; url: string; provider: string }>(
    sources.records.map((record: { id: string }) => [record.id, record]),
  );
  const artifacts = venue.snippets.filter((item) => item.kind === "artifact");
  assert.equal(new Set(artifacts.map((item) => item.recordId)).size, 30);
  assert.equal(new Set(venue.snippets.map((item) => item.title)).size, venue.snippets.length);
  for (const item of venue.snippets) {
    const record = records.get(item.recordId!);
    assert.ok(record, item.id);
    assert.equal(record.url, item.sourceUrl);
    assert.equal(record.provider, item.provider);
    assert.ok(
      item.evidence.every((term) => record.description.includes(term)),
      item.id,
    );
  }
  const tourismFacts = venue.snippets.filter(
    (item) => item.datasetUrl === "https://data.gov.tw/dataset/7777",
  );
  assert.equal(tourismFacts.length, 12);
  assert.ok(tourismFacts.every((item) => item.recordId === venue.profile?.attractionId));
});

test("knowledge search covers titles, summaries and details and keeps categories distinct", () => {
  assert.equal(filterVenueSnippets(venue.snippets, "artifact", "  ").length, 30);
  assert.equal(filterVenueSnippets(venue.snippets, "fact", "").length, 42);
  assert.equal(filterVenueSnippets(venue.snippets, "artifact", "不存在xyz").length, 0);
  assert.ok(
    filterVenueSnippets(venue.snippets, "artifact", "  白菜  ").some(
      (item) => item.id === "jade-cabbage",
    ),
  );
  assert.ok(
    filterVenueSnippets(venue.snippets, "fact", "酸菜白肉鍋").some(
      (item) => item.id === "tourism-hotpot",
    ),
  );
  assert.ok(
    filterVenueSnippets(venue.snippets, "artifact", "蟈蟈").every(
      (item) => item.kind === "artifact",
    ),
  );
});

test("platform provenance covers five museum datasets and keeps Tourism Agency attribution distinct", () => {
  const registry = JSON.parse(
    readFileSync(new URL("../src/data/venue/datasets.json", import.meta.url), "utf8"),
  );
  const sources = JSON.parse(
    readFileSync(new URL("../src/data/venue/sources.json", import.meta.url), "utf8"),
  );
  const counts: Record<string, number> = {};
  for (const source of sources.records) {
    counts[source.datasetId] = (counts[source.datasetId] || 0) + 1;
    const dataset = registry.find((item: { id: string }) => item.id === source.datasetId);
    assert.ok(dataset, source.id);
    assert.equal(source.datasetUrl, `https://data.gov.tw/dataset/${dataset.id}`);
    assert.equal(source.datasetName, dataset.name);
    assert.equal(source.resourceUrl, dataset.resourceUrl);
    assert.equal(source.datasetProvider, dataset.provider);
    assert.equal(source.license, dataset.license);
  }
  assert.deepEqual(counts, {
    "169551": 9,
    "169459": 10,
    "169561": 5,
    "169562": 5,
    "169555": 1,
    "7777": 1,
  });
  for (const item of venue.snippets) {
    const dataset = registry.find((entry: { id: string }) => entry.id === item.datasetId);
    assert.ok(dataset, item.id);
    assert.equal(item.datasetUrl, dataset.url);
    assert.equal(item.datasetProvider, dataset.provider);
    assert.equal(item.datasetName, dataset.name);
    assert.equal(item.resourceUrl, dataset.resourceUrl);
    assert.ok(item.attribution.includes(dataset.license));
    assert.equal(
      item.datasetProvider === "交通部觀光署",
      item.recordId === venue.profile?.attractionId,
    );
  }
});
