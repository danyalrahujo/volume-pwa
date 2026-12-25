export const ROLES = Object.freeze({
  ADMIN: "admin",
  MANAGER: "manager",
  ACCOUNTANT: "accountant",
  EMPLOYEE: "employee"
});

export const VALID_ROLES = Object.freeze([
  ROLES.ADMIN,
  ROLES.MANAGER,
  ROLES.ACCOUNTANT,
  ROLES.EMPLOYEE
]);

export const MANAGER_PERMISSION_KEYS = Object.freeze([
  "manageCalendar",
  "manageRequests",
  "manageEmployees",
  "viewPayroll",
  "handlePayroll"
]);

export const DEFAULT_MANAGER_PERMISSIONS = Object.freeze({
  manageCalendar: true,
  manageRequests: true,
  manageEmployees: true,
  viewPayroll: false,
  handlePayroll: false
});

export const ACCOUNTANT_PERMISSIONS = Object.freeze({
  manageCalendar: false,
  manageRequests: false,
  manageEmployees: false,
  viewPayroll: true,
  handlePayroll: true,
  viewHours: true
});

/**
 * Existing manager profiles created before RBAC have `role === "manager"` and
 * no `permissions` map. Treat them as admins so the current manager is never
 * locked out and can be seamlessly upgraded to `role: "admin"`.
 */
export function isLegacyManagerProfile(profile) {
  return Boolean(
    profile &&
      profile.role === ROLES.MANAGER &&
      (profile.permissions === undefined ||
        profile.permissions === null ||
        typeof profile.permissions !== "object" ||
        Array.isArray(profile.permissions))
  );
}

export function normalizeRole(value) {
  if (typeof value !== "string") {
    return ROLES.EMPLOYEE;
  }
  const clean = value.trim().toLowerCase();
  return VALID_ROLES.includes(clean) ? clean : ROLES.EMPLOYEE;
}

export function getEffectiveRole(profile) {
  if (!profile) {
    return null;
  }
  if (isLegacyManagerProfile(profile)) {
    return ROLES.ADMIN;
  }
  return normalizeRole(profile.role);
}

export function normalizeManagerPermissions(raw) {
  const source =
    raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};

  const handlePayroll = Boolean(source.handlePayroll);
  const viewPayroll = handlePayroll || Boolean(source.viewPayroll);

  return {
    manageCalendar: Boolean(source.manageCalendar),
    manageRequests: Boolean(source.manageRequests),
    manageEmployees: Boolean(source.manageEmployees),
    viewPayroll,
    handlePayroll
  };
}

/**
 * Toggles a single manager permission while enforcing the dependency that
 * `handlePayroll` requires `viewPayroll`.
 */
export function toggleManagerPermission(currentPermissions, key, nextValue) {
  const normalized = normalizeManagerPermissions(currentPermissions);
  const enabled = Boolean(nextValue);

  if (!MANAGER_PERMISSION_KEYS.includes(key)) {
    return normalized;
  }

  const next = {
    ...normalized,
    [key]: enabled
  };

  if (key === "handlePayroll" && enabled) {
    next.viewPayroll = true;
  } else if (key === "viewPayroll" && !enabled) {
    next.handlePayroll = false;
  }

  return normalizeManagerPermissions(next);
}

export function getUserCapabilities(profile) {
  const role = getEffectiveRole(profile);

  if (!role) {
    return {
      role: null,
      isAdmin: false,
      isManager: false,
      isAccountant: false,
      isEmployee: false,
      canManagePermissions: false,
      canManageCalendar: false,
      canManagePresets: false,
      canManageRequests: false,
      canManageEmployees: false,
      canViewPayroll: false,
      canHandlePayroll: false,
      canViewHours: false,
      permissions: normalizeManagerPermissions({})
    };
  }

  const isAdmin = role === ROLES.ADMIN;
  const isManager = role === ROLES.MANAGER;
  const isAccountant = role === ROLES.ACCOUNTANT;
  const isEmployee = role === ROLES.EMPLOYEE;

  const managerPerms = isManager
    ? normalizeManagerPermissions(profile.permissions)
    : normalizeManagerPermissions({});

  const canManagePermissions = isAdmin;
  const canManageCalendar = isAdmin || (isManager && managerPerms.manageCalendar);
  const canManageRequests = isAdmin || (isManager && managerPerms.manageRequests);
  const canManageEmployees = isAdmin || (isManager && managerPerms.manageEmployees);
  const canHandlePayroll =
    isAdmin || isAccountant || (isManager && managerPerms.handlePayroll);
  const canViewPayroll =
    canHandlePayroll || (isManager && managerPerms.viewPayroll);
  const canViewHours =
    isAdmin || isAccountant || canManageEmployees || canViewPayroll;

  return {
    role,
    isAdmin,
    isManager,
    isAccountant,
    isEmployee,
    canManagePermissions,
    canManageCalendar,
    canManagePresets: canManageCalendar,
    canManageRequests,
    canManageEmployees,
    canViewPayroll,
    canHandlePayroll,
    canViewHours,
    permissions: managerPerms
  };
}

export function getAllowedTabs(capabilities, hasEmployeeRecord = false) {
  if (!capabilities?.role) {
    return [];
  }

  const tabs = [];

  if (capabilities.isAccountant) {
    tabs.push("payroll");
    tabs.push("hours");
    tabs.push("timetable");
    if (hasEmployeeRecord) {
      tabs.push("requests");
    }
    tabs.push("notifications");
    return tabs;
  }

  tabs.push("timetable");

  if (
    capabilities.isEmployee ||
    (capabilities.isManager && !capabilities.canViewPayroll && hasEmployeeRecord)
  ) {
    tabs.push("earnings");
  }

  if (capabilities.canManageEmployees) {
    tabs.push("employees");
  }

  if (capabilities.canViewHours) {
    tabs.push("hours");
  }

  if (capabilities.canViewPayroll) {
    tabs.push("payroll");
  }

  tabs.push("requests");
  tabs.push("notifications");

  if (capabilities.canManagePresets) {
    tabs.push("shiftPresets");
  }

  if (capabilities.canManagePermissions) {
    tabs.push("permissions");
  }

  return tabs;
}

export function getDefaultTabForCapabilities(capabilities) {
  if (capabilities?.isAccountant) {
    return "payroll";
  }
  return "timetable";
}

export function defaultIncludeInTimetableForRole(role) {
  const clean = normalizeRole(role);
  return clean === ROLES.EMPLOYEE || clean === ROLES.MANAGER;
}

export function roleSortOrder(role) {
  switch (normalizeRole(role)) {
    case ROLES.ADMIN:
      return 0;
    case ROLES.MANAGER:
      return 1;
    case ROLES.ACCOUNTANT:
      return 2;
    case ROLES.EMPLOYEE:
    default:
      return 3;
  }
}
