import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_MANAGER_PERMISSIONS,
  ROLES,
  defaultIncludeInTimetableForRole,
  getAllowedTabs,
  getDefaultTabForCapabilities,
  getEffectiveRole,
  getUserCapabilities,
  isLegacyManagerProfile,
  normalizeManagerPermissions,
  normalizeRole,
  toggleManagerPermission
} from "./rbac.js";

test("legacy manager without permissions is treated as admin", () => {
  const legacyProfile = { name: "Boss", email: "boss@example.it", role: "manager" };
  assert.equal(isLegacyManagerProfile(legacyProfile), true);
  assert.equal(getEffectiveRole(legacyProfile), ROLES.ADMIN);

  const caps = getUserCapabilities(legacyProfile);
  assert.equal(caps.isAdmin, true);
  assert.equal(caps.canManagePermissions, true);
  assert.equal(caps.canManageCalendar, true);
  assert.equal(caps.canManageEmployees, true);
  assert.equal(caps.canManageRequests, true);
  assert.equal(caps.canViewPayroll, true);
  assert.equal(caps.canHandlePayroll, true);
  assert.equal(caps.canViewHours, true);
});

test("explicit admin has all privileges", () => {
  const caps = getUserCapabilities({ role: "admin" });
  assert.equal(caps.isAdmin, true);
  assert.equal(caps.canManagePermissions, true);
  assert.equal(caps.canManageCalendar, true);
  assert.equal(caps.canManagePresets, true);
  assert.equal(caps.canManageEmployees, true);
  assert.equal(caps.canManageRequests, true);
  assert.equal(caps.canViewPayroll, true);
  assert.equal(caps.canHandlePayroll, true);
  assert.equal(caps.canViewHours, true);

  const tabs = getAllowedTabs(caps, false);
  assert.ok(tabs.includes("permissions"));
  assert.ok(tabs.includes("payroll"));
  assert.ok(tabs.includes("employees"));
  assert.ok(tabs.includes("shiftPresets"));
  assert.ok(!tabs.includes("earnings"));
});

test("delegated manager only gets granted privileges", () => {
  const profile = {
    role: "manager",
    permissions: {
      manageCalendar: true,
      manageRequests: false,
      manageEmployees: false,
      viewPayroll: true,
      handlePayroll: false
    }
  };

  assert.equal(isLegacyManagerProfile(profile), false);
  const caps = getUserCapabilities(profile);
  assert.equal(caps.isAdmin, false);
  assert.equal(caps.isManager, true);
  assert.equal(caps.canManagePermissions, false);
  assert.equal(caps.canManageCalendar, true);
  assert.equal(caps.canManagePresets, true);
  assert.equal(caps.canManageRequests, false);
  assert.equal(caps.canManageEmployees, false);
  assert.equal(caps.canViewPayroll, true);
  assert.equal(caps.canHandlePayroll, false);
  assert.equal(caps.canViewHours, true);

  const tabs = getAllowedTabs(caps, true);
  assert.ok(tabs.includes("timetable"));
  assert.ok(tabs.includes("payroll"));
  assert.ok(tabs.includes("hours"));
  assert.ok(tabs.includes("shiftPresets"));
  assert.ok(!tabs.includes("employees"));
  assert.ok(!tabs.includes("permissions"));
});

test("manager with no permissions has read-only access plus own earnings if linked", () => {
  const profile = {
    role: "manager",
    permissions: {}
  };
  const caps = getUserCapabilities(profile);
  assert.equal(caps.isManager, true);
  assert.equal(caps.canManageCalendar, false);
  assert.equal(caps.canManageEmployees, false);
  assert.equal(caps.canManageRequests, false);
  assert.equal(caps.canViewPayroll, false);
  assert.equal(caps.canHandlePayroll, false);
  assert.equal(caps.canViewHours, false);

  const tabsLinked = getAllowedTabs(caps, true);
  assert.deepEqual(tabsLinked, [
    "timetable",
    "earnings",
    "requests",
    "notifications"
  ]);
});

test("accountant has pre-assigned payroll, payments, and hours privileges only", () => {
  const caps = getUserCapabilities({ role: "accountant" });
  assert.equal(caps.isAccountant, true);
  assert.equal(caps.isAdmin, false);
  assert.equal(caps.canManagePermissions, false);
  assert.equal(caps.canManageCalendar, false);
  assert.equal(caps.canManagePresets, false);
  assert.equal(caps.canManageEmployees, false);
  assert.equal(caps.canManageRequests, false);
  assert.equal(caps.canViewPayroll, true);
  assert.equal(caps.canHandlePayroll, true);
  assert.equal(caps.canViewHours, true);

  assert.equal(getDefaultTabForCapabilities(caps), "payroll");
  assert.deepEqual(getAllowedTabs(caps, false), [
    "payroll",
    "hours",
    "timetable",
    "notifications"
  ]);
});

test("employee has strict privacy tabs only", () => {
  const caps = getUserCapabilities({ role: "employee" });
  assert.equal(caps.isEmployee, true);
  assert.equal(caps.canViewPayroll, false);
  assert.equal(caps.canViewHours, false);
  assert.equal(caps.canManageEmployees, false);
  assert.equal(caps.canManageCalendar, false);
  assert.deepEqual(getAllowedTabs(caps, true), [
    "timetable",
    "earnings",
    "requests",
    "notifications"
  ]);
});

test("toggleManagerPermission keeps handlePayroll and viewPayroll consistent", () => {
  const base = normalizeManagerPermissions(DEFAULT_MANAGER_PERMISSIONS);
  assert.equal(base.viewPayroll, false);
  assert.equal(base.handlePayroll, false);

  // Enabling handlePayroll auto-enables viewPayroll
  const withHandle = toggleManagerPermission(base, "handlePayroll", true);
  assert.equal(withHandle.handlePayroll, true);
  assert.equal(withHandle.viewPayroll, true);

  // Disabling viewPayroll auto-disables handlePayroll
  const withoutView = toggleManagerPermission(withHandle, "viewPayroll", false);
  assert.equal(withoutView.viewPayroll, false);
  assert.equal(withoutView.handlePayroll, false);
});

test("normalizeRole and defaultIncludeInTimetableForRole handle unknown values safely", () => {
  assert.equal(normalizeRole("ADMIN"), ROLES.ADMIN);
  assert.equal(normalizeRole("accountant"), ROLES.ACCOUNTANT);
  assert.equal(normalizeRole("unknown"), ROLES.EMPLOYEE);
  assert.equal(defaultIncludeInTimetableForRole(ROLES.EMPLOYEE), true);
  assert.equal(defaultIncludeInTimetableForRole(ROLES.MANAGER), true);
  assert.equal(defaultIncludeInTimetableForRole(ROLES.ACCOUNTANT), false);
  assert.equal(defaultIncludeInTimetableForRole(ROLES.ADMIN), false);
});
