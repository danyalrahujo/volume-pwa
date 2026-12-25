import { durationMinutes, minutesToTime } from "./time.js";

/**
 * Pure decision logic for per-employee shift reminder push notifications.
 *
 * Shifts store `date` as a Timestamp for the shift's calendar day plus
 * `start`/`end` in minutes from midnight. All reminder windows are in
 * Europe/Rome local time, whatever timezone the cron runner uses.
 *
 * Trick: convert both "now" and each shift start to Rome wall-clock time
 * and compare them as if they were UTC timestamps. Wall-clock comparison
 * is exactly what the windows mean ("after 18:00", "2 hours before the
 * 13:00 start"), and it stays correct across DST changes for the shift
 * times themselves.
 */

export const REMINDER_TIME_ZONE = "Europe/Rome";
export const EVENING_REMINDER_HOUR = 18;
export const SOON_REMINDER_WINDOW_MINUTES = 120;

const romeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: REMINDER_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23"
});

/** Rome calendar/clock parts for an instant. */
export function romeParts(date) {
  const parts = {};
  for (const part of romeFormatter.formatToParts(date)) {
    if (part.type !== "literal") {
      parts[part.type] = Number(part.value);
    }
  }
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour % 24,
    minute: parts.minute,
    second: parts.second
  };
}

/** Milliseconds of the Rome wall-clock time, treated as UTC. */
export function romeWallClockMs(date) {
  const { year, month, day, hour, minute, second } = romeParts(date);
  return Date.UTC(year, month - 1, day, hour, minute, second);
}

function toDate(value) {
  if (value instanceof Date) {
    return value;
  }
  if (value && typeof value.toDate === "function") {
    return value.toDate();
  }
  return new Date(value);
}

/**
 * Rome wall-clock start of a shift, as UTC-treated milliseconds.
 * The stored Timestamp's Rome calendar day is the shift day.
 */
export function shiftStartWallMs(shift) {
  const { year, month, day } = romeParts(toDate(shift.date));
  return Date.UTC(year, month - 1, day) + shift.start * 60000;
}

export function shiftEndWallMs(shift) {
  return (
    shiftStartWallMs(shift) +
    durationMinutes(shift.start, shift.end) * 60000
  );
}

export function reminderId(shiftId, type) {
  return `${shiftId}_${type}`;
}

/**
 * Which reminders are due at `now` for the given shifts.
 *
 * - "evening": shift is tomorrow (Rome) and it is at/after 18:00 Rome.
 * - "soon": shift starts within the next 2 hours and has not started.
 *
 * A shift already started (including overnight) gets nothing. When both
 * windows match (e.g. a 00:30 start seen at 23:00), only "soon" is due,
 * so nobody gets two pushes minutes apart.
 *
 * Returns [{ shift, type, reminderId }] sorted by shift start.
 */
export function dueReminders(shifts, now = new Date()) {
  const nowWallMs = romeWallClockMs(now);
  const { year, month, day, hour } = romeParts(now);
  const tomorrowWallMs = Date.UTC(year, month - 1, day + 1);
  const dayAfterTomorrowWallMs = Date.UTC(year, month - 1, day + 2);

  const due = [];

  for (const shift of shifts) {
    const startWallMs = shiftStartWallMs(shift);
    const minutesUntilStart = (startWallMs - nowWallMs) / 60000;

    if (minutesUntilStart <= 0) {
      continue;
    }

    if (minutesUntilStart <= SOON_REMINDER_WINDOW_MINUTES) {
      due.push({ shift, type: "soon", startWallMs });
      continue;
    }

    const startsTomorrow =
      startWallMs >= tomorrowWallMs && startWallMs < dayAfterTomorrowWallMs;

    if (startsTomorrow && hour >= EVENING_REMINDER_HOUR) {
      due.push({ shift, type: "evening", startWallMs });
    }
  }

  return due
    .sort((a, b) => a.startWallMs - b.startWallMs)
    .map(({ shift, type }) => ({
      shift,
      type,
      reminderId: reminderId(shift.id, type)
    }));
}

function shiftDepartmentsText(shift) {
  const departments =
    Array.isArray(shift.departments) && shift.departments.length > 0
      ? shift.departments
      : [shift.department].filter(Boolean);
  return departments.join(", ");
}

function shiftDateTextIt(shift) {
  const { year, month, day } = romeParts(toDate(shift.date));
  // Format the Rome calendar day as UTC so the runner timezone cannot
  // shift it to the neighbouring day.
  return new Intl.DateTimeFormat("it-IT", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long"
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

/** Italian push text (the app's default language). */
export function buildShiftReminderNotification(shift, type) {
  const dateText = shiftDateTextIt(shift);
  const timeText = `${minutesToTime(shift.start)}–${minutesToTime(shift.end)}`;
  const departmentText = shiftDepartmentsText(shift);
  const details = departmentText
    ? `${dateText}, ${timeText} · ${departmentText}`
    : `${dateText}, ${timeText}`;

  if (type === "soon") {
    return {
      title: "Il tuo turno sta per iniziare",
      body: `Turno in arrivo: ${details}.`
    };
  }

  return {
    title: "Promemoria turno di domani",
    body: `Domani hai un turno: ${details}.`
  };
}
