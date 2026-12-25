import {
  durationMinutes,
  durationText,
  formatDateInput,
  formatHours,
  minutesToTime,
  startOfDay
} from "./time.js";

export const DEFAULT_PAYROLL_SETTINGS = Object.freeze({
  halfShiftMaxHours: 6,
  halfShiftPay: 50,
  fullShiftPay: 70
});

export function roundCurrency(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return 0;
  }
  return Math.round((numeric + Number.EPSILON) * 100) / 100;
}

export function normalizeNumber(value, fallback, { min = 0, max = 100000 } = {}) {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < min || numeric > max) {
    return fallback;
  }
  return numeric;
}

export function normalizePayrollDefaults(raw = {}) {
  return {
    halfShiftMaxHours: normalizeNumber(
      raw?.halfShiftMaxHours,
      DEFAULT_PAYROLL_SETTINGS.halfShiftMaxHours,
      { min: 0.5, max: 16 }
    ),
    halfShiftPay: roundCurrency(
      normalizeNumber(
        raw?.halfShiftPay,
        DEFAULT_PAYROLL_SETTINGS.halfShiftPay,
        { min: 0, max: 10000 }
      )
    ),
    fullShiftPay: roundCurrency(
      normalizeNumber(
        raw?.fullShiftPay,
        DEFAULT_PAYROLL_SETTINGS.fullShiftPay,
        { min: 0, max: 10000 }
      )
    )
  };
}

export function normalizeEmployeePayConfig(raw = {}) {
  const payType = raw?.payType === "hourly" ? "hourly" : "shift";
  const hourlyRate =
    raw?.hourlyRate === null ||
    raw?.hourlyRate === undefined ||
    raw?.hourlyRate === ""
      ? null
      : roundCurrency(
          normalizeNumber(raw.hourlyRate, 0, { min: 0, max: 1000 })
        );

  const halfShiftPay =
    raw?.halfShiftPay === null ||
    raw?.halfShiftPay === undefined ||
    raw?.halfShiftPay === ""
      ? null
      : roundCurrency(
          normalizeNumber(raw.halfShiftPay, 0, { min: 0, max: 10000 })
        );

  const fullShiftPay =
    raw?.fullShiftPay === null ||
    raw?.fullShiftPay === undefined ||
    raw?.fullShiftPay === ""
      ? null
      : roundCurrency(
          normalizeNumber(raw.fullShiftPay, 0, { min: 0, max: 10000 })
        );

  const halfShiftMaxHours =
    raw?.halfShiftMaxHours === null ||
    raw?.halfShiftMaxHours === undefined ||
    raw?.halfShiftMaxHours === ""
      ? null
      : normalizeNumber(raw.halfShiftMaxHours, 6, { min: 0.5, max: 16 });

  return {
    payType,
    hourlyRate,
    halfShiftPay,
    fullShiftPay,
    halfShiftMaxHours
  };
}

/**
 * Deterministic Euro formatter using standard ASCII spaces so output is
 * consistent across browsers, Node.js, and PDF fonts.
 */
export function formatEuro(amount, { ascii = false } = {}) {
  const rounded = roundCurrency(amount);
  const negative = rounded < 0;
  const absolute = Math.abs(rounded);
  const [integerPart, decimalPart] = absolute.toFixed(2).split(".");
  const grouped = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const symbol = ascii ? "EUR" : "€";
  return `${negative ? "-" : ""}${symbol} ${grouped},${decimalPart}`;
}

export function getMonthRange(monthDate) {
  const start = new Date(
    monthDate.getFullYear(),
    monthDate.getMonth(),
    1,
    0,
    0,
    0,
    0
  );
  const end = new Date(
    monthDate.getFullYear(),
    monthDate.getMonth() + 1,
    0,
    23,
    59,
    59,
    999
  );
  return { start, end };
}

export function getCustomRange(startDateValue, endDateValue) {
  if (!startDateValue || !endDateValue) {
    return null;
  }
  const start = new Date(`${startDateValue}T00:00:00`);
  const end = new Date(`${endDateValue}T23:59:59.999`);
  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    start > end
  ) {
    return null;
  }
  return { start, end };
}

export function getQuickRange(preset, referenceDate = new Date()) {
  const today = startOfDay(referenceDate);

  if (preset === "this-week" || preset === "last-week") {
    const day = today.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(today);
    monday.setDate(
      monday.getDate() + diffToMonday + (preset === "last-week" ? -7 : 0)
    );
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);
    return { start: monday, end: sunday };
  }

  if (preset === "last-14-days") {
    const start = new Date(today);
    start.setDate(start.getDate() - 13);
    const end = new Date(today);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  if (preset === "last-month") {
    return getMonthRange(
      new Date(today.getFullYear(), today.getMonth() - 1, 1)
    );
  }

  return getMonthRange(today);
}

