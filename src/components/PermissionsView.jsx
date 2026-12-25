import { useMemo, useState } from "react";
import {
  MANAGER_PERMISSION_KEYS,
  ROLES,
  getEffectiveRole,
  normalizeManagerPermissions,
  roleSortOrder,
  toggleManagerPermission
} from "../lib/rbac.js";
import { useLanguage } from "../lib/useLanguage.js";

const PERMISSION_META = [
  {
    key: "manageCalendar",
    titleKey: "permissions.permManageCalendar",
    descKey: "permissions.permManageCalendarDesc",
    icon: "📅"
  },
  {
    key: "manageRequests",
    titleKey: "permissions.permManageRequests",
    descKey: "permissions.permManageRequestsDesc",
    icon: "🔄"
  },
  {
    key: "manageEmployees",
    titleKey: "permissions.permManageEmployees",
    descKey: "permissions.permManageEmployeesDesc",
    icon: "👥"
  },
  {
    key: "viewPayroll",
    titleKey: "permissions.permViewPayroll",
    descKey: "permissions.permViewPayrollDesc",
    icon: "👁"
  },
  {
    key: "handlePayroll",
    titleKey: "permissions.permHandlePayroll",
    descKey: "permissions.permHandlePayrollDesc",
    icon: "💶"
  }
];

function roleBadgeLabel(role, t) {
  switch (role) {
    case ROLES.ADMIN:
      return t("common.admin");
    case ROLES.MANAGER:
      return t("common.manager");
    case ROLES.ACCOUNTANT:
      return t("common.accountant");
    default:
      return t("common.employee");
  }
}

