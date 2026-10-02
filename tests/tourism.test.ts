import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  cities,
  interests,
  normalizeCity,
  recommend,
  safeExternalUrl,
  mapLink,
  type Attraction,
  pauseTourismForTask,
} from "../src/lib/tourism.ts";
import {
  emptySaved,
  readTourism,
  toggleFavorite,
  writeTourism,
  TOURISM_STORAGE_KEY,
} from "../src/lib/tourism-storage.ts";

const snapshot = JSON.parse(
  readFileSync(new URL("../src/data/tourism/snapshot.json", import.meta.url), "utf8"),
);
const data: Attraction[] = snapshot.attractions;

test("tourism pauses for required actions, safety recovery and result sync without deciding order completion", () => {
  for (const state of [
    "arrived",
    "waiting_action",
    "wrong_slot",
    "verifying_action",
    "result_pending",
    "recovery_required",
    "result_acked",
  ])
    assert.equal(pauseTourismForTask({ status: "in_progress", progress_state: state }), true);
  assert.equal(pauseTourismForTask({ status: "in_progress", cancel_requested_at: "now" }), true);
  assert.equal(pauseTourismForTask({ status: "in_progress", progress_state: "navigating" }), false);
  assert.equal(pauseTourismForTask({ status: "done", progress_state: "wrong_slot" }), false);
  assert.equal(pauseTourismForTask(null), false);
});

test("official snapshot has 24 unique, traceable records with evidence and valid coordinates", () => {
  assert.equal(snapshot.metadata.datasetId, "7777");
  assert.equal(data.length, 24);
  assert.equal(new Set(data.map((item) => item.id)).size, 24);
  for (const item of data) {
    assert.ok(item.id.startsWith("Attraction_"));
    assert.ok(item.description && item.summary && item.updatedAt);
    assert.ok(mapLink(item)?.startsWith("https://"));
    for (const tag of item.tags)
      assert.ok(
        item.description.includes(item.tagEvidence[tag]) ||
          item.name.includes(item.tagEvidence[tag]),
      );
  }
});

test("city aliases normalize without accepting unrelated cities", () => {
  for (const [input, expected] of [
    ["台北", "臺北市"],
    [" 台中市 ", "臺中市"],
    ["新北", "新北市"],
  ])
    assert.equal(normalizeCity(input), expected);
  assert.equal(normalizeCity("高雄"), null);
});

for (const city of cities)
  for (const interest of interests) {
    test(`${city} / ${interest}: exactly three reproducible true matches, no duplicates`, () => {
      assert.equal(data.filter((item) => item.city === city).length, 8);
      const result = recommend(data, city, interest);
      assert.equal(result.length, 3);
      assert.equal(new Set(result.map((item) => item.id)).size, 3);
      assert.ok(result.every((item) => item.city === city && item.tags.includes(interest)));
      assert.deepEqual(result, recommend(data, city.replace("臺", "台"), interest));
    });
  }

test("insufficient matches never pad with other cities/interests and deduplicate IDs", () => {
  const one = data[0];
  assert.deepEqual(
    recommend([one, one, ...data.filter((item) => item.city !== one.city)], one.city, "culture"),
    [one],
  );
  assert.deepEqual(recommend([one], one.city, "nature"), []);
  assert.deepEqual(recommend(data, "invalid", "culture"), []);
});

test("external links reject unsafe protocols, malformed URLs, credentials and invalid coordinates", () => {
  for (const url of [
    "javascript:alert(1)",
    "data:text/html,a",
    "//example.com",
    "bad",
    "https://user:pass@example.com",
  ])
    assert.equal(safeExternalUrl(url), null);
  assert.equal(safeExternalUrl("https://example.com"), "https://example.com/");
  assert.equal(mapLink({ ...data[0], latitude: null, mapUrls: [] }), null);
  assert.equal(mapLink({ ...data[0], latitude: NaN, mapUrls: [] }), null);
  assert.equal(mapLink({ ...data[0], longitude: 181, mapUrls: [] }), null);
  assert.equal(
    mapLink({ ...data[0], mapUrls: ["javascript:alert(1)", "https://example.com/map"] }),
    "https://example.com/map",
  );
});

test("favorites add/remove, persist, recover from corrupt/old/unknown data and denied storage", () => {
  let value: string | null = null;
  const storage = {
    getItem: (key: string) => {
      assert.equal(key, TOURISM_STORAGE_KEY);
      return value;
    },
    setItem: (_: string, next: string) => {
      value = next;
    },
  };
  const ids = data.map((item) => item.id);
  const saved = toggleFavorite(emptySaved(), ids[0]);
  assert.equal(writeTourism(storage, saved), true);
  assert.deepEqual(readTourism(storage, ids).saved, saved);
  assert.deepEqual(toggleFavorite(saved, ids[0]), emptySaved());
  for (const invalid of [
    "broken",
    "null",
    '{"version":0,"favorites":[]}',
    '{"version":1,"favorites":"bad"}',
  ]) {
    value = invalid;
    assert.equal(readTourism(storage, ids).warning, true);
    assert.deepEqual(readTourism(storage, ids).saved, emptySaved());
  }
  value = JSON.stringify({ version: 1, favorites: [ids[0], ids[0], "unknown", 1] });
  assert.deepEqual(readTourism(storage, ids).saved.favorites, [ids[0]]);
  const denied = {
    getItem: () => {
      throw new Error("denied");
    },
    setItem: () => {
      throw new Error("quota");
    },
  };
  assert.equal(readTourism(denied, ids).warning, true);
  assert.equal(writeTourism(denied, saved), false);
});
