import {
  durationMinutes,
  shiftInterval,
  shiftsOverlap,
  startOfDay
} from "./time.js";

const MAX_SHIFT_MINUTES = 16 * 60;

export function shiftStartMs(shift) {
  return shiftInterval(shift).start * 60000;
}

export function shiftEndMs(shift) {
  return shiftInterval(shift).end * 60000;
}

/**
 * A shift can only be requested/changed via employee requests if it has not
 * started yet (future days, or later today on the same day). Past shifts and
 * same-day shifts that have already started or ended are locked.
 */
export function isShiftUpcoming(shift, now = new Date()) {
  if (!shift || !(shift.date instanceof Date) || Number.isNaN(shift.date.getTime())) {
    return false;
  }
  if (!Number.isFinite(Number(shift.start)) || !Number.isFinite(Number(shift.end))) {
    return false;
  }
  return shiftStartMs(shift) > now.getTime();
}

export function isProposedTimeUpcoming(shiftDate, proposedStart, now = new Date()) {
  if (!(shiftDate instanceof Date) || Number.isNaN(shiftDate.getTime())) {
    return false;
  }
  const cleanStart = Number(proposedStart);
  if (!Number.isInteger(cleanStart) || cleanStart < 0 || cleanStart >= 1440) {
    return false;
  }
  const proposedStartMs =
    startOfDay(shiftDate).getTime() + cleanStart * 60000;
  return proposedStartMs > now.getTime();
}

export function getEligibleShiftsForEmployee(shifts, employeeId, now = new Date()) {
  if (!employeeId) {
    return [];
  }
  return shifts
    .filter(
      (shift) =>
        shift.employeeID === employeeId && isShiftUpcoming(shift, now)
    )
    .sort((a, b) => shiftStartMs(a) - shiftStartMs(b));
}

export function getEligibleSwapShifts(
  shifts,
  swapEmployeeId,
  excludeShiftId,
  now = new Date()
) {
  if (!swapEmployeeId) {
    return [];
  }
  return shifts
    .filter(
      (shift) =>
        shift.employeeID === swapEmployeeId &&
        shift.id !== excludeShiftId &&
        isShiftUpcoming(shift, now)
    )
    .sort((a, b) => shiftStartMs(a) - shiftStartMs(b));
}

/**
 * Normalizes a shift document before writing to Firestore so updates always
 * satisfy `validShift()` in firestore.rules (including legacy shift docs that
 * may be missing the `departments` array).
 */
export function normalizeShiftForWrite(shift, overrides = {}) {
  const merged = { ...shift, ...overrides };
  const rawDepartments = Array.isArray(merged.departments)
    ? merged.departments
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter(Boolean)
    : [];
  const fallbackDepartment =
    typeof merged.department === "string" && merged.department.trim()
      ? merged.department.trim()
      : "Bar";
  const departments = (
    rawDepartments.length > 0 ? rawDepartments : [fallbackDepartment]
  ).slice(0, 10);

  return {
    employeeID: String(merged.employeeID || ""),
    date: startOfDay(merged.date instanceof Date ? merged.date : new Date()),
    start: Math.round(Number(merged.start)),
    end: Math.round(Number(merged.end)),
    department: departments[0],
    departments
  };
}

export function validateDayOffApproval({
  shift,
  requesterEmployeeId,
  now = new Date()
}) {
  if (!shift) {
    return { ok: false, code: "shift_not_found" };
  }
  if (requesterEmployeeId && shift.employeeID !== requesterEmployeeId) {
    return { ok: false, code: "ownership_changed" };
  }
  if (!isShiftUpcoming(shift, now)) {
    return { ok: false, code: "shift_started_or_past" };
  }
  return { ok: true };
}

