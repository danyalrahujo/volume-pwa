import { durationMinutes, formatHours } from "../lib/time.js";
import { ROLES, getEffectiveRole } from "../lib/rbac.js";
import { useLanguage } from "../lib/useLanguage.js";

function roleBadgeText(role, t) {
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

// ============================================================
// EMPLOYEES VIEW
// ============================================================

export default function EmployeesView({
  employees,
  shifts,
  usersByUid = {},
  canManageEmployees,
  isAdmin,
  onOpenAddEmployee,
  deleteEmployee
}) {
  const { t } = useLanguage();

  return (
    <main className="section-content">
      <div className="section-heading">
        <div>
          <h1>{t("employees.title")}</h1>
          <p>{t("common.employeesCount", { count: employees.length })}</p>
        </div>

        {canManageEmployees && (
          <button
            className="primary-button"
            onClick={() => onOpenAddEmployee(ROLES.EMPLOYEE)}
          >
            {t("employees.add")}
          </button>
        )}
      </div>

      <div className="employee-grid">
        {employees.length === 0 ? (
          <div className="empty-panel">{t("employees.empty")}</div>
        ) : (
          employees.map((employee) => {
            const employeeShifts = shifts.filter(
              (shift) => shift.employeeID === employee.id
            );

            const totalMinutes = employeeShifts.reduce(
              (total, shift) => total + durationMinutes(shift.start, shift.end),
              0
            );

            const initials = employee.name
              .split(" ")
              .map((part) => part[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();

            const linkedUser = employee.authUID
              ? usersByUid[employee.authUID]
              : null;
            const effectiveRole = linkedUser
              ? getEffectiveRole(linkedUser)
              : ROLES.EMPLOYEE;
            const canDeleteThisEmployee =
              canManageEmployees &&
              (isAdmin || effectiveRole === ROLES.EMPLOYEE);

            return (
              <div className="employee-card" key={employee.id}>
                <div className="employee-avatar">{initials}</div>

                <div className="employee-card-info">
                  <div className="employee-card-name-row">
                    <h3>{employee.name}</h3>
                    {linkedUser && (
                      <span className={`role ${effectiveRole}`}>
                        {roleBadgeText(effectiveRole, t)}
                      </span>
                    )}
                  </div>
                  <p>
                    {employeeShifts.length}{" "}
                    {employeeShifts.length === 1
                      ? t("common.shiftSingular")
                      : t("common.shiftPlural")}
                    {" · "}
                    {formatHours(totalMinutes)}
                  </p>
                </div>

                {canDeleteThisEmployee && (
                  <button
                    className="icon-delete-button"
                    title={t("employees.deleteTitle")}
                    onClick={() => deleteEmployee(employee)}
                  >
                    🗑
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </main>
  );
}
