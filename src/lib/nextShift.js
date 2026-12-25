import { durationMinutes, shiftInterval } from "./time.js";

/**
 * Pure helpers for the signed-in employee's next-shift card.
 * Shifts use the app shape: { id, employeeID, date: Date, start, end }
 * with start/end in minutes from midnight (end <= start = overnight).
 */

export function shiftStartDate(shift) {
  return new Date(shiftInterval(shift).start * 60000);
}

export function shiftEndDate(shift) {
  return new Date(shiftInterval(shift).end * 60000);
}

export function isShiftInProgress(shift, now = new Date()) {
  const { start, end } = shiftInterval(shift);
  const nowMinutes = now.getTime() / 60000;
  return start <= nowMinutes && nowMinutes < end;
}

/**
 * The next shift for an employee: a shift still in progress counts
 * (including an overnight shift that started yesterday), otherwise the
 * earliest future shift. Shifts that already ended are skipped.
 */
export function findNextShift(shifts, employeeId, now = new Date()) {
  if (!employeeId) {
    return null;
  }

  const nowMinutes = now.getTime() / 60000;
  let next = null;
  let nextStart = Infinity;

  for (const shift of shifts) {
    if (shift.employeeID !== employeeId) {
      continue;
    }
    const { start, end } = shiftInterval(shift);
    if (end <= nowMinutes) {
      continue;
    }
    if (start < nextStart) {
      next = shift;
      nextStart = start;
    }
  }

  return next;
}

/**
 * This month's stats for an employee, by shift start date:
 * done = shifts already finished, total = all shifts in the month,
 * hoursMinutes = worked duration of the finished shifts.
 */
export function monthStats(shifts, employeeId, now = new Date()) {
  const stats = { done: 0, total: 0, hoursMinutes: 0 };
  if (!employeeId) {
    return stats;
  }

  const nowMinutes = now.getTime() / 60000;

  for (const shift of shifts) {
    if (shift.employeeID !== employeeId) {
      continue;
    }
    const date = shift.date;
    if (
      date.getFullYear() !== now.getFullYear() ||
      date.getMonth() !== now.getMonth()
    ) {
      continue;
    }

    stats.total += 1;

    if (shiftInterval(shift).end <= nowMinutes) {
      stats.done += 1;
      stats.hoursMinutes += durationMinutes(shift.start, shift.end);
    }
  }

  return stats;
}
