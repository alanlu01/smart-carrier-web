import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { awardBadge, quizzes, readBadges, writeBadges } from "../src/lib/tourism-badges.ts";

const snapshot = JSON.parse(
  readFileSync(new URL("../src/data/tourism/snapshot.json", import.meta.url), "utf8"),
);

test("three quiz answers and explanations are supported by selected official records", () => {
  assert.equal(quizzes.length, 3);
  assert.equal(new Set(quizzes.map((quiz) => quiz.city)).size, 3);
  for (const quiz of quizzes) {
    const source = snapshot.attractions.find(
      (item: { id: string }) => item.id === quiz.attractionId,
    );
    assert.equal(source.city, quiz.city);
    assert.ok(source.description.includes(quiz.evidence));
    assert.ok(source.description.includes(quiz.options[quiz.answer]));
    assert.equal(quiz.options.length, 3);
  }
});

test("incorrect answers do not award; correct answers award once and complete all cities", () => {
  let badges: (typeof quizzes)[number]["city"][] = [];
  for (const quiz of quizzes) {
    assert.deepEqual(awardBadge(badges, quiz.city, -1), badges);
    assert.deepEqual(awardBadge(badges, quiz.city, (quiz.answer + 1) % 3), badges);
    badges = awardBadge(badges, quiz.city, quiz.answer);
    assert.deepEqual(awardBadge(badges, quiz.city, quiz.answer), badges);
  }
  assert.equal(badges.length, 3);
});

test("badges persist, reset, filter unknown/duplicate IDs and degrade under denied storage", () => {
  let value: string | null = null;
  const storage = {
    getItem: () => value,
    setItem: (_: string, next: string) => {
      value = next;
    },
  };
  const badges = [quizzes[0].city];
  assert.equal(writeBadges(storage, badges), true);
  assert.deepEqual(readBadges(storage).badges, badges);
  assert.equal(writeBadges(storage, []), true);
  assert.deepEqual(readBadges(storage).badges, []);
  for (const raw of [
    "broken",
    "null",
    '{"version":0,"badges":[]}',
    '{"version":1,"badges":false}',
  ]) {
    value = raw;
    assert.deepEqual(readBadges(storage), { badges: [], warning: true });
  }
  value = JSON.stringify({ version: 1, badges: [...badges, ...badges, "GPS visit", 1] });
  assert.deepEqual(readBadges(storage), { badges, warning: true });
  const denied = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
  };
  assert.deepEqual(readBadges(denied), { badges: [], warning: true });
  assert.equal(writeBadges(denied, badges), false);
});
