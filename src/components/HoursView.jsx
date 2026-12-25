import { durationMinutes, formatHours, startOfDay } from "../lib/time.js";
import { useLanguage } from "../lib/useLanguage.js";

// ============================================================
// HOURS VIEW
// ============================================================

export default function HoursView({ month, setMonth, employees, shifts }) {
  const { t, locale } = useLanguage();

  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1);
  const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 1);

  const monthShifts = shifts.filter(
    (shift) => shift.date >= monthStart && shift.date < monthEnd
  );

  return (
    <main className="section-content">
      <div className="section-heading">
        <div>
          <h1>{t("hours.title")}</h1>
          <p>{t("hours.subtitle")}</p>
        </div>
      </div>

      <div className="hours-navigation">
        <button
          onClick={() =>
            setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
          }
        >
          ‹
        </button>

        <strong>
          {month.toLocaleDateString(locale, {
            month: "long",
            year: "numeric"
          })}
        </strong>

        <button
          onClick={() =>
            setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
          }
        >
          ›
        </button>

        <button className="today-button" onClick={() => setMonth(new Date())}>
          {t("common.today")}
        </button>
      </div>

      <div className="hours-grid">
        {employees.map((employee) => {
          const employeeShifts = monthShifts.filter(
            (shift) => shift.employeeID === employee.id
          );

          const totalMinutes = employeeShifts.reduce(
            (total, shift) => total + durationMinutes(shift.start, shift.end),
            0
          );

          const workedDays = new Set(
            employeeShifts.map((shift) => startOfDay(shift.date).getTime())
          ).size;

          return (
            <div className="hours-card" key={employee.id}>
              <div>
                <h3>{employee.name}</h3>
                <p>
                  {employeeShifts.length}{" "}
                  {employeeShifts.length === 1
                    ? t("common.shiftSingular")
                    : t("common.shiftPlural")}
                </p>
              </div>

              <div className="hours-values">
                <div>
                  <strong>{workedDays}</strong>
                  <span>{t("hours.days")}</span>
                </div>

                <div>
                  <strong>{formatHours(totalMinutes)}</strong>
                  <span>{t("hours.totalHours")}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {employees.length === 0 && (
        <div className="empty-panel">{t("employees.empty")}</div>
      )}
    </main>
  );
}
