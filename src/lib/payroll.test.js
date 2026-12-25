import assert from "node:assert/strict";
import test from "node:test";
import { jsPDF } from "jspdf";
import {
  DEFAULT_PAYROLL_SETTINGS,
  buildInvoicePayload,
  calculateEmployeePayroll,
  calculateShiftPay,
  formatEuro,
  getCustomRange,
  getMonthRange,
  getQuickRange,
  normalizeEmployeePayConfig,
  normalizePayrollDefaults,
  sanitizeFileSlug
} from "./payroll.js";
import { buildPayrollInvoicePdf } from "./payrollPdf.js";

test("calculateShiftPay classifies 6h half shift (50 EUR) and 9h full shift (70 EUR)", () => {
  const halfShift = calculateShiftPay(
    { start: 600, end: 960 }, // 10:00 - 16:00 (6h)
    { payType: "shift" },
    DEFAULT_PAYROLL_SETTINGS
  );
  assert.equal(halfShift.tier, "half");
  assert.equal(halfShift.amount, 50);

  const fullShift = calculateShiftPay(
    { start: 600, end: 1140 }, // 10:00 - 19:00 (9h)
    { payType: "shift" },
    DEFAULT_PAYROLL_SETTINGS
  );
  assert.equal(fullShift.tier, "full");
  assert.equal(fullShift.amount, 70);

  // Overnight 6h shift (21:00 -> 03:00) is still half shift
  const overnightHalf = calculateShiftPay(
    { start: 1260, end: 180 },
    { payType: "shift" },
    DEFAULT_PAYROLL_SETTINGS
  );
  assert.equal(overnightHalf.tier, "half");
  assert.equal(overnightHalf.amount, 50);

  // 6h 30m shift exceeds 6h threshold -> full shift
  const overThreshold = calculateShiftPay(
    { start: 600, end: 990 },
    { payType: "shift" },
    DEFAULT_PAYROLL_SETTINGS
  );
  assert.equal(overThreshold.tier, "full");
  assert.equal(overThreshold.amount, 70);
});

test("calculateShiftPay supports manager custom shift rates and hourly employees", () => {
  const customShift = calculateShiftPay(
    { start: 600, end: 960 }, // 6h
    { payType: "shift", halfShiftPay: 55, fullShiftPay: 80 },
    DEFAULT_PAYROLL_SETTINGS
  );
  assert.equal(customShift.amount, 55);

  const hourly = calculateShiftPay(
    { start: 600, end: 1050 }, // 7h 30m = 7.5h
    { payType: "hourly", hourlyRate: 12.5 },
    DEFAULT_PAYROLL_SETTINGS
  );
  assert.equal(hourly.tier, "hourly");
  assert.equal(hourly.amount, 93.75);
  assert.equal(hourly.rateLabel, "€ 12,50/ora");
});

test("calculateEmployeePayroll aggregates shifts in range with adjustments", () => {
  const employee = { id: "emp-1", name: "Marco Rossi", email: "marco@example.it" };
  const range = getMonthRange(new Date(2026, 11, 1));
  const shifts = [
    {
      id: "s1",
      employeeID: "emp-1",
      date: new Date(2026, 11, 2),
      start: 600,
      end: 960, // 6h -> 50
      department: "Bar",
      departments: ["Bar"]
    },
    {
      id: "s2",
      employeeID: "emp-1",
      date: new Date(2026, 11, 5),
      start: 780,
      end: 1320, // 9h -> 70
      department: "Sala",
      departments: ["Sala", "Bar"]
    },
    {
      id: "s-other-month",
      employeeID: "emp-1",
      date: new Date(2026, 10, 28), // November, excluded
      start: 780,
      end: 1320,
      department: "Bar",
      departments: ["Bar"]
    },
    {
      id: "s-other-emp",
      employeeID: "emp-2",
      date: new Date(2026, 11, 3),
      start: 780,
      end: 1320,
      department: "Bar",
      departments: ["Bar"]
    }
  ];

  const summary = calculateEmployeePayroll({
    employee,
    shifts,
    range,
    employeeConfig: { payType: "shift" },
    defaults: DEFAULT_PAYROLL_SETTINGS,
    adjustment: 15
  });

  assert.equal(summary.shiftCount, 2);
  assert.equal(summary.halfShiftCount, 1);
  assert.equal(summary.fullShiftCount, 1);
  assert.equal(summary.workedDays, 2);
  assert.equal(summary.totalMinutes, 900);
  assert.equal(summary.subtotal, 120);
  assert.equal(summary.total, 135);
  assert.equal(summary.items[1].department, "Sala, Bar");

  const invoice = buildInvoicePayload({
    summary,
    range,
    periodLabel: "Dicembre 2026",
    invoiceNumber: "VOL-20261225-MR-1234",
    issuedAt: new Date(2026, 11, 25),
    adjustment: 15,
    adjustmentNote: "Bonus festivo"
  });

  assert.equal(invoice.invoiceNumber, "VOL-20261225-MR-1234");
  assert.equal(invoice.total, 135);
  assert.equal(invoice.items.length, 2);
  assert.equal(
    invoice.fileName,
    "VOLUME-ricevuta-marco-rossi-2026-12-01_2026-12-31.pdf"
  );
});

