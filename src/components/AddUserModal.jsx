import {
  ROLES,
  defaultIncludeInTimetableForRole,
  toggleManagerPermission
} from "../lib/rbac.js";
import { useLanguage } from "../lib/useLanguage.js";

const MANAGER_PRIVILEGE_OPTIONS = [
  { key: "manageCalendar", labelKey: "permissions.permManageCalendar" },
  { key: "manageRequests", labelKey: "permissions.permManageRequests" },
  { key: "manageEmployees", labelKey: "permissions.permManageEmployees" },
  { key: "viewPayroll", labelKey: "permissions.permViewPayroll" },
  { key: "handlePayroll", labelKey: "permissions.permHandlePayroll" }
];

export default function AddUserModal({
  isAdmin,
  canHandlePayroll,
  name,
  setName,
  email,
  setEmail,
  role,
  setRole,
  managerPermissions,
  setManagerPermissions,
  includeInTimetable,
  setIncludeInTimetable,
  payType,
  setPayType,
  hourlyRate,
  setHourlyRate,
  submitting,
  onClose,
  onSubmit
}) {
  const { t } = useLanguage();

  const effectiveRole = isAdmin ? role : ROLES.EMPLOYEE;
  const willCreateTimetableRecord =
    effectiveRole === ROLES.EMPLOYEE || includeInTimetable;
  const showPayFields = willCreateTimetableRecord && canHandlePayroll;

  function handleRoleChange(nextRole) {
    setRole(nextRole);
    setIncludeInTimetable(defaultIncludeInTimetableForRole(nextRole));
  }

  let roleHelpText = t("employees.roleHelpEmployee");
  if (effectiveRole === ROLES.ADMIN) {
    roleHelpText = t("employees.roleHelpAdmin");
  } else if (effectiveRole === ROLES.MANAGER) {
    roleHelpText = t("employees.roleHelpManager");
  } else if (effectiveRole === ROLES.ACCOUNTANT) {
    roleHelpText = t("employees.roleHelpAccountant");
  }

  return (
    <div
      className="modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div
        className="modal small-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-user-modal-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="add-user-modal-title">{t("employees.modalTitle")}</h2>
            <p>{t("employees.modalSubtitle")}</p>
          </div>

          <button
            type="button"
            className="close-button"
            onClick={onClose}
            disabled={submitting}
            aria-label={t("common.close")}
          >
            ×
          </button>
        </div>

        <div className="form">
          <label>
            {t("employees.nameLabel")}
            <input
              type="text"
              placeholder={t("employees.namePlaceholder")}
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoFocus
              disabled={submitting}
            />
          </label>

          <label>
            {t("employees.emailLabel")}
            <input
              type="email"
              placeholder={t("employees.emailPlaceholder")}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={submitting}
            />
          </label>

          <label>
            {t("employees.roleLabel")}
            {isAdmin ? (
              <select
                value={effectiveRole}
                onChange={(event) => handleRoleChange(event.target.value)}
                disabled={submitting}
              >
                <option value={ROLES.EMPLOYEE}>
                  {t("common.roleEmployee")}
                </option>
                <option value={ROLES.MANAGER}>
                  {t("common.roleManager")}
                </option>
                <option value={ROLES.ACCOUNTANT}>
                  {t("common.roleAccountant")}
                </option>
                <option value={ROLES.ADMIN}>
                  {t("common.roleAdmin")}
                </option>
              </select>
            ) : (
              <input
                type="text"
                value={t("common.roleEmployee")}
                readOnly
                disabled
              />
            )}
          </label>

          <div className="role-help-box">
            <span>
              {isAdmin ? roleHelpText : t("employees.roleLockedEmployee")}
            </span>
          </div>

          {isAdmin && effectiveRole === ROLES.MANAGER && (
            <div className="form-checkboxes">
              <span className="form-section-mini-label">
                {t("employees.managerPrivilegesLabel")}
              </span>
              {MANAGER_PRIVILEGE_OPTIONS.map((option) => (
                <label key={option.key}>
                  <span>{t(option.labelKey)}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(managerPermissions?.[option.key])}
                    disabled={submitting}
                    onChange={(event) =>
                      setManagerPermissions((current) =>
                        toggleManagerPermission(
                          current,
                          option.key,
                          event.target.checked
                        )
                      )
                    }
                  />
                </label>
              ))}
            </div>
          )}

          {isAdmin && effectiveRole !== ROLES.EMPLOYEE && (
            <div className="form-checkboxes">
              <label>
                <span>{t("employees.includeInTimetable")}</span>
                <input
                  type="checkbox"
                  checked={includeInTimetable}
                  disabled={submitting}
                  onChange={(event) =>
                    setIncludeInTimetable(event.target.checked)
                  }
                />
              </label>
            </div>
          )}

          {showPayFields && (
            <>
              <label>
                {t("employees.payTypeLabel")}
                <select
                  value={payType}
                  onChange={(event) => setPayType(event.target.value)}
                  disabled={submitting}
                >
                  <option value="shift">{t("employees.payTypeShift")}</option>
                  <option value="hourly">{t("employees.payTypeHourly")}</option>
                </select>
              </label>

              {payType === "hourly" && (
                <label>
                  {t("employees.hourlyRateLabel")}
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    placeholder={t("employees.hourlyRatePlaceholder")}
                    value={hourlyRate}
                    onChange={(event) => setHourlyRate(event.target.value)}
                    disabled={submitting}
                  />
                </label>
              )}
            </>
          )}

          <div className="form-actions">
            <div />
            <div className="right-actions">
              <button
                type="button"
                className="secondary-button"
                disabled={submitting}
                onClick={onClose}
              >
                {t("common.cancel")}
              </button>

              <button
                type="button"
                className="primary-button"
                disabled={
                  submitting ||
                  !name.trim() ||
                  !email.trim() ||
                  (showPayFields &&
                    payType === "hourly" &&
                    (!hourlyRate.trim() || Number(hourlyRate) <= 0))
                }
                onClick={onSubmit}
              >
                {submitting
                  ? t("employees.creating")
                  : t("employees.createSubmit")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
