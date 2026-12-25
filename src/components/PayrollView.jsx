import { useMemo, useState } from "react";
import { formatDateInput, formatHours } from "../lib/time.js";
import { useLanguage } from "../lib/useLanguage.js";
import {
  DEFAULT_PAYROLL_SETTINGS,
  buildInvoicePayload,
  calculateEmployeePayroll,
  createInvoiceNumber,
  formatEuro,
  formatPeriodLabel,
  getCustomRange,
  getMonthRange,
  getQuickRange,
  normalizeEmployeePayConfig,
  normalizePayrollDefaults
} from "../lib/payroll.js";
import {
  buildPayrollEmailSubject,
  buildPayrollEmailText
} from "../lib/payrollEmail.js";

function PayrollDefaultsModal({ defaults, onClose, onSave }) {
  const initial = normalizePayrollDefaults(defaults);
  const [halfShiftMaxHours, setHalfShiftMaxHours] = useState(
    String(initial.halfShiftMaxHours)
  );
  const [halfShiftPay, setHalfShiftPay] = useState(
    String(initial.halfShiftPay)
  );
  const [fullShiftPay, setFullShiftPay] = useState(
    String(initial.fullShiftPay)
  );
  const [saving, setSaving] = useState(false);

  const parsedHours = Number(halfShiftMaxHours);
  const parsedHalf = Number(halfShiftPay);
  const parsedFull = Number(fullShiftPay);
  const invalid =
    !Number.isFinite(parsedHours) ||
    parsedHours < 0.5 ||
    parsedHours > 16 ||
    !Number.isFinite(parsedHalf) ||
    parsedHalf < 0 ||
    !Number.isFinite(parsedFull) ||
    parsedFull < 0;

  async function handleSave() {
    if (invalid || saving) {
      return;
    }
    setSaving(true);
    try {
      await onSave({
        halfShiftMaxHours: parsedHours,
        halfShiftPay: parsedHalf,
        fullShiftPay: parsedFull
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div
        className="modal small-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="payroll-defaults-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="payroll-defaults-title">Tariffe predefinite turni</h2>
            <p>
              Imposta soglia ore e compensi per mezzo turno e turno intero.
            </p>
          </div>
          <button
            type="button"
            className="close-button"
            onClick={onClose}
            disabled={saving}
            aria-label="Chiudi"
          >
            ×
          </button>
        </div>

        <div className="form">
          <label>
            Soglia massima mezzo turno (ore)
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="16"
              value={halfShiftMaxHours}
              onChange={(event) => setHalfShiftMaxHours(event.target.value)}
              disabled={saving}
            />
          </label>

          <label>
            Compenso mezzo turno (€)
            <input
              type="number"
              step="1"
              min="0"
              value={halfShiftPay}
              onChange={(event) => setHalfShiftPay(event.target.value)}
              disabled={saving}
            />
          </label>

          <label>
            Compenso turno intero (€)
            <input
              type="number"
              step="1"
              min="0"
              value={fullShiftPay}
              onChange={(event) => setFullShiftPay(event.target.value)}
              disabled={saving}
            />
          </label>

          <div className="request-warning">
            <strong>Regola attiva</strong>
            <span>
              Turni fino a {halfShiftMaxHours || "6"} ore = Mezzo turno (
              {formatEuro(parsedHalf || 0)}). Turni oltre{" "}
              {halfShiftMaxHours || "6"} ore (es. 9 ore) = Turno intero (
              {formatEuro(parsedFull || 0)}).
            </span>
          </div>

          <div className="form-actions">
            <div />
            <div className="right-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={onClose}
                disabled={saving}
              >
                Annulla
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={handleSave}
                disabled={invalid || saving}
              >
                {saving ? "Salvataggio..." : "Salva tariffe"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmployeeRateModal({ employee, config, defaults, onClose, onSave }) {
  const initial = normalizeEmployeePayConfig(config);
  const normalizedDefaults = normalizePayrollDefaults(defaults);

  const [payType, setPayType] = useState(initial.payType);
  const [hourlyRate, setHourlyRate] = useState(
    initial.hourlyRate !== null ? String(initial.hourlyRate) : ""
  );
  const [customShiftRates, setCustomShiftRates] = useState(
    initial.halfShiftPay !== null ||
      initial.fullShiftPay !== null ||
      initial.halfShiftMaxHours !== null
  );
  const [halfShiftMaxHours, setHalfShiftMaxHours] = useState(
    String(initial.halfShiftMaxHours ?? normalizedDefaults.halfShiftMaxHours)
  );
  const [halfShiftPay, setHalfShiftPay] = useState(
    String(initial.halfShiftPay ?? normalizedDefaults.halfShiftPay)
  );
  const [fullShiftPay, setFullShiftPay] = useState(
    String(initial.fullShiftPay ?? normalizedDefaults.fullShiftPay)
  );
  const [saving, setSaving] = useState(false);

  const parsedHourly = Number(hourlyRate);
  const parsedHours = Number(halfShiftMaxHours);
  const parsedHalf = Number(halfShiftPay);
  const parsedFull = Number(fullShiftPay);

  const invalid =
    payType === "hourly"
      ? !hourlyRate.trim() || !Number.isFinite(parsedHourly) || parsedHourly <= 0
      : customShiftRates &&
        (!Number.isFinite(parsedHours) ||
          parsedHours < 0.5 ||
          parsedHours > 16 ||
          !Number.isFinite(parsedHalf) ||
          parsedHalf < 0 ||
          !Number.isFinite(parsedFull) ||
          parsedFull < 0);

  async function handleSave() {
    if (invalid || saving) {
      return;
    }
    setSaving(true);
    try {
      const nextConfig =
        payType === "hourly"
          ? {
              payType: "hourly",
              hourlyRate: parsedHourly,
              halfShiftPay: null,
              fullShiftPay: null,
              halfShiftMaxHours: null
            }
          : {
              payType: "shift",
              hourlyRate: null,
              halfShiftPay: customShiftRates ? parsedHalf : null,
              fullShiftPay: customShiftRates ? parsedFull : null,
              halfShiftMaxHours: customShiftRates ? parsedHours : null
            };

      await onSave(employee.id, nextConfig);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div
        className="modal small-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="employee-rate-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="employee-rate-title">Tariffa dipendente</h2>
            <p>{employee.name}</p>
          </div>
          <button
            type="button"
            className="close-button"
            onClick={onClose}
            disabled={saving}
            aria-label="Chiudi"
          >
            ×
          </button>
        </div>

        <div className="form">
          <div className="request-type-selector">
            <button
              type="button"
              className={
                payType === "shift"
                  ? "selected-request-type"
                  : "request-type-option"
              }
              onClick={() => setPayType("shift")}
              disabled={saving}
            >
              <span>A turno (mezzo / intero)</span>
              <small>
                Predefinito: ≤ {normalizedDefaults.halfShiftMaxHours}h{" "}
                {formatEuro(normalizedDefaults.halfShiftPay)} · &gt;{" "}
                {normalizedDefaults.halfShiftMaxHours}h{" "}
                {formatEuro(normalizedDefaults.fullShiftPay)}
              </small>
            </button>

            <button
              type="button"
              className={
                payType === "hourly"
                  ? "selected-request-type"
                  : "request-type-option"
              }
              onClick={() => setPayType("hourly")}
              disabled={saving}
            >
              <span>Tariffa oraria (€/ora)</span>
              <small>
                Calcolo automatico in base alle ore effettive lavorate
              </small>
            </button>
          </div>

          {payType === "hourly" ? (
            <label>
              Paga oraria (€ / ora)
              <input
                type="number"
                step="0.5"
                min="0.5"
                placeholder="Es. 10.00"
                value={hourlyRate}
                onChange={(event) => setHourlyRate(event.target.value)}
                disabled={saving}
                autoFocus
              />
            </label>
          ) : (
            <div className="form-checkboxes">
              <label>
                Usa tariffe turno personalizzate per {employee.name}
                <input
                  type="checkbox"
                  checked={customShiftRates}
                  onChange={(event) =>
                    setCustomShiftRates(event.target.checked)
                  }
                  disabled={saving}
                />
              </label>

              {customShiftRates && (
                <>
                  <label>
                    Soglia mezzo turno (ore)
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="16"
                      value={halfShiftMaxHours}
                      onChange={(event) =>
                        setHalfShiftMaxHours(event.target.value)
                      }
                      disabled={saving}
                    />
                  </label>
                  <label>
                    Mezzo turno (€)
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={halfShiftPay}
                      onChange={(event) => setHalfShiftPay(event.target.value)}
                      disabled={saving}
                    />
                  </label>
                  <label>
                    Turno intero (€)
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={fullShiftPay}
                      onChange={(event) => setFullShiftPay(event.target.value)}
                      disabled={saving}
                    />
                  </label>
                </>
              )}
            </div>
          )}

          <div className="form-actions">
            <div />
            <div className="right-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={onClose}
                disabled={saving}
              >
                Annulla
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={handleSave}
                disabled={invalid || saving}
              >
                {saving ? "Salvataggio..." : "Salva tariffa"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PayrollInvoiceModal({
  summary,
  range,
  periodLabel,
  alreadyPaid,
  onMarkPaid,
  onQueueEmail,
  onClose
}) {
  const [adjustmentInput, setAdjustmentInput] = useState("0");
  const [adjustmentNote, setAdjustmentNote] = useState("");
  const [invoiceNumber] = useState(() =>
    createInvoiceNumber(summary.employee.name)
  );
  const [paidInvoice, setPaidInvoice] = useState(alreadyPaid || null);
  const [busyAction, setBusyAction] = useState("");
  const [modalNotice, setModalNotice] = useState("");
  const [modalError, setModalError] = useState("");

  const numericAdjustment = Number(adjustmentInput);
  const cleanAdjustment = Number.isFinite(numericAdjustment)
    ? numericAdjustment
    : 0;

  const currentInvoice = useMemo(() => {
    if (paidInvoice) {
      return paidInvoice;
    }
    return buildInvoicePayload({
      summary,
      range,
      periodLabel,
      invoiceNumber,
      adjustment: cleanAdjustment,
      adjustmentNote
    });
  }, [
    paidInvoice,
    summary,
    range,
    periodLabel,
    invoiceNumber,
    cleanAdjustment,
    adjustmentNote
  ]);

  async function buildPdfBlob(invoice) {
    const [{ jsPDF }, { buildPayrollInvoicePdf }] = await Promise.all([
      import("jspdf"),
      import("../lib/payrollPdf.js")
    ]);
    const pdf = buildPayrollInvoicePdf(jsPDF, invoice);
    return pdf.output("blob");
  }

  function triggerDownload(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  async function handleConfirmPaidAndDownload() {
    setBusyAction("pay");
    setModalError("");
    setModalNotice("");
    try {
      const finalizedInvoice = buildInvoicePayload({
        summary,
        range,
        periodLabel,
        invoiceNumber,
        adjustment: cleanAdjustment,
        adjustmentNote
      });
      const blob = await buildPdfBlob(finalizedInvoice);
      triggerDownload(blob, finalizedInvoice.fileName);
      setPaidInvoice(finalizedInvoice);
      onMarkPaid(summary.employee.id, finalizedInvoice);
      setModalNotice(
        "Pagamento confermato e ricevuta PDF scaricata. Ora puoi inviarla via email al dipendente."
      );
    } catch (err) {
      console.error("Errore generazione PDF ricevuta:", err);
      setModalError("Impossibile generare la ricevuta PDF. Riprova.");
    } finally {
      setBusyAction("");
    }
  }

  async function handleDownloadAgain() {
    setBusyAction("download");
    setModalError("");
    try {
      const blob = await buildPdfBlob(currentInvoice);
      triggerDownload(blob, currentInvoice.fileName);
    } catch (err) {
      console.error("Errore download PDF:", err);
      setModalError("Impossibile scaricare il PDF.");
    } finally {
      setBusyAction("");
    }
  }

  async function handleSendAutoEmail() {
    if (!currentInvoice.employee?.email) {
      setModalError(
        "Questo dipendente non ha un indirizzo email registrato."
      );
      return;
    }

    setBusyAction("email");
    setModalError("");
    setModalNotice("");
    try {
      await onQueueEmail(currentInvoice);
      if (!paidInvoice) {
        setPaidInvoice(currentInvoice);
        onMarkPaid(summary.employee.id, currentInvoice);
      }
      setModalNotice(
        `Invio automatico programmato per ${currentInvoice.employee.email}. La ricevuta PDF verrà recapitata entro pochi minuti.`
      );
    } catch (err) {
      console.error("Errore invio automatico email:", err);
      setModalError(
        err?.message ||
          "Impossibile programmare l’invio automatico. Puoi comunque usare “Condividi / Apri Email”."
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handleShareOrMailto() {
    setBusyAction("share");
    setModalError("");
    setModalNotice("");
    try {
      const blob = await buildPdfBlob(currentInvoice);
      const file = new File([blob], currentInvoice.fileName, {
        type: "application/pdf"
      });
      const subject = buildPayrollEmailSubject(currentInvoice);
      const body = buildPayrollEmailText(currentInvoice);

      if (
        navigator.canShare &&
        navigator.canShare({ files: [file] }) &&
        navigator.share
      ) {
        try {
          await navigator.share({
            title: subject,
            text: body,
            files: [file]
          });
          return;
        } catch (shareErr) {
          if (shareErr?.name === "AbortError") {
            return;
          }
        }
      }

      triggerDownload(blob, currentInvoice.fileName);
      const recipient = encodeURIComponent(currentInvoice.employee?.email || "");
      const mailtoUrl = `mailto:${recipient}?subject=${encodeURIComponent(
        subject
      )}&body=${encodeURIComponent(body)}`;
      window.location.href = mailtoUrl;
      setModalNotice(
        "PDF scaricato e bozza email aperta nel tuo client di posta (allega il PDF appena scaricato)."
      );
    } catch (err) {
      console.error("Errore condivisione ricevuta:", err);
      setModalError("Impossibile aprire la condivisione email.");
    } finally {
      setBusyAction("");
    }
  }

  return (
    <div
      className="modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget && !busyAction) {
          onClose();
        }
      }}
    >
      <div
        className="modal payroll-invoice-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="payroll-invoice-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="payroll-invoice-title">
              {paidInvoice ? "Ricevuta emessa (Pagato)" : "Conferma pagamento"}
            </h2>
            <p>
              {currentInvoice.employee.name} · {currentInvoice.periodLabel} ·{" "}
              {currentInvoice.invoiceNumber}
            </p>
          </div>
          <button
            type="button"
            className="close-button"
            onClick={onClose}
            disabled={Boolean(busyAction)}
            aria-label="Chiudi"
          >
            ×
          </button>
        </div>

        <div className="form">
          {modalError && (
            <div className="error-message" role="alert">
              {modalError}
            </div>
          )}

          {modalNotice && (
            <div className="success-message" role="status">
              {modalNotice}
            </div>
          )}

          <div className="decision-information">
            <strong>Dipendente</strong>
            <span>
              {currentInvoice.employee.name}
              {currentInvoice.employee.email
                ? ` (${currentInvoice.employee.email})`
                : " (nessuna email)"}
            </span>
            <strong>Modalità di calcolo</strong>
            <span>{currentInvoice.paySchemeLabel}</span>
            <strong>Riepilogo periodo</strong>
            <span>
              {currentInvoice.workedDays} giorni · {currentInvoice.shiftCount}{" "}
              {currentInvoice.shiftCount === 1 ? "turno" : "turni"} ·{" "}
              {currentInvoice.totalHoursLabel}
            </span>
          </div>

          {!paidInvoice && (
            <div className="payroll-adjustment-grid">
              <label>
                Bonus / Trattenuta (€)
                <input
                  type="number"
                  step="1"
                  value={adjustmentInput}
                  onChange={(event) => setAdjustmentInput(event.target.value)}
                  disabled={Boolean(busyAction)}
                />
              </label>

              <label>
                Note ricevuta (opzionale)
                <input
                  type="text"
                  placeholder="Es. Bonus festivo"
                  value={adjustmentNote}
                  onChange={(event) => setAdjustmentNote(event.target.value)}
                  disabled={Boolean(busyAction)}
                />
              </label>
            </div>
          )}

          <div className="payroll-preview-table-wrap">
            {currentInvoice.items.length === 0 ? (
              <div className="payroll-empty-shifts">
                Nessun turno in questo periodo.
              </div>
            ) : (
              <table className="payroll-table">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Orario</th>
                    <th>Reparto</th>
                    <th>Durata</th>
                    <th>Tipo</th>
                    <th className="num">Importo</th>
                  </tr>
                </thead>
                <tbody>
                  {currentInvoice.items.map((item, idx) => (
                    <tr key={`${item.dateISO}-${item.timeRange}-${idx}`}>
                      <td>{item.dateLabel}</td>
                      <td>{item.timeRange}</td>
                      <td>{item.department}</td>
                      <td>{item.durationLabel}</td>
                      <td>{item.tierLabel}</td>
                      <td className="num">{formatEuro(item.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="payroll-total-box">
            <div>
              <span>Subtotale turni</span>
              <strong>{formatEuro(currentInvoice.subtotal)}</strong>
            </div>
            {currentInvoice.adjustment !== 0 && (
              <div>
                <span>
                  {currentInvoice.adjustment > 0
                    ? "Bonus / Integrazione"
                    : "Trattenuta"}
                </span>
                <strong>
                  {currentInvoice.adjustment > 0 ? "+" : ""}
                  {formatEuro(currentInvoice.adjustment)}
                </strong>
              </div>
            )}
            <div className="payroll-grand-total">
              <span>Totale da corrispondere</span>
              <strong>{formatEuro(currentInvoice.total)}</strong>
            </div>
          </div>

          <div className="payroll-modal-actions">
            {!paidInvoice ? (
              <>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={onClose}
                  disabled={Boolean(busyAction)}
                >
                  Annulla
                </button>
                <button
                  type="button"
                  className="primary-button"
                  onClick={handleConfirmPaidAndDownload}
                  disabled={Boolean(busyAction)}
                >
                  {busyAction === "pay"
                    ? "Generazione PDF..."
                    : "✓ Segna pagato e scarica PDF"}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={handleDownloadAgain}
                  disabled={Boolean(busyAction)}
                >
                  {busyAction === "download"
                    ? "Generazione..."
                    : "📄 Scarica PDF"}
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={handleShareOrMailto}
                  disabled={Boolean(busyAction)}
                >
                  {busyAction === "share"
                    ? "Apertura..."
                    : "📤 Condividi / Apri Email"}
                </button>
                <button
                  type="button"
                  className="primary-button"
                  onClick={handleSendAutoEmail}
                  disabled={
                    Boolean(busyAction) || !currentInvoice.employee?.email
                  }
                >
                  {busyAction === "email"
                    ? "Invio in corso..."
                    : "✉️ Invia automaticamente via Email"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PayrollView({
  month,
  setMonth,
  employees,
  shifts,
  canHandlePayroll = true,
  payrollDefaults = DEFAULT_PAYROLL_SETTINGS,
  employeePayConfigs = {},
  payrollSyncWarning = "",
  onSaveDefaults,
  onSaveEmployeeRate,
  onQueuePayrollEmail
}) {
  const { t } = useLanguage();
  const [periodMode, setPeriodMode] = useState("month");
  const initialRange = getMonthRange(month);
  const [customStart, setCustomStart] = useState(
    formatDateInput(initialRange.start)
  );
  const [customEnd, setCustomEnd] = useState(formatDateInput(initialRange.end));

  const [expandedEmployeeId, setExpandedEmployeeId] = useState(null);
  const [showDefaultsModal, setShowDefaultsModal] = useState(false);
  const [editingRateEmployee, setEditingRateEmployee] = useState(null);
  const [payingSummary, setPayingSummary] = useState(null);

  // Session-only paid tracking (payment history is intentionally not persisted in Firestore).
  const [paidByPeriodAndEmployee, setPaidByPeriodAndEmployee] = useState({});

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
    () => (activeRange ? formatPeriodLabel(activeRange, periodMode) : ""),
    [activeRange, periodMode]
  );

  const periodKey = activeRange
    ? `${formatDateInput(activeRange.start)}_${formatDateInput(activeRange.end)}`
    : "invalid";

  const summaries = useMemo(() => {
    if (!activeRange) {
      return [];
    }
    return employees.map((employee) =>
      calculateEmployeePayroll({
        employee,
        shifts,
        range: activeRange,
        employeeConfig: employeePayConfigs[employee.id],
        defaults: normalizedDefaults
      })
    );
  }, [employees, shifts, activeRange, employeePayConfigs, normalizedDefaults]);

  const totals = useMemo(() => {
    const amount = summaries.reduce((sum, item) => sum + item.subtotal, 0);
    const minutes = summaries.reduce((sum, item) => sum + item.totalMinutes, 0);
    const shiftCount = summaries.reduce(
      (sum, item) => sum + item.shiftCount,
      0
    );
    const halfShifts = summaries.reduce(
      (sum, item) => sum + item.halfShiftCount,
      0
    );
    const fullShifts = summaries.reduce(
      (sum, item) => sum + item.fullShiftCount,
      0
    );
    const hourlyShifts = summaries.reduce(
      (sum, item) => sum + item.hourlyShiftCount,
      0
    );
    const paidCount = summaries.filter(
      (item) => Boolean(paidByPeriodAndEmployee[`${periodKey}:${item.employee.id}`])
    ).length;

    return {
      amount,
      minutes,
      shiftCount,
      halfShifts,
      fullShifts,
      hourlyShifts,
      paidCount
    };
  }, [summaries, paidByPeriodAndEmployee, periodKey]);

  function applyQuickRange(preset) {
    const quick = getQuickRange(preset);
    setPeriodMode("custom");
    setCustomStart(formatDateInput(quick.start));
    setCustomEnd(formatDateInput(quick.end));
  }

  function handleMarkPaid(employeeId, invoice) {
    setPaidByPeriodAndEmployee((current) => ({
      ...current,
      [`${periodKey}:${employeeId}`]: invoice
    }));
  }

  return (
    <main className="section-content">
      <div className="section-heading">
        <div>
          <h1>{t("nav.labelPayroll")}</h1>
          <p>
            {canHandlePayroll
              ? t("payroll.subtitleFull")
              : t("payroll.subtitleReadOnly")}
          </p>
        </div>

        {canHandlePayroll && (
          <button
            type="button"
            className="secondary-button"
            onClick={() => setShowDefaultsModal(true)}
          >
            ⚙️ Tariffe predefinite
          </button>
        )}
      </div>

      {!canHandlePayroll && (
        <div className="payroll-info-banner" role="status">
          {t("payroll.readOnlyBanner")}
        </div>
      )}

      {payrollSyncWarning && (
        <div className="payroll-info-banner" role="status">
          {payrollSyncWarning}
        </div>
      )}

      {/* PERIOD CONTROLS */}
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
            Mensile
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
            Periodo personalizzato
          </button>
        </div>

        {periodMode === "month" ? (
          <div className="hours-navigation payroll-month-nav">
            <button
              type="button"
              onClick={() =>
                setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
              }
              aria-label="Mese precedente"
            >
              ‹
            </button>
            <strong>{periodLabel}</strong>
            <button
              type="button"
              onClick={() =>
                setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
              }
              aria-label="Mese successivo"
            >
              ›
            </button>
            <button
              type="button"
              className="today-button"
              onClick={() => setMonth(new Date())}
            >
              Oggi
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
                Questa settimana
              </button>
              <button
                type="button"
                className="payroll-chip"
                onClick={() => applyQuickRange("last-week")}
              >
                Settimana scorsa
              </button>
              <button
                type="button"
                className="payroll-chip"
                onClick={() => applyQuickRange("last-14-days")}
              >
                Ultimi 14 giorni
              </button>
              <button
                type="button"
                className="payroll-chip"
                onClick={() => applyQuickRange("last-month")}
              >
                Mese scorso
              </button>
            </div>

            <div className="payroll-date-inputs">
              <label>
                Dal
                <input
                  type="date"
                  value={customStart}
                  onChange={(event) => setCustomStart(event.target.value)}
                />
              </label>
              <label>
                Al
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

      {!activeRange ? (
        <div className="error-message" role="alert">
          Seleziona un intervallo di date valido (la data iniziale deve essere
          precedente o uguale alla data finale).
        </div>
      ) : (
        <>
          {/* SUMMARY KPIS */}
          <div className="payroll-kpi-grid">
            <div className="payroll-kpi-card highlight">
              <span>Totale periodo</span>
              <strong>{formatEuro(totals.amount)}</strong>
              <small>{periodLabel}</small>
            </div>
            <div className="payroll-kpi-card">
              <span>Ore lavorate</span>
              <strong>{formatHours(totals.minutes)}</strong>
              <small>
                {totals.shiftCount}{" "}
                {totals.shiftCount === 1 ? "turno" : "turni"}
              </small>
            </div>
            <div className="payroll-kpi-card">
              <span>Regola predefinita</span>
              <strong>
                {formatEuro(normalizedDefaults.halfShiftPay)} /{" "}
                {formatEuro(normalizedDefaults.fullShiftPay)}
              </strong>
              <small>
                ≤ {normalizedDefaults.halfShiftMaxHours}h mezzo · &gt;{" "}
                {normalizedDefaults.halfShiftMaxHours}h intero
              </small>
            </div>
            <div className="payroll-kpi-card">
              <span>Pagati in sessione</span>
              <strong>
                {totals.paidCount} / {employees.length}
              </strong>
              <small>
                {totals.halfShifts} mezzi · {totals.fullShifts} interi
                {totals.hourlyShifts > 0 ? ` · ${totals.hourlyShifts} orari` : ""}
              </small>
            </div>
          </div>

          {/* EMPLOYEE CARDS */}
          {employees.length === 0 ? (
            <div className="empty-panel">Nessun dipendente ancora.</div>
          ) : (
            <div className="payroll-list">
              {summaries.map((summary) => {
                const { employee } = summary;
                const paidRecord =
                  paidByPeriodAndEmployee[`${periodKey}:${employee.id}`];
                const isExpanded = expandedEmployeeId === employee.id;
                const initials = employee.name
                  .split(" ")
                  .map((part) => part[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <article className="payroll-card" key={employee.id}>
                    <div className="payroll-card-top">
                      <div className="payroll-card-identity">
                        <div className="employee-avatar">{initials}</div>
                        <div className="payroll-card-info">
                          <div className="payroll-card-name-row">
                            <h3>{employee.name}</h3>
                            <span
                              className={
                                summary.config.payType === "hourly"
                                  ? "payroll-badge hourly"
                                  : "payroll-badge shift"
                              }
                            >
                              {summary.config.payType === "hourly"
                                ? `${formatEuro(summary.effectiveRates.hourlyRate)}/ora`
                                : `A turno (${formatEuro(
                                    summary.effectiveRates.halfShiftPay
                                  )} / ${formatEuro(
                                    summary.effectiveRates.fullShiftPay
                                  )})`}
                            </span>
                            {paidRecord && (
                              <span className="payroll-badge paid">
                                ✓ Pagato
                              </span>
                            )}
                          </div>
                          <p>
                            {employee.email || "Email non configurata"}
                          </p>
                        </div>
                      </div>

                      <div className="payroll-card-amount">
                        <strong>
                          {formatEuro(paidRecord ? paidRecord.total : summary.subtotal)}
                        </strong>
                        <span>
                          {summary.workedDays}{" "}
                          {summary.workedDays === 1 ? "giorno" : "giorni"} ·{" "}
                          {summary.totalHoursLabel}
                        </span>
                      </div>
                    </div>

                    <div className="payroll-card-meta">
                      <span>
                        <strong>{summary.shiftCount}</strong>{" "}
                        {summary.shiftCount === 1 ? "turno" : "turni"}
                        {summary.config.payType === "shift" &&
                        summary.shiftCount > 0
                          ? ` (${summary.halfShiftCount} mezzi · ${summary.fullShiftCount} interi)`
                          : ""}
                      </span>

                      <div className="payroll-card-actions">
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() =>
                            setExpandedEmployeeId(
                              isExpanded ? null : employee.id
                            )
                          }
                        >
                          {isExpanded
                            ? "Nascondi turni"
                            : `Dettaglio turni (${summary.shiftCount})`}
                        </button>

                        {canHandlePayroll && (
                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() => setEditingRateEmployee(employee)}
                          >
                            Tariffa
                          </button>
                        )}

                        {canHandlePayroll && (
                          <button
                            type="button"
                            className="primary-button"
                            onClick={() => setPayingSummary(summary)}
                          >
                            {paidRecord
                              ? "📄 Ricevuta / Email"
                              : "💶 Paga e ricevuta"}
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="payroll-details">
                        {summary.items.length === 0 ? (
                          <div className="payroll-empty-shifts">
                            Nessun turno registrato per {employee.name} nel
                            periodo selezionato.
                          </div>
                        ) : (
                          <table className="payroll-table">
                            <thead>
                              <tr>
                                <th>Data</th>
                                <th>Orario</th>
                                <th>Reparto</th>
                                <th>Durata</th>
                                <th>Tipo</th>
                                <th className="num">Importo</th>
                              </tr>
                            </thead>
                            <tbody>
                              {summary.items.map((item) => (
                                <tr key={item.id}>
                                  <td>{item.dateLabel}</td>
                                  <td>{item.timeRange}</td>
                                  <td>{item.department}</td>
                                  <td>{item.durationLabel}</td>
                                  <td>{item.tierLabel}</td>
                                  <td className="num">
                                    {formatEuro(item.amount)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {canHandlePayroll && showDefaultsModal && (
        <PayrollDefaultsModal
          defaults={normalizedDefaults}
          onClose={() => setShowDefaultsModal(false)}
          onSave={onSaveDefaults}
        />
      )}

      {canHandlePayroll && editingRateEmployee && (
        <EmployeeRateModal
          employee={editingRateEmployee}
          config={employeePayConfigs[editingRateEmployee.id]}
          defaults={normalizedDefaults}
          onClose={() => setEditingRateEmployee(null)}
          onSave={onSaveEmployeeRate}
        />
      )}

      {canHandlePayroll && payingSummary && activeRange && (
        <PayrollInvoiceModal
          summary={payingSummary}
          range={activeRange}
          periodLabel={periodLabel}
          alreadyPaid={
            paidByPeriodAndEmployee[
              `${periodKey}:${payingSummary.employee.id}`
            ]
          }
          onMarkPaid={handleMarkPaid}
          onQueueEmail={onQueuePayrollEmail}
          onClose={() => setPayingSummary(null)}
        />
      )}
    </main>
  );
}
