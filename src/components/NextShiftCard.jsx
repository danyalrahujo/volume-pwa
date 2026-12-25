import { useEffect, useState } from "react";

import { useLanguage } from "../lib/useLanguage.js";
import {
  findNextShift,
  isShiftInProgress,
  monthStats
} from "../lib/nextShift.js";
import { formatHours, minutesToTime } from "../lib/time.js";

// ============================================================
// NEXT SHIFT CARD
// Shown above the timetable for the signed-in user's own
// employee record: next shift plus this month's done/total
// shifts and worked hours.
// ============================================================

export default function NextShiftCard({ shifts, currentEmployeeId }) {
  const { t, locale } = useLanguage();
  const [now, setNow] = useState(() => new Date());

  // Roll over when a shift starts/ends while the app stays open.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  if (!currentEmployeeId) {
    return null;
  }

  const nextShift = findNextShift(shifts, currentEmployeeId, now);
  const stats = monthStats(shifts, currentEmployeeId, now);
  const inProgress = nextShift
    ? isShiftInProgress(nextShift, now)
    : false;
  const overnight = nextShift && nextShift.end <= nextShift.start;
  const departments = nextShift
    ? nextShift.departments?.length
      ? nextShift.departments
      : [nextShift.department].filter(Boolean)
    : [];

  const dateText = nextShift
    ? new Intl.DateTimeFormat(locale, {
        weekday: "long",
        day: "numeric",
        month: "long"
      }).format(nextShift.date)
    : null;

  return (
    <section className="next-shift-section">
      <div className="next-shift-card">
        <div className="next-shift-main">
          <span className="next-shift-label">
            {t("nextShift.title")}
            {inProgress && (
              <span className="next-shift-badge">
                {t("nextShift.inProgress")}
              </span>
            )}
          </span>

          {nextShift ? (
            <>
              <strong className="next-shift-date">{dateText}</strong>
              <span className="next-shift-details">
                {minutesToTime(nextShift.start)}–
                {minutesToTime(nextShift.end)}
                {departments.length > 0 &&
                  ` · ${departments.join(", ")}`}
                {overnight && ` · ${t("nextShift.endsNextDay")}`}
              </span>
            </>
          ) : (
            <strong className="next-shift-none">
              {t("nextShift.none")}
            </strong>
          )}
        </div>

        <div className="next-shift-stats">
          <div className="next-shift-stat">
            <strong>
              {stats.done}/{stats.total}
            </strong>
            <span>{t("nextShift.shiftsThisMonth")}</span>
          </div>
          <div className="next-shift-stat">
            <strong>{formatHours(stats.hoursMinutes)}</strong>
            <span>{t("nextShift.hoursThisMonth")}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
