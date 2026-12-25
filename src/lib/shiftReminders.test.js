import { test } from "node:test";
import assert from "node:assert/strict";

import {
  buildShiftReminderNotification,
  dueReminders,
  romeParts
} from "./shiftReminders.js";

// Shift dates are stored as the Timestamp of Rome midnight on the shift
// day: 23:00 UTC the day before in winter (CET, UTC+1), 22:00 UTC in
// summer (CEST, UTC+2).
function shift(id, dateUtc, start, end) {
  return {
    id,
    employeeID: "emp1",
    date: new Date(dateUtc),
    start,
    end,
    department: "Bar",
    departments: ["Bar"]
  };
}

// 26 Dec 2026, 13:00-22:00 Rome.
const tomorrowShift = shift("s1", "2026-12-25T23:00:00Z", 780, 1320);

test("romeParts converts instants to Europe/Rome time", () => {
  // Winter: UTC+1. Summer: UTC+2.
  assert.equal(romeParts(new Date("2026-12-25T17:30:00Z")).hour, 18);
  assert.equal(romeParts(new Date("2026-07-01T16:30:00Z")).hour, 18);
});

test("evening reminder fires after 18:00 Rome for tomorrow's shift", () => {
  // 17:30 UTC = 18:30 Rome on 25 Dec.
  const due = dueReminders(
    [tomorrowShift],
    new Date("2026-12-25T17:30:00Z")
  );

  assert.equal(due.length, 1);
  assert.equal(due[0].type, "evening");
  assert.equal(due[0].reminderId, "s1_evening");
});

test("no evening reminder before 18:00 Rome", () => {
  // 16:30 UTC = 17:30 Rome.
  const due = dueReminders(
    [tomorrowShift],
    new Date("2026-12-25T16:30:00Z")
  );

  assert.deepEqual(due, []);
});

test("evening reminder uses Rome time in summer too (CEST)", () => {
  // 2 Jul 2026 shift; 16:30 UTC on 1 Jul = 18:30 Rome.
  const summerShift = shift("s2", "2026-07-01T22:00:00Z", 780, 1320);
  const due = dueReminders(
    [summerShift],
    new Date("2026-07-01T16:30:00Z")
  );

  assert.equal(due.length, 1);
  assert.equal(due[0].type, "evening");
});

test("soon reminder fires inside the 2-hour window", () => {
  // Shift today 26 Dec 13:00 Rome; 10:00 UTC = 11:00 Rome, exactly 2 h.
  const due = dueReminders(
    [tomorrowShift],
    new Date("2026-12-26T10:00:00Z")
  );

  assert.equal(due.length, 1);
  assert.equal(due[0].type, "soon");
  assert.equal(due[0].reminderId, "s1_soon");
});

test("no soon reminder more than 2 hours before start", () => {
  // 09:59 UTC = 10:59 Rome, 2 h 1 min before a 13:00 start, and the
  // shift is today so the evening window does not apply either.
  const due = dueReminders(
    [tomorrowShift],
    new Date("2026-12-26T09:59:00Z")
  );

  assert.deepEqual(due, []);
});

test("no reminder once the shift has started, even overnight", () => {
  // 12:30 UTC = 13:30 Rome, shift started at 13:00.
  assert.deepEqual(
    dueReminders([tomorrowShift], new Date("2026-12-26T12:30:00Z")),
    []
  );

  // Overnight 25 Dec 18:00 -> 26 Dec 02:00; checked 00:30 Rome 26 Dec.
  const overnight = shift("s3", "2026-12-24T23:00:00Z", 1080, 120);
  assert.deepEqual(
    dueReminders([overnight], new Date("2026-12-25T23:30:00Z")),
    []
  );
});

test("overnight shift gets evening and soon reminders before it starts", () => {
  // 26 Dec 18:00 -> 27 Dec 02:00.
  const overnight = shift("s4", "2026-12-25T23:00:00Z", 1080, 120);

  const evening = dueReminders(
    [overnight],
    new Date("2026-12-25T17:30:00Z") // 18:30 Rome, day before
  );
  assert.equal(evening[0].type, "evening");

  const soon = dueReminders(
    [overnight],
    new Date("2026-12-26T16:30:00Z") // 17:30 Rome, 30 min before
  );
  assert.equal(soon[0].type, "soon");
});

test("only the soon reminder fires when both windows match", () => {
  // Shift 26 Dec 00:30 Rome; checked 23:00 Rome on 25 Dec.
  const afterMidnight = shift("s5", "2026-12-25T23:00:00Z", 30, 360);
  const due = dueReminders(
    [afterMidnight],
    new Date("2026-12-25T22:00:00Z")
  );

  assert.equal(due.length, 1);
  assert.equal(due[0].type, "soon");
});

test("notification text is Italian with date, time, department", () => {
  const evening = buildShiftReminderNotification(tomorrowShift, "evening");
  assert.match(evening.title, /domani/);
  assert.match(evening.body, /26 dicembre/);
  assert.match(evening.body, /13:00–22:00/);
  assert.match(evening.body, /Bar/);

  const soon = buildShiftReminderNotification(tomorrowShift, "soon");
  assert.match(soon.body, /13:00–22:00/);
});
