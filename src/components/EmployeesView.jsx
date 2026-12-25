import { durationMinutes, formatHours } from "../lib/time.js";
import { useLanguage } from "../lib/useLanguage.js";

// ============================================================
// EMPLOYEES VIEW
// ============================================================

export default function EmployeesView({
  employees,
  shifts,
  isManager,
  showAddEmployee,
  setShowAddEmployee,
  newEmployeeName,
  setNewEmployeeName,
  newEmployeeEmail,
  setNewEmployeeEmail,
  newEmployeePayType,
  setNewEmployeePayType,
  newEmployeeHourlyRate,
  setNewEmployeeHourlyRate,
  addEmployee,
  addingEmployee,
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

        {isManager && (
          <button
            className="primary-button"
            onClick={() => setShowAddEmployee(true)}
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

            return (
              <div className="employee-card" key={employee.id}>
                <div className="employee-avatar">{initials}</div>

                <div className="employee-card-info">
                  <h3>{employee.name}</h3>
                  <p>
                    {employeeShifts.length}{" "}
                    {employeeShifts.length === 1
                      ? t("common.shiftSingular")
                      : t("common.shiftPlural")}
                    {" · "}
                    {formatHours(totalMinutes)}
                  </p>
                </div>

                {isManager && (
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

      {/* ADD EMPLOYEE MODAL */}
      {showAddEmployee && (
        <div className="modal-backdrop">
          <div className="modal small-modal">
            <div className="modal-header">
              <div>
                <h2>{t("employees.modalTitle")}</h2>
                <p>{t("employees.modalSubtitle")}</p>
              </div>

              <button
                className="close-button"
                onClick={() => {
                  setShowAddEmployee(false);
                  setNewEmployeeName("");
                  setNewEmployeeEmail("");
                  setNewEmployeePayType("shift");
                  setNewEmployeeHourlyRate("");
                }}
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
                  value={newEmployeeName}
                  onChange={(event) => setNewEmployeeName(event.target.value)}
                  autoFocus
                  disabled={addingEmployee}
                />
              </label>

              <label>
                {t("employees.emailLabel")}
                <input
                  type="email"
                  placeholder={t("employees.emailPlaceholder")}
                  value={newEmployeeEmail}
                  onChange={(event) => setNewEmployeeEmail(event.target.value)}
                  disabled={addingEmployee}
                />
              </label>

              <label>
                Modalità di retribuzione
                <select
                  value={newEmployeePayType}
                  onChange={(event) =>
                    setNewEmployeePayType(event.target.value)
                  }
                  disabled={addingEmployee}
                >
                  <option value="shift">
                    A turno (predefinito: mezzo / intero)
                  </option>
                  <option value="hourly">
                    Tariffa oraria (€/ora)
                  </option>
                </select>
              </label>

              {newEmployeePayType === "hourly" && (
                <label>
                  Paga oraria (€ / ora)
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    placeholder="Es. 10.00"
                    value={newEmployeeHourlyRate}
                    onChange={(event) =>
                      setNewEmployeeHourlyRate(event.target.value)
                    }
                    disabled={addingEmployee}
                  />
                </label>
              )}

              <div className="form-actions">
                <div />
                <div className="right-actions">
                  <button
                    className="secondary-button"
                    disabled={addingEmployee}
                    onClick={() => {
                      setShowAddEmployee(false);
                      setNewEmployeeName("");
                      setNewEmployeeEmail("");
                      setNewEmployeePayType("shift");
                      setNewEmployeeHourlyRate("");
                    }}
                  >
                    {t("common.cancel")}
                  </button>

                  <button
                    className="primary-button"
                    disabled={
                      addingEmployee ||
                      !newEmployeeName.trim() ||
                      !newEmployeeEmail.trim() ||
                      (newEmployeePayType === "hourly" &&
                        (!newEmployeeHourlyRate.trim() ||
                          Number(newEmployeeHourlyRate) <= 0))
                    }
                    onClick={addEmployee}
                  >
                    {addingEmployee
                      ? t("employees.creating")
                      : t("employees.createSubmit")}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