export function validateShiftChangeProposal({
  shift,
  requesterEmployeeId = null,
  proposedStart,
  proposedEnd,
  allShifts,
  now = new Date()
}) {
  if (!shift) {
    return { ok: false, code: "shift_not_found" };
  }
  if (requesterEmployeeId && shift.employeeID !== requesterEmployeeId) {
    return { ok: false, code: "ownership_changed" };
  }
  if (!isShiftUpcoming(shift, now)) {
    return { ok: false, code: "shift_started_or_past" };
  }

  const start = Number(proposedStart);
  const end = Number(proposedEnd);
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    start >= 1440 ||
    end < 0 ||
    end >= 1440 ||
    start === end
  ) {
    return { ok: false, code: "invalid_time" };
  }

  if (start === shift.start && end === shift.end) {
    return { ok: false, code: "no_change" };
  }

  if (durationMinutes(start, end) > MAX_SHIFT_MINUTES) {
    return { ok: false, code: "too_long" };
  }

  if (!isProposedTimeUpcoming(shift.date, start, now)) {
    return { ok: false, code: "proposed_time_past" };
  }

  const candidateShift = {
    date: shift.date,
    start,
    end
  };
  const hasOverlap = allShifts.some(
    (other) =>
      other.id !== shift.id &&
      other.employeeID === shift.employeeID &&
      shiftsOverlap(candidateShift, other)
  );
  if (hasOverlap) {
    return { ok: false, code: "overlap" };
  }

  return { ok: true, start, end };
}

export function validateShiftSwapProposal({
  requestedShift,
  replacementShift,
  requesterEmployeeId = null,
  replacementEmployeeId = null,
  allShifts,
  now = new Date()
}) {
  if (!requestedShift || !replacementShift) {
    return { ok: false, code: "swap_not_found" };
  }
  if (
    requestedShift.id === replacementShift.id ||
    requestedShift.employeeID === replacementShift.employeeID
  ) {
    return { ok: false, code: "swap_same_employee" };
  }
  if (requesterEmployeeId && requestedShift.employeeID !== requesterEmployeeId) {
    return { ok: false, code: "ownership_changed" };
  }
  if (
    replacementEmployeeId &&
    replacementShift.employeeID !== replacementEmployeeId
  ) {
    return { ok: false, code: "ownership_changed" };
  }
  if (
    !isShiftUpcoming(requestedShift, now) ||
    !isShiftUpcoming(replacementShift, now)
  ) {
    return { ok: false, code: "shift_started_or_past" };
  }

  const swapCreatesOverlap = [
    { shift: requestedShift, newEmployeeID: replacementShift.employeeID },
    { shift: replacementShift, newEmployeeID: requestedShift.employeeID }
  ].some(({ shift, newEmployeeID }) =>
    allShifts.some(
      (other) =>
        other.id !== requestedShift.id &&
        other.id !== replacementShift.id &&
        other.employeeID === newEmployeeID &&
        shiftsOverlap(shift, other)
    )
  );

  if (swapCreatesOverlap) {
    return { ok: false, code: "swap_overlap" };
  }

  return { ok: true };
}

/**
 * Checks whether a pending request can no longer be approved because its shift
 * (or replacement shift / proposed start time) has already started or passed.
 */
export function isPendingRequestExpired(request, shifts, now = new Date()) {
  if (!request || request.status !== "pending") {
    return false;
  }

  const targetShift = request.shiftID
    ? shifts.find((shift) => shift.id === request.shiftID)
    : null;

  if (targetShift) {
    if (!isShiftUpcoming(targetShift, now)) {
      return true;
    }
    if (
      request.type === "Shift Change" &&
      request.proposedStart !== null &&
      request.proposedStart !== undefined &&
      !isProposedTimeUpcoming(targetShift.date, request.proposedStart, now)
    ) {
      return true;
    }
  } else if (request.requestedDate instanceof Date) {
    if (startOfDay(request.requestedDate) < startOfDay(now)) {
      return true;
    }
  }

  if (request.type === "Shift Swap" && request.replacementShiftID) {
    const replacementShift = shifts.find(
      (shift) => shift.id === request.replacementShiftID
    );
    if (replacementShift && !isShiftUpcoming(replacementShift, now)) {
      return true;
    }
  }

  return false;
}
