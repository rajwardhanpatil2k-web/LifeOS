import assert from "node:assert/strict";
import test from "node:test";
import { currentWeekday, formatClock, nextAlarmAt, weekdayAtNextAlarm } from "./daySheet.js";

test("before the sheet time the list is still the previous weekday", () => {
  const mondayHalfPastMidnight = new Date(2026, 10, 30, 0, 30, 0);
  assert.equal(currentWeekday(mondayHalfPastMidnight, "01:00"), 0);
});

test("at the sheet time the list becomes the new weekday", () => {
  const mondayOne = new Date(2026, 10, 30, 1, 0, 0);
  assert.equal(currentWeekday(mondayOne, "01:00"), 1);
});

test("a later sheet time keeps the same weekday until that clock", () => {
  const mondayMorning = new Date(2026, 10, 30, 6, 15, 0);
  assert.equal(currentWeekday(mondayMorning, "07:00"), 0);
  assert.equal(currentWeekday(new Date(2026, 10, 30, 7, 0, 0), "07:00"), 1);
});

test("the sheet clock and the alarm clock stay independent", () => {
  const mondayAfternoon = new Date(2026, 10, 30, 17, 35, 0);
  assert.equal(currentWeekday(mondayAfternoon, "01:00"), 1);
  assert.equal(nextAlarmAt(mondayAfternoon, "17:40") > mondayAfternoon.getTime(), true);
  assert.equal(weekdayAtNextAlarm(new Date(2026, 10, 30, 15, 0, 0), "01:00"), 2);
  assert.equal(formatClock("01:00"), "1:00 AM");
});
