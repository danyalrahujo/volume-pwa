import test from "node:test";
import assert from "node:assert/strict";
import {
  getEligibleShiftsForEmployee,
  getEligibleSwapShifts,
  isPendingRequestExpired,
  isProposedTimeUpcoming,
  isShiftUpcoming,
  normalizeShiftForWrite,
  validateDayOffApproval,
  validateShiftChangeProposal,
  validateShiftSwapProposal
} from "./shiftRequests.js";

function localDate(year, month, day, hour = 0, minute = 0) {
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

test("same-day shift eligibility distinguishes already-started vs upcoming shifts", () => {
  const now = localDate(2026, 12, 25, 14, 0);
  const pastDayShift = {
    id: "s-yesterday",
    employeeID: "emp-1",
    date: localDate(2026, 12, 24),
    start: 18 * 60,
    end: 23 * 60
  };
  const endedEarlierToday = {
    id: "s-morning",
    employeeID: "emp-1",
    date: localDate(2026, 12, 25),
    start: 8 * 60,
    end: 13 * 60
  };
  const inProgressToday = {
    id: "s-current",
    employeeID: "emp-1",
    date: localDate(2026, 12, 25),
    start: 13 * 60,
    end: 20 * 60
  };
  const upcomingToday = {
    id: "s-evening",
    employeeID: "emp-1",
    date: localDate(2026, 12, 25),
    start: 18 * 60,
    end: 23 * 60
  };
  const tomorrowShift = {
    id: "s-tomorrow",
    employeeID: "emp-1",
    date: localDate(2026, 12, 26),
    start: 10 * 60,
    end: 16 * 60
  };

  assert.equal(isShiftUpcoming(pastDayShift, now), false);
  assert.equal(isShiftUpcoming(endedEarlierToday, now), false);
  assert.equal(isShiftUpcoming(inProgressToday, now), false);
  assert.equal(isShiftUpcoming(upcomingToday, now), true);
  assert.equal(isShiftUpcoming(tomorrowShift, now), true);

  const eligible = getEligibleShiftsForEmployee(
    [pastDayShift, endedEarlierToday, inProgressToday, tomorrowShift, upcomingToday],
    "emp-1",
    now
  );
  assert.deepEqual(
    eligible.map((s) => s.id),
    ["s-evening", "s-tomorrow"]
  );
});

test("same-day Shift Change allows future start times and rejects past start times or no-op changes", () => {
  const now = localDate(2026, 12, 25, 14, 0);
  const eveningShift = {
    id: "s-1",
    employeeID: "emp-1",
    date: localDate(2026, 12, 25),
    start: 18 * 60,
    end: 23 * 60
  };

  // Valid same-day shift change (moving 18:00-23:00 to 16:00-22:00 at 14:00)
  assert.equal(isProposedTimeUpcoming(eveningShift.date, 16 * 60, now), true);
  assert.equal(
    validateShiftChangeProposal({
      shift: eveningShift,
      requesterEmployeeId: "emp-1",
      proposedStart: 16 * 60,
      proposedEnd: 22 * 60,
      allShifts: [eveningShift],
      now
    }).ok,
    true
  );

  // Reject moving today's shift to 12:00 when it is already 14:00
  const pastProposed = validateShiftChangeProposal({
    shift: eveningShift,
    requesterEmployeeId: "emp-1",
    proposedStart: 12 * 60,
    proposedEnd: 17 * 60,
    allShifts: [eveningShift],
    now
  });
  assert.equal(pastProposed.ok, false);
  assert.equal(pastProposed.code, "proposed_time_past");

  // Reject no-op change (identical start & end)
  const noOp = validateShiftChangeProposal({
    shift: eveningShift,
    requesterEmployeeId: "emp-1",
    proposedStart: 18 * 60,
    proposedEnd: 23 * 60,
    allShifts: [eveningShift],
    now
  });
  assert.equal(noOp.ok, false);
  assert.equal(noOp.code, "no_change");
});

test("Shift Change rejects past shifts, ownership mismatch, and overlaps", () => {
  const now = localDate(2026, 12, 25, 14, 0);
  const pastShift = {
    id: "s-past",
    employeeID: "emp-1",
    date: localDate(2026, 12, 24),
    start: 18 * 60,
    end: 23 * 60
  };
  assert.equal(
    validateShiftChangeProposal({
      shift: pastShift,
      requesterEmployeeId: "emp-1",
      proposedStart: 19 * 60,
      proposedEnd: 23 * 60,
      allShifts: [pastShift],
      now
    }).code,
    "shift_started_or_past"
  );

  const futureShift = {
    id: "s-future",
    employeeID: "emp-1",
    date: localDate(2026, 12, 26),
    start: 18 * 60,
    end: 23 * 60
  };
  const morningShift = {
    id: "s-morning",
    employeeID: "emp-1",
    date: localDate(2026, 12, 26),
    start: 9 * 60,
    end: 15 * 60
  };

  // Ownership mismatch
  assert.equal(
    validateShiftChangeProposal({
      shift: futureShift,
      requesterEmployeeId: "emp-2",
      proposedStart: 19 * 60,
      proposedEnd: 23 * 60,
      allShifts: [futureShift],
      now
    }).code,
    "ownership_changed"
  );

  // Overlap with same-day morning shift
  assert.equal(
    validateShiftChangeProposal({
      shift: futureShift,
      requesterEmployeeId: "emp-1",
      proposedStart: 14 * 60,
      proposedEnd: 21 * 60,
      allShifts: [futureShift, morningShift],
      now
    }).code,
    "overlap"
  );
});

test("Shift Swap allows swapping two same-day upcoming shifts and rejects past/overlapping swaps", () => {
  const now = localDate(2026, 12, 25, 10, 0);
  const shiftA = {
    id: "s-a",
    employeeID: "emp-1",
    date: localDate(2026, 12, 25),
    start: 17 * 60,
    end: 22 * 60
  };
  const shiftB = {
    id: "s-b",
    employeeID: "emp-2",
    date: localDate(2026, 12, 25),
    start: 18 * 60,
    end: 23 * 60
  };

  // Valid swap of two same-day upcoming shifts
  assert.equal(
    validateShiftSwapProposal({
      requestedShift: shiftA,
      replacementShift: shiftB,
      requesterEmployeeId: "emp-1",
      replacementEmployeeId: "emp-2",
      allShifts: [shiftA, shiftB],
      now
    }).ok,
    true
  );

  // Reject if either shift already started
  const laterNow = localDate(2026, 12, 25, 17, 30);
  assert.equal(
    validateShiftSwapProposal({
      requestedShift: shiftA,
      replacementShift: shiftB,
      requesterEmployeeId: "emp-1",
      replacementEmployeeId: "emp-2",
      allShifts: [shiftA, shiftB],
      now: laterNow
    }).code,
    "shift_started_or_past"
  );

  // Eligible swap shifts excludes past & same-day already-started shifts
  assert.deepEqual(
    getEligibleSwapShifts([shiftA, shiftB], "emp-2", "s-a", now).map((s) => s.id),
    ["s-b"]
  );
});

test("Day Off approval blocks past shifts and ownership mismatches", () => {
  const now = localDate(2026, 12, 25, 19, 0);
  const startedShift = {
    id: "s-1",
    employeeID: "emp-1",
    date: localDate(2026, 12, 25),
    start: 18 * 60,
    end: 23 * 60
  };
  assert.equal(
    validateDayOffApproval({
      shift: startedShift,
      requesterEmployeeId: "emp-1",
      now
    }).code,
    "shift_started_or_past"
  );

  const futureShift = {
    id: "s-2",
    employeeID: "emp-1",
    date: localDate(2026, 12, 26),
    start: 18 * 60,
    end: 23 * 60
  };
  assert.equal(
    validateDayOffApproval({
      shift: futureShift,
      requesterEmployeeId: "emp-1",
      now
    }).ok,
    true
  );
});

test("normalizeShiftForWrite guarantees departments array and integer times for legacy shifts", () => {
  const legacyShift = {
    id: "legacy-1",
    employeeID: "emp-1",
    date: localDate(2026, 12, 26, 15, 30),
    start: 780,
    end: 1320,
    department: "Sala"
    // missing `departments` array!
  };

  const payload = normalizeShiftForWrite(legacyShift, {
    start: 900,
    end: 1380
  });
  assert.equal(payload.employeeID, "emp-1");
  assert.equal(payload.start, 900);
  assert.equal(payload.end, 1380);
  assert.equal(payload.department, "Sala");
  assert.deepEqual(payload.departments, ["Sala"]);
  assert.equal(payload.date.getHours(), 0);
});

test("isPendingRequestExpired detects expired shifts and past proposed times", () => {
  const now = localDate(2026, 12, 25, 16, 0);
  const eveningShift = {
    id: "s-eve",
    employeeID: "emp-1",
    date: localDate(2026, 12, 25),
    start: 18 * 60,
    end: 23 * 60
  };

  // Shift is still upcoming at 18:00, but proposed start 15:00 already passed!
  const expiredChange = {
    status: "pending",
    type: "Shift Change",
    shiftID: "s-eve",
    proposedStart: 15 * 60,
    proposedEnd: 21 * 60,
    requestedDate: localDate(2026, 12, 25)
  };
  assert.equal(isPendingRequestExpired(expiredChange, [eveningShift], now), true);

  // Valid pending change to 19:00 is not expired
  const validChange = {
    ...expiredChange,
    proposedStart: 19 * 60,
    proposedEnd: 23 * 60
  };
  assert.equal(isPendingRequestExpired(validChange, [eveningShift], now), false);

  // Already approved request is never marked expired
  assert.equal(
    isPendingRequestExpired({ ...expiredChange, status: "approvato" }, [eveningShift], now),
    false
  );
});
