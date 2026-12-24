import assert from "node:assert/strict";
import test from "node:test";

import {
  durationMinutes,
  durationText,
  formatDateInput,
  minutesToTime,
  sameDay,
  shiftsOverlap,
} from "./time.js";

test("minutesToTime formats and wraps minutes", () => {
  assert.equal(minutesToTime(0), "00:00");
  assert.equal(minutesToTime(780), "13:00");
  assert.equal(minutesToTime(1440), "00:00");
});

test("durationMinutes handles overnight shifts", () => {
  assert.equal(durationMinutes(540, 1020), 480);
  assert.equal(durationMinutes(1320, 120), 240);
  assert.equal(durationText(1320, 150), "4 h 30 min");
});

test("sameDay and formatDateInput use local calendar dates", () => {
  const date = new Date(2026, 11, 22, 23, 30);
  assert.equal(sameDay(date, new Date(2026, 11, 22, 1, 0)), true);
  assert.equal(sameDay(date, new Date(2026, 11, 23, 1, 0)), false);
  assert.equal(formatDateInput(date), "2026-12-22");
});

test("shiftsOverlap detects same-day overlaps but allows touching shifts", () => {
  const date = new Date(2026, 11, 22);
  assert.equal(
    shiftsOverlap(
      { date, start: 540, end: 1020 },
      { date, start: 960, end: 1200 },
    ),
    true,
  );
  assert.equal(
    shiftsOverlap(
      { date, start: 540, end: 1020 },
      { date, start: 1020, end: 1200 },
    ),
    false,
  );
});

test("shiftsOverlap detects an overnight shift overlapping the next morning", () => {
  assert.equal(
    shiftsOverlap(
      { date: new Date(2026, 11, 22), start: 1320, end: 120 },
      { date: new Date(2026, 11, 23), start: 60, end: 300 },
    ),
    true,
  );
  assert.equal(
    shiftsOverlap(
      { date: new Date(2026, 11, 22), start: 1320, end: 120 },
      { date: new Date(2026, 11, 23), start: 120, end: 300 },
    ),
    false,
  );
});