export function formatPeriodLabel(range, mode = "month") {
  if (!range?.start || !range?.end) {
    return "";
  }
  if (mode === "month") {
    const label = range.start.toLocaleDateString("it-IT", {
      month: "long",
      year: "numeric"
    });
    return label.charAt(0).toUpperCase() + label.slice(1);
  }
  const startText = range.start.toLocaleDateString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
  const endText = range.end.toLocaleDateString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
  return `${startText} - ${endText}`;
}

export function calculateShiftPay(
  shift,
  employeeConfig = {},
  defaults = DEFAULT_PAYROLL_SETTINGS
) {
  const normalizedDefaults = normalizePayrollDefaults(defaults);
  const config = normalizeEmployeePayConfig(employeeConfig);
  const minutes = durationMinutes(shift.start, shift.end);
  const hours = minutes / 60;

  if (config.payType === "hourly") {
    const hourlyRate = config.hourlyRate ?? 0;
    const amount = roundCurrency(hours * hourlyRate);
    return {
      minutes,
      hours,
      payType: "hourly",
      tier: "hourly",
      tierLabel: "Oraria",
      rate: hourlyRate,
      rateLabel: `${formatEuro(hourlyRate)}/ora`,
      amount
    };
  }

  const maxHalfHours =
    config.halfShiftMaxHours ?? normalizedDefaults.halfShiftMaxHours;
  const halfShiftPay =
    config.halfShiftPay ?? normalizedDefaults.halfShiftPay;
  const fullShiftPay =
    config.fullShiftPay ?? normalizedDefaults.fullShiftPay;

  const isHalf = minutes <= Math.round(maxHalfHours * 60);
  const amount = roundCurrency(isHalf ? halfShiftPay : fullShiftPay);

  return {
    minutes,
    hours,
    payType: "shift",
    tier: isHalf ? "half" : "full",
    tierLabel: isHalf ? "Mezzo turno" : "Turno intero",
    rate: amount,
    rateLabel: formatEuro(amount),
    amount
  };
}

export function describePayScheme(
  employeeConfig = {},
  defaults = DEFAULT_PAYROLL_SETTINGS
) {
  const normalizedDefaults = normalizePayrollDefaults(defaults);
  const config = normalizeEmployeePayConfig(employeeConfig);

  if (config.payType === "hourly") {
    return `Tariffa oraria (${formatEuro(config.hourlyRate ?? 0)}/ora)`;
  }

  const maxHalfHours =
    config.halfShiftMaxHours ?? normalizedDefaults.halfShiftMaxHours;
  const halfShiftPay =
    config.halfShiftPay ?? normalizedDefaults.halfShiftPay;
  const fullShiftPay =
    config.fullShiftPay ?? normalizedDefaults.fullShiftPay;

  return `A turno (<= ${maxHalfHours}h: ${formatEuro(halfShiftPay)} / > ${maxHalfHours}h: ${formatEuro(fullShiftPay)})`;
}