test("date range helpers validate custom ranges and quick ranges", () => {
  const valid = getCustomRange("2026-12-01", "2026-12-15");
  assert.ok(valid);
  assert.equal(valid.start.getDate(), 1);
  assert.equal(valid.end.getDate(), 15);

  assert.equal(getCustomRange("2026-12-20", "2026-12-10"), null);
  assert.equal(getCustomRange("", "2026-12-10"), null);

  const week = getQuickRange("this-week", new Date(2026, 11, 25)); // Fri Dec 25 2026
  assert.equal(week.start.getDay(), 1); // Monday
  assert.equal(week.end.getDay(), 0); // Sunday
});

test("formatting and normalization helpers handle edge cases", () => {
  assert.equal(formatEuro(50), "€ 50,00");
  assert.equal(formatEuro(1250.5), "€ 1.250,50");
  assert.equal(formatEuro(70, { ascii: true }), "EUR 70,00");
  assert.equal(sanitizeFileSlug("Giulia D'Amico"), "giulia-d-amico");

  const defaults = normalizePayrollDefaults({ halfShiftPay: -5, fullShiftPay: 85 });
  assert.equal(defaults.halfShiftPay, 50);
  assert.equal(defaults.fullShiftPay, 85);

  const empConfig = normalizeEmployeePayConfig({ payType: "hourly", hourlyRate: "11.5" });
  assert.equal(empConfig.payType, "hourly");
  assert.equal(empConfig.hourlyRate, 11.5);
});

test("buildPayrollInvoicePdf produces valid single-page and multi-page PDFs", () => {
  const manyItems = Array.from({ length: 35 }, (_, idx) => ({
    dateLabel: `lun ${String((idx % 28) + 1).padStart(2, "0")}/12/2026`,
    timeRange: "13:00-22:00",
    department: "Bar, Sala",
    durationLabel: "9 h",
    tierLabel: "Turno intero",
    amount: 70
  }));

  const doc = buildPayrollInvoicePdf(jsPDF, {
    invoiceNumber: "VOL-20261225-MR-9999",
    issuedDateLabel: "25/12/2026",
    periodLabel: "Dicembre 2026",
    employee: { name: "Marco Rossi", email: "marco@example.it" },
    payType: "shift",
    paySchemeLabel: "A turno (<= 6h: € 50,00 / > 6h: € 70,00)",
    effectiveRates: { halfShiftPay: 50, fullShiftPay: 70 },
    shiftCount: manyItems.length,
    halfShiftCount: 0,
    fullShiftCount: manyItems.length,
    workedDays: 28,
    totalHoursLabel: "315 h",
    subtotal: manyItems.length * 70,
    adjustment: 20,
    adjustmentNote: "Straordinario festivo",
    total: manyItems.length * 70 + 20,
    items: manyItems
  });

  assert.ok(doc.getNumberOfPages() >= 2);
  const bytes = Buffer.from(doc.output("arraybuffer"));
  assert.equal(bytes.subarray(0, 5).toString("utf8"), "%PDF-");
  assert.ok(bytes.length > 2000);
});
