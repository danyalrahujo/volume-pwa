export function sameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function startOfDay(date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

export function minutesToTime(minutes) {
  const normalized = ((minutes % 1440) + 1440) % 1440;
  const hour = Math.floor(normalized / 60);
  const minute = normalized % 60;

  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function durationMinutes(start, end) {
  const difference = end - start;
  return difference > 0 ? difference : difference + 1440;
}

export function formatHours(minutes) {
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  if (remaining === 0) {
    return `${hours} h`;
  }

  return `${hours} h ${remaining} min`;
}

export function durationText(start, end) {
  return formatHours(durationMinutes(start, end));
}

export function formatDateInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Absolute [start, end) interval for a shift, in minutes.
 * Overnight shifts (end <= start) finish on the following day.
 */
export function shiftInterval(shift) {
  const dayStart = startOfDay(shift.date).getTime() / 60000;
  const start = dayStart + shift.start;
  return {
    start,
    end: start + durationMinutes(shift.start, shift.end),
  };
}

export function shiftsOverlap(first, second) {
  const a = shiftInterval(first);
  const b = shiftInterval(second);
  return a.start < b.end && b.start < a.end;
}