export function calculateEmployeePayroll({
  employee,
  shifts = [],
  range,
  employeeConfig = {},
  defaults = DEFAULT_PAYROLL_SETTINGS,
  adjustment = 0
}) {
  const normalizedDefaults = normalizePayrollDefaults(defaults);
  const config = normalizeEmployeePayConfig(employeeConfig);

  const employeeShifts = shifts
    .filter((shift) => {
      if (shift.employeeID !== employee.id) {
        return false;
      }
      if (!range?.start || !range?.end) {
        return true;
      }
      return shift.date >= range.start && shift.date <= range.end;
    })
    .sort((a, b) => a.date - b.date || a.start - b.start);

  const items = employeeShifts.map((shift) => {
    const pay = calculateShiftPay(shift, config, normalizedDefaults);
    const overnight = shift.end <= shift.start;
    const departmentsList =
      Array.isArray(shift.departments) && shift.departments.length > 0
        ? shift.departments
        : [shift.department || "Bar"];

    return {
      id: shift.id,
      date: shift.date,
      dateISO: formatDateInput(shift.date),
      dateLabel: shift.date.toLocaleDateString("it-IT", {
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      }),
      start: shift.start,
      end: shift.end,
      overnight,
      timeRange: `${minutesToTime(shift.start)}-${minutesToTime(shift.end)}${
        overnight ? " (+1)" : ""
      }`,
      department: departmentsList.join(", "),
      minutes: pay.minutes,
      hours: pay.hours,
      durationLabel: durationText(shift.start, shift.end),
      payType: pay.payType,
      tier: pay.tier,
      tierLabel: pay.tierLabel,
      rate: pay.rate,
      rateLabel: pay.rateLabel,
      amount: pay.amount
    };
  });

  const totalMinutes = items.reduce((sum, item) => sum + item.minutes, 0);
  const halfShiftCount = items.filter((item) => item.tier === "half").length;
  const fullShiftCount = items.filter((item) => item.tier === "full").length;
  const hourlyShiftCount = items.filter(
    (item) => item.tier === "hourly"
  ).length;
  const workedDays = new Set(items.map((item) => item.dateISO)).size;
  const subtotal = roundCurrency(
    items.reduce((sum, item) => sum + item.amount, 0)
  );
  const cleanAdjustment = roundCurrency(adjustment);
  const total = roundCurrency(Math.max(0, subtotal + cleanAdjustment));

  return {
    employee,
    config,
    paySchemeLabel: describePayScheme(config, normalizedDefaults),
    effectiveRates: {
      halfShiftMaxHours:
        config.halfShiftMaxHours ?? normalizedDefaults.halfShiftMaxHours,
      halfShiftPay:
        config.halfShiftPay ?? normalizedDefaults.halfShiftPay,
      fullShiftPay:
        config.fullShiftPay ?? normalizedDefaults.fullShiftPay,
      hourlyRate: config.hourlyRate ?? 0
    },
    items,
    shiftCount: items.length,
    halfShiftCount,
    fullShiftCount,
    hourlyShiftCount,
    workedDays,
    totalMinutes,
    totalHoursLabel: formatHours(totalMinutes),
    subtotal,
    adjustment: cleanAdjustment,
    total
  };
}

export function createInvoiceNumber(employeeName = "", issuedAt = new Date()) {
  const year = issuedAt.getFullYear();
  const month = String(issuedAt.getMonth() + 1).padStart(2, "0");
  const day = String(issuedAt.getDate()).padStart(2, "0");
  const initials =
    employeeName
      .trim()
      .split(/\s+/)
      .map((part) => part.replace(/[^A-Za-z0-9]/g, "")[0] || "")
      .join("")
      .slice(0, 3)
      .toUpperCase() || "EMP";
  const randomSuffix = String(
    Math.floor(1000 + Math.random() * 9000)
  );
  return `VOL-${year}${month}${day}-${initials}-${randomSuffix}`;
}

export function sanitizeFileSlug(value = "dipendente") {
  return (
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "dipendente"
  );
}

export function buildInvoicePayload({
  summary,
  range,
  periodLabel,
  invoiceNumber,
  issuedAt = new Date(),
  adjustment = 0,
  adjustmentNote = ""
}) {
  const cleanAdjustment = roundCurrency(adjustment);
  const total = roundCurrency(
    Math.max(0, summary.subtotal + cleanAdjustment)
  );
  const issuedDateLabel = issuedAt.toLocaleDateString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
  const startSlug = range?.start ? formatDateInput(range.start) : formatDateInput(issuedAt);
  const endSlug = range?.end ? formatDateInput(range.end) : startSlug;

  return {
    invoiceNumber:
      invoiceNumber || createInvoiceNumber(summary.employee.name, issuedAt),
    issuedAtISO: issuedAt.toISOString(),
    issuedDateLabel,
    periodLabel,
    periodStartISO: startSlug,
    periodEndISO: endSlug,
    fileName: `VOLUME-ricevuta-${sanitizeFileSlug(summary.employee.name)}-${startSlug}_${endSlug}.pdf`,
    employee: {
      id: summary.employee.id,
      name: summary.employee.name || "",
      email: summary.employee.email || ""
    },
    payType: summary.config.payType,
    paySchemeLabel: summary.paySchemeLabel,
    effectiveRates: summary.effectiveRates,
    shiftCount: summary.shiftCount,
    halfShiftCount: summary.halfShiftCount,
    fullShiftCount: summary.fullShiftCount,
    hourlyShiftCount: summary.hourlyShiftCount,
    workedDays: summary.workedDays,
    totalMinutes: summary.totalMinutes,
    totalHoursLabel: summary.totalHoursLabel,
    subtotal: summary.subtotal,
    adjustment: cleanAdjustment,
    adjustmentNote: adjustmentNote.trim(),
    total,
    items: summary.items.map((item) => ({
      dateISO: item.dateISO,
      dateLabel: item.dateLabel,
      timeRange: item.timeRange,
      department: item.department,
      minutes: item.minutes,
      durationLabel: item.durationLabel,
      tier: item.tier,
      tierLabel: item.tierLabel,
      rateLabel: item.rateLabel,
      amount: item.amount
    }))
  };
}
