import assert from "node:assert/strict";
import test from "node:test";
import { lifeDate, weekKeys, weekdayIndex } from "./daySheet.js";

test("before 1 AM the sheet is still the previous day", () => {
  const mondayHalfPastMidnight = new Date(2026, 10, 30, 0, 30, 0);
  assert.equal(lifeDate(mondayHalfPastMidnight), "2026-11-29");
  assert.equal(weekdayIndex("2026-11-29"), 0);
});

test("at 1 AM the sheet becomes the new day", () => {
  const mondayOne = new Date(2026, 10, 30, 1, 0, 0);
  assert.equal(lifeDate(mondayOne), "2026-11-30");
  assert.equal(weekdayIndex("2026-11-30"), 1);
});

test("the week strip runs Sunday through Saturday around that day", () => {
  assert.deepEqual(weekKeys("2026-11-30"), [
    "2026-11-29",
    "2026-11-30",
    "2026-12-01",
    "2026-12-02",
    "2026-12-03",
    "2026-12-04",
    "2026-12-05",
  ]);
});
