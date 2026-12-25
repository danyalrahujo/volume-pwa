import { test } from "node:test";
import assert from "node:assert/strict";

import {
  findNextShift,
  isShiftInProgress,
  monthStats
} from "./nextShift.js";

function shift(id, employeeID, date, start, end) {
  return { id, employeeID, date, start, end, department: "Bar" };
}

// Friday 25 Dec 2026, 15:00 local time.
const now = new Date(2026, 11, 25, 15, 0);

test("findNextShift picks today's shift that has not ended yet", () => {
  const shifts = [
    shift("ended", "me", new Date(2026, 11, 25), 600, 840), // 10:00-14:00
    shift("today", "me", new Date(2026, 11, 25), 780, 1320), // 13:00-22:00
    shift("tomorrow", "me", new Date(2026, 11, 26), 780, 1320)
  ];

  assert.equal(findNextShift(shifts, "me", now).id, "today");
  assert.equal(isShiftInProgress(shifts[1], now), true);
});

test("findNextShift skips today's ended shift for a future one", () => {
  const shifts = [
    shift("ended", "me", new Date(2026, 11, 25), 600, 840),
    shift("tomorrow", "me", new Date(2026, 11, 26), 780, 1320)
  ];

  assert.equal(findNextShift(shifts, "me", now).id, "tomorrow");
});

test("findNextShift keeps an overnight shift running past midnight", () => {
  const afterMidnight = new Date(2026, 11, 26, 1, 0);
  const shifts = [
    // 24 Dec 18:00 -> 25 Dec 02:00, already over by 26 Dec 01:00.
    shift("old-overnight", "me", new Date(2026, 11, 24), 1080, 120),
    // 25 Dec 18:00 -> 26 Dec 02:00, still running.
    shift("overnight", "me", new Date(2026, 11, 25), 1080, 120),
    shift("later", "me", new Date(2026, 11, 26), 780, 1320)
  ];

  assert.equal(findNextShift(shifts, "me", afterMidnight).id, "overnight");
  assert.equal(isShiftInProgress(shifts[1], afterMidnight), true);
});

test("findNextShift ignores other employees and empty ids", () => {
  const shifts = [
    shift("other", "someone-else", new Date(2026, 11, 26), 780, 1320)
  ];

  assert.equal(findNextShift(shifts, "me", now), null);
  assert.equal(findNextShift(shifts, null, now), null);
  assert.equal(findNextShift([], "me", now), null);
});

test("monthStats counts done/total and worked hours this month only", () => {
  const shifts = [
    shift("a", "me", new Date(2026, 11, 1), 780, 1320), // done, 9 h
    shift("b", "me", new Date(2026, 11, 20), 1080, 120), // done overnight, 8 h
    shift("c", "me", new Date(2026, 11, 25), 780, 1320), // in progress
    shift("d", "me", new Date(2026, 11, 28), 780, 1140), // future
    shift("e", "me", new Date(2026, 10, 30), 780, 1320), // last month
    shift("f", "other", new Date(2026, 11, 10), 780, 1320)
  ];

  assert.deepEqual(monthStats(shifts, "me", now), {
    done: 2,
    total: 4,
    hoursMinutes: 17 * 60
  });
  assert.deepEqual(monthStats(shifts, null, now), {
    done: 0,
    total: 0,
    hoursMinutes: 0
  });
});
