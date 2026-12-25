import { useMemo, useState } from "react";
import { formatDateInput, formatHours } from "../lib/time.js";
import {
  DEFAULT_PAYROLL_SETTINGS,
  calculateEmployeePayroll,
  formatEuro,
  getCustomRange,
  getMonthRange,
  getQuickRange,
  normalizePayrollDefaults
} from "../lib/payroll.js";
import { useLanguage } from "../lib/useLanguage.js";

function formatLocalizedPeriod(range, mode, locale) {
  if (!range?.start || !range?.end) {
    return "";
  }
  if (mode === "month") {
    const label = range.start.toLocaleDateString(locale, {
      month: "long",
      year: "numeric"
    });
    return label.charAt(0).toUpperCase() + label.slice(1);
  }
  const startText = range.start.toLocaleDateString(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
  const endText = range.end.toLocaleDateString(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
  return `${startText} - ${endText}`;
}

export default function MyEarningsView({
  month,
  setMonth,
  employee,
  shifts,
  payrollDefaults = DEFAULT_PAYROLL_SETTINGS,
  employeePayConfig = {}
}) {
  const { t, locale } = useLanguage();
  const [periodMode, setPeriodMode] = useState("month");
  const initialRange = getMonthRange(month);
  const [customStart, setCustomStart] = useState(
    formatDateInput(initialRange.start)
  );
  const [customEnd, setCustomEnd] = useState(formatDateInput(initialRange.end));

  const normalizedDefaults = useMemo(
    () => normalizePayrollDefaults(payrollDefaults),
    [payrollDefaults]
  );

  const activeRange = useMemo(() => {
    if (periodMode === "month") {
      return getMonthRange(month);
    }
    return getCustomRange(customStart, customEnd);
  }, [periodMode, month, customStart, customEnd]);

  const periodLabel = useMemo(
    () =>
      activeRange
        ? formatLocalizedPeriod(activeRange, periodMode, locale)
        : "",
    [activeRange, periodMode, locale]
  );

  const summary = useMemo(() => {
    if (!employee || !activeRange) {
      return null;
    }
    return calculateEmployeePayroll({
      employee,
      shifts,
      range: activeRange,
      employeeConfig: employeePayConfig,
      defaults: normalizedDefaults
    });
  }, [employee, shifts, activeRange, employeePayConfig, normalizedDefaults]);

  function applyQuickRange(preset) {
    const quick = getQuickRange(preset);
    setPeriodMode("custom");
    setCustomStart(formatDateInput(quick.start));
    setCustomEnd(formatDateInput(quick.end));
  }

  function localizedTierLabel(tier) {
    if (tier === "hourly") {
      return t("earnings.tierHourly");
    }
    return tier === "half" ? t("earnings.tierHalf") : t("earnings.tierFull");
  }

  function localizedSchemeLabel(currentSummary) {
    if (currentSummary.config.payType === "hourly") {
      return t("earnings.schemeHourly", {
        rate: formatEuro(currentSummary.effectiveRates.hourlyRate)
      });
    }
    return t("earnings.schemeShift", {
      hours: currentSummary.effectiveRates.halfShiftMaxHours,
      half: formatEuro(currentSummary.effectiveRates.halfShiftPay),
      full: formatEuro(currentSummary.effectiveRates.fullShiftPay)
    });
  }

  function formatShiftDate(date) {
    return date.toLocaleDateString(locale, {
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    });
  }

  return (
    <main className="section-content">
      <div className="section-heading">
        <div>
          <h1>{t("earnings.title")}</h1>
          <p>{t("earnings.subtitle")}</p>
        </div>
      </div>

      {!employee ? (
        <div className="empty-panel">
          <div className="coming-icon">💶</div>
          <h3>{t("earnings.unlinkedTitle")}</h3>
          <p>{t("earnings.unlinkedBody")}</p>
        </div>
      ) : (
        <>
          {/* PERIOD SELECTOR */}
          <div className="payroll-period-bar">
            <div className="payroll-mode-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={periodMode === "month"}
                className={
                  periodMode === "month"
                    ? "payroll-mode-tab active"
                    : "payroll-mode-tab"
                }
                onClick={() => setPeriodMode("month")}
              >
                {t("earnings.modeMonthly")}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={periodMode === "custom"}
                className={
                  periodMode === "custom"
                    ? "payroll-mode-tab active"
                    : "payroll-mode-tab"
                }
                onClick={() => setPeriodMode("custom")}
              >
                {t("earnings.modeCustom")}
              </button>
            </div>

            {periodMode === "month" ? (
              <div className="hours-navigation payroll-month-nav">
                <button
                  type="button"
                  onClick={() =>
                    setMonth(
                      new Date(month.getFullYear(), month.getMonth() - 1, 1)
                    )
                  }
                  aria-label={t("earnings.prevMonth")}
                >
                  ‹
                </button>
                <strong>{periodLabel}</strong>
                <button
                  type="button"
                  onClick={() =>
                    setMonth(
                      new Date(month.getFullYear(), month.getMonth() + 1, 1)
                    )
                  }
                  aria-label={t("earnings.nextMonth")}
                >
                  ›
                </button>
                <button
                  type="button"
                  className="today-button"
                  onClick={() => setMonth(new Date())}
                >
                  {t("common.today")}
                </button>
              </div>
            ) : (
              <div className="payroll-custom-controls">
                <div className="payroll-quick-chips">
                  <button
                    type="button"
                    className="payroll-chip"
                    onClick={() => applyQuickRange("this-week")}
                  >
                    {t("timetable.periodThisWeek")}
                  </button>
                  <button
                    type="button"
                    className="payroll-chip"
                    onClick={() => applyQuickRange("last-week")}
                  >
                    {t("earnings.lastWeek")}
                  </button>
                  <button
                    type="button"
                    className="payroll-chip"
                    onClick={() => applyQuickRange("last-14-days")}
                  >
                    {t("earnings.last14Days")}
                  </button>
                  <button
                    type="button"
                    className="payroll-chip"
                    onClick={() => applyQuickRange("last-month")}
                  >
                    {t("earnings.lastMonth")}
                  </button>
                </div>

                <div className="payroll-date-inputs">
                  <label>
                    {t("earnings.from")}
                    <input
                      type="date"
                      value={customStart}
                      onChange={(event) => setCustomStart(event.target.value)}
                    />
                  </label>
                  <label>
                    {t("earnings.to")}
                    <input
                      type="date"
                      value={customEnd}
                      onChange={(event) => setCustomEnd(event.target.value)}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {!activeRange || !summary ? (
            <div className="error-message" role="alert">
              {t("earnings.invalidRange")}
            </div>
          ) : (
            <>
              {/* PERSONAL EARNINGS HERO & METRICS */}
              <div className="earnings-hero-card">
                <div className="earnings-hero-top">
                  <div>
                    <span className="earnings-hero-label">
                      {t("earnings.totalForPeriod", { period: periodLabel })}
                    </span>
                    <strong className="earnings-hero-amount">
                      {formatEuro(summary.subtotal)}
                    </strong>
                  </div>
                  <span className="earnings-scheme-pill">
                    {localizedSchemeLabel(summary)}
                  </span>
                </div>

                <div className="earnings-stats-row">
                  <div className="earnings-stat">
                    <strong>{formatHours(summary.totalMinutes)}</strong>
                    <span>{t("earnings.workedHours")}</span>
                  </div>
                  <div className="earnings-stat">
                    <strong>{summary.workedDays}</strong>
                    <span>
                      {summary.workedDays === 1
                        ? t("common.daySingular")
                        : t("common.dayPlural")}
                    </span>
                  </div>
                  <div className="earnings-stat">
                    <strong>{summary.shiftCount}</strong>
                    <span>
                      {summary.config.payType === "shift"
                        ? t("earnings.shiftSplit", {
                            half: summary.halfShiftCount,
                            full: summary.fullShiftCount
                          })
                        : summary.shiftCount === 1
                          ? t("common.shiftSingular")
                          : t("common.shiftPlural")}
                    </span>
                  </div>
                </div>
              </div>

              {/* WORK BREAKDOWN */}
              <section className="earnings-breakdown-card">
                <div className="earnings-breakdown-header">
                  <h2>{t("earnings.breakdownTitle")}</h2>
                  <span>
                    {summary.shiftCount}{" "}
                    {summary.shiftCount === 1
                      ? t("common.shiftSingular")
                      : t("common.shiftPlural")}
                  </span>
                </div>

                {summary.items.length === 0 ? (
                  <div className="payroll-empty-shifts">
                    {t("earnings.noShifts")}
                  </div>
                ) : (
                  <>
                    {/* Desktop table */}
                    <div className="earnings-desktop-table">
                      <table className="payroll-table">
                        <thead>
                          <tr>
                            <th>{t("earnings.colDate")}</th>
                            <th>{t("earnings.colTime")}</th>
                            <th>{t("earnings.colDepartment")}</th>
                            <th>{t("earnings.colDuration")}</th>
                            <th>{t("earnings.colType")}</th>
                            <th className="num">{t("earnings.colAmount")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {summary.items.map((item) => (
                            <tr key={item.id}>
                              <td>{formatShiftDate(item.date)}</td>
                              <td>{item.timeRange}</td>
                              <td>{item.department}</td>
                              <td>{item.durationLabel}</td>
                              <td>{localizedTierLabel(item.tier)}</td>
                              <td className="num">{formatEuro(item.amount)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Native mobile stacked shift cards */}
                    <div className="earnings-mobile-list">
                      {summary.items.map((item) => (
                        <div className="earnings-shift-item" key={item.id}>
                          <div className="earnings-shift-left">
                            <strong>{formatShiftDate(item.date)}</strong>
                            <span>
                              {item.timeRange} · {item.durationLabel}
                            </span>
                            <small>{item.department}</small>
                          </div>
                          <div className="earnings-shift-right">
                            <strong>{formatEuro(item.amount)}</strong>
                            <span
                              className={
                                item.tier === "hourly"
                                  ? "payroll-badge hourly"
                                  : "payroll-badge shift"
                              }
                            >
                              {localizedTierLabel(item.tier)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="earnings-breakdown-footer">
                      <span>
                        {t("earnings.footerTotal", {
                          hours: summary.totalHoursLabel
                        })}
                      </span>
                      <strong>{formatEuro(summary.subtotal)}</strong>
                    </div>
                  </>
                )}
              </section>
            </>
          )}
        </>
      )}
    </main>
  );
}