function getInitials(name, email) {
  const source = (name || email || "?").trim();
  return source
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function PermissionsView({
  users,
  currentUserId,
  onOpenAddUser,
  onUpdateUserRole,
  onUpdateManagerPermissions
}) {
  const { t } = useLanguage();
  const [roleFilter, setRoleFilter] = useState("all");
  const [busyUid, setBusyUid] = useState("");

  const enrichedUsers = useMemo(() => {
    return users
      .map((item) => {
        const effectiveRole = getEffectiveRole(item);
        const permissions =
          effectiveRole === ROLES.MANAGER
            ? normalizeManagerPermissions(item.permissions)
            : normalizeManagerPermissions({});
        return {
          ...item,
          effectiveRole,
          normalizedPermissions: permissions
        };
      })
      .sort((a, b) => {
        const roleDiff =
          roleSortOrder(a.effectiveRole) - roleSortOrder(b.effectiveRole);
        if (roleDiff !== 0) {
          return roleDiff;
        }
        return (a.name || a.email || "").localeCompare(b.name || b.email || "");
      });
  }, [users]);

  const counts = useMemo(() => {
    const result = {
      admin: 0,
      manager: 0,
      accountant: 0,
      employee: 0
    };
    enrichedUsers.forEach((item) => {
      if (result[item.effectiveRole] !== undefined) {
        result[item.effectiveRole] += 1;
      }
    });
    return result;
  }, [enrichedUsers]);

  const managers = useMemo(
    () =>
      enrichedUsers.filter((item) => item.effectiveRole === ROLES.MANAGER),
    [enrichedUsers]
  );

  const filteredUsers = useMemo(() => {
    if (roleFilter === "all") {
      return enrichedUsers;
    }
    return enrichedUsers.filter((item) => item.effectiveRole === roleFilter);
  }, [enrichedUsers, roleFilter]);

  async function handleRoleChange(targetUser, nextRole) {
    if (!targetUser || targetUser.effectiveRole === nextRole || busyUid) {
      return;
    }
    setBusyUid(targetUser.uid);
    try {
      await onUpdateUserRole(targetUser, nextRole);
    } finally {
      setBusyUid("");
    }
  }

  async function handleTogglePermission(managerUser, key, nextValue) {
    if (!managerUser || busyUid) {
      return;
    }
    const nextPermissions = toggleManagerPermission(
      managerUser.normalizedPermissions,
      key,
      nextValue
    );
    setBusyUid(managerUser.uid);
    try {
      await onUpdateManagerPermissions(managerUser, nextPermissions);
    } finally {
      setBusyUid("");
    }
  }

  return (
    <main className="section-content">
      <div className="section-heading">
        <div>
          <h1>{t("permissions.title")}</h1>
          <p>{t("permissions.subtitle")}</p>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={() => onOpenAddUser(ROLES.MANAGER)}
        >
          {t("permissions.addUser")}
        </button>
      </div>

      {/* ROLE SUMMARY KPIS */}
      <div className="permissions-kpi-grid">
        <div className="permissions-kpi-card admin">
          <span>{t("permissions.kpiAdmins")}</span>
          <strong>{counts.admin}</strong>
        </div>
        <div className="permissions-kpi-card manager">
          <span>{t("permissions.kpiManagers")}</span>
          <strong>{counts.manager}</strong>
        </div>
        <div className="permissions-kpi-card accountant">
          <span>{t("permissions.kpiAccountants")}</span>
          <strong>{counts.accountant}</strong>
        </div>
        <div className="permissions-kpi-card employee">
          <span>{t("permissions.kpiEmployees")}</span>
          <strong>{counts.employee}</strong>
        </div>
      </div>

      {/* MANAGER PRIVILEGES SECTION */}
      <section className="permissions-section">
        <div className="permissions-section-header">
          <div>
            <h2>{t("permissions.managersSectionTitle")}</h2>
            <p>{t("permissions.managersSectionSubtitle")}</p>
          </div>
        </div>

        {managers.length === 0 ? (
          <div className="empty-panel">
            <div className="coming-icon">🛡️</div>
            <h3>{t("permissions.noManagersTitle")}</h3>
            <p>{t("permissions.noManagersBody")}</p>
          </div>
        ) : (
          <div className="manager-privileges-list">
            {managers.map((manager) => {
              const activeCount = MANAGER_PERMISSION_KEYS.filter(
                (key) => manager.normalizedPermissions[key]
              ).length;
              const isBusy = busyUid === manager.uid;

              return (
                <article className="manager-privilege-card" key={manager.uid}>
                  <div className="manager-privilege-header">
                    <div className="manager-privilege-identity">
                      <div className="employee-avatar">
                        {getInitials(manager.name, manager.email)}
                      </div>
                      <div className="manager-privilege-info">
                        <div className="manager-privilege-name-row">
                          <h3>{manager.name || manager.email}</h3>
                          <span className="role manager">
                            {t("common.manager")}
                          </span>
                          <span className="permissions-count-pill">
                            {t("permissions.activeCount", {
                              count: activeCount
                            })}
                          </span>
                        </div>
                        <p>{manager.email}</p>
                      </div>
                    </div>
                  </div>

                  <div className="manager-privilege-grid">
                    {PERMISSION_META.map((perm) => {
                      const checked = Boolean(
                        manager.normalizedPermissions[perm.key]
                      );

                      return (
                        <label
                          key={perm.key}
                          className={
                            checked
                              ? "privilege-toggle-item active"
                              : "privilege-toggle-item"
                          }
                        >
                          <div className="privilege-toggle-text">
                            <span className="privilege-toggle-title">
                              <span aria-hidden="true">{perm.icon}</span>{" "}
                              {t(perm.titleKey)}
                            </span>
                            <small>{t(perm.descKey)}</small>
                          </div>

                          <span className="switch-wrap">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={isBusy}
                              onChange={(event) =>
                                handleTogglePermission(
                                  manager,
                                  perm.key,
                                  event.target.checked
                                )
                              }
                            />
                            <span className="switch-slider" aria-hidden="true" />
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ALL ACCOUNTS & ROLE ASSIGNMENT */}
      <section className="permissions-section">
        <div className="permissions-section-header">
          <div>
            <h2>{t("permissions.allUsersTitle")}</h2>
            <p>{t("permissions.allUsersSubtitle")}</p>
          </div>

          <div className="permissions-filter-chips" role="tablist">
            {[
              { id: "all", label: t("permissions.filterAll") },
              { id: ROLES.ADMIN, label: t("common.roleAdmin") },
              { id: ROLES.MANAGER, label: t("common.roleManager") },
              { id: ROLES.ACCOUNTANT, label: t("common.roleAccountant") },
              { id: ROLES.EMPLOYEE, label: t("common.roleEmployee") }
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                role="tab"
                aria-selected={roleFilter === chip.id}
                className={
                  roleFilter === chip.id
                    ? "payroll-chip active-chip"
                    : "payroll-chip"
                }
                onClick={() => setRoleFilter(chip.id)}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="empty-panel">{t("permissions.emptyUsers")}</div>
        ) : (
          <div className="users-role-list">
            {filteredUsers.map((account) => {
              const isSelf = account.uid === currentUserId;
              const isBusy = busyUid === account.uid;

              let summaryText = t("permissions.summaryEmployee");
              if (account.effectiveRole === ROLES.ADMIN) {
                summaryText = t("permissions.summaryFullAccess");
              } else if (account.effectiveRole === ROLES.ACCOUNTANT) {
                summaryText = t("permissions.summaryAccountant");
              } else if (account.effectiveRole === ROLES.MANAGER) {
                const enabledLabels = PERMISSION_META.filter(
                  (perm) => account.normalizedPermissions[perm.key]
                ).map((perm) => t(perm.titleKey));
                summaryText =
                  enabledLabels.length > 0
                    ? enabledLabels.join(" · ")
                    : t("permissions.summaryNoPrivileges");
              }

              return (
                <div className="user-role-row" key={account.uid}>
                  <div className="user-role-left">
                    <div className="employee-avatar">
                      {getInitials(account.name, account.email)}
                    </div>
                    <div className="user-role-info">
                      <div className="user-role-name-row">
                        <h3>{account.name || account.email}</h3>
                        <span className={`role ${account.effectiveRole}`}>
                          {roleBadgeLabel(account.effectiveRole, t)}
                        </span>
                        {isSelf && (
                          <span className="self-tag">{t("common.you")}</span>
                        )}
                      </div>
                      <p className="user-role-email">{account.email}</p>
                      <small className="user-role-summary">{summaryText}</small>
                    </div>
                  </div>

                  <div className="user-role-control">
                    <label className="sr-only" htmlFor={`role-${account.uid}`}>
                      {t("permissions.roleSelectLabel")}
                    </label>
                    <select
                      id={`role-${account.uid}`}
                      value={account.effectiveRole}
                      disabled={isSelf || isBusy}
                      title={
                        isSelf ? t("permissions.selfAdminLocked") : undefined
                      }
                      onChange={(event) =>
                        handleRoleChange(account, event.target.value)
                      }
                    >
                      <option value={ROLES.ADMIN}>
                        {t("common.roleAdmin")}
                      </option>
                      <option value={ROLES.MANAGER}>
                        {t("common.roleManager")}
                      </option>
                      <option value={ROLES.ACCOUNTANT}>
                        {t("common.roleAccountant")}
                      </option>
                      <option value={ROLES.EMPLOYEE}>
                        {t("common.roleEmployee")}
                      </option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
