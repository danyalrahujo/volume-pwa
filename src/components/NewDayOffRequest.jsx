import { useState } from "react";
import { minutesToTime, startOfDay } from "../lib/time.js";
import { useLanguage } from "../lib/useLanguage.js";
import TimeOptions from "./TimeOptions.jsx";

// ============================================================
// NEW DAY OFF REQUEST
// ============================================================

export default function NewDayOffRequest({
  shifts,
  allShifts,
  employees,
  user,
  onClose,
  onSubmit
}) {
  const { t, locale } = useLanguage();
  const [selectedShiftID, setSelectedShiftID] = useState("");
  const [requestType, setRequestType] = useState("Day Off");
  const [swapEmployeeID, setSwapEmployeeID] = useState("");
  const [swapShiftID, setSwapShiftID] = useState("");
  const [newStart, setNewStart] = useState(null);
  const [newEnd, setNewEnd] = useState(null);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const selectedShift = shifts.find((shift) => shift.id === selectedShiftID);
  const swapShifts = allShifts
    .filter(
      (shift) =>
        shift.employeeID === swapEmployeeID &&
        shift.date >= startOfDay(new Date())
    )
    .sort((a, b) => a.date - b.date || a.start - b.start);

  function formatShiftDate(date) {
    return date.toLocaleDateString(locale, {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  function handleSelectShift(nextShiftID) {
    setSelectedShiftID(nextShiftID);
    const nextShift = shifts.find((shift) => shift.id === nextShiftID);
    if (nextShift) {
      setNewStart(nextShift.start);
      setNewEnd(nextShift.end);
    }
  }

  async function submit() {
    if (!selectedShift) {
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        shift: selectedShift,
        requestType,
        newStart,
        newEnd,
        swapEmployeeID,
        swapShiftID,
        reason
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop">
      <div className="modal small-modal">
        <div className="modal-header">
          <div>
            <h2>{t("newRequest.title")}</h2>
            <p>{t("newRequest.subtitle")}</p>
          </div>

          <button className="close-button" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="form">
          {shifts.length === 0 ? (
            <div className="empty-panel">
              <div className="coming-icon">📅</div>
              <h3>{t("newRequest.noShiftsTitle")}</h3>
              <p>{t("newRequest.noShiftsBody")}</p>
            </div>
          ) : (
            <>
              <label>
                {t("newRequest.selectShift")}
                <select
                  value={selectedShiftID}
                  onChange={(event) => handleSelectShift(event.target.value)}
                >
                  <option value="">{t("newRequest.chooseShift")}</option>
                  {shifts.map((shift) => (
                    <option value={shift.id} key={shift.id}>
                      {formatShiftDate(shift.date)}
                      {" · "}
                      {minutesToTime(shift.start)}
                      {"–"}
                      {minutesToTime(shift.end)}
                      {" · "}
                      {shift.department}
                    </option>
                  ))}
                </select>
              </label>

              {selectedShift && (
                <div className="decision-information">
                  <strong>{t("newRequest.selectedShift")}</strong>
                  <span>
                    {formatShiftDate(selectedShift.date)}
                    {" · "}
                    {minutesToTime(selectedShift.start)}
                    {"–"}
                    {minutesToTime(selectedShift.end)}
                    {" · "}
                    {selectedShift.department}
                  </span>
                </div>
              )}

              <div className="request-type-selector">
                <button
                  type="button"
                  className={
                    requestType === "Day Off"
                      ? "selected-request-type"
                      : "request-type-option"
                  }
                  onClick={() => setRequestType("Day Off")}
                >
                  <span>{t("requests.typeDayOff")}</span>
                  <small>{t("newRequest.dayOffDesc")}</small>
                </button>

                <button
                  type="button"
                  className={
                    requestType === "Shift Change"
                      ? "selected-request-type"
                      : "request-type-option"
                  }
                  onClick={() => setRequestType("Shift Change")}
                >
                  <span>{t("requests.typeShiftChange")}</span>
                  <small>{t("newRequest.shiftChangeDesc")}</small>
                </button>

                <button
                  type="button"
                  className={
                    requestType === "Shift Swap"
                      ? "selected-request-type"
                      : "request-type-option"
                  }
                  onClick={() => setRequestType("Shift Swap")}
                >
                  <span>{t("requests.typeShiftSwap")}</span>
                  <small>{t("newRequest.shiftSwapDesc")}</small>
                </button>
              </div>

              {requestType === "Shift Change" && (
                <>
                  <label>
                    {t("newRequest.newStart")}
                    <select
                      value={newStart ?? ""}
                      onChange={(event) =>
                        setNewStart(Number(event.target.value))
                      }
                    >
                      <TimeOptions />
                    </select>
                  </label>

                  <label>
                    {t("newRequest.newEnd")}
                    <select
                      value={newEnd ?? ""}
                      onChange={(event) =>
                        setNewEnd(Number(event.target.value))
                      }
                    >
                      <TimeOptions />
                    </select>
                  </label>
                </>
              )}

              {requestType === "Shift Swap" && (
                <>
                  <label>
                    {t("requests.swapWith")}
                    <select
                      value={swapEmployeeID}
                      onChange={(event) => {
                        setSwapEmployeeID(event.target.value);
                        setSwapShiftID("");
                      }}
                    >
                      <option value="">{t("newRequest.chooseEmployee")}</option>
                      {employees
                        .filter((employee) => employee.authUID !== user?.uid)
                        .map((employee) => (
                          <option value={employee.id} key={employee.id}>
                            {employee.name}
                          </option>
                        ))}
                    </select>
                  </label>

                  {swapEmployeeID && (
                    <label>
                      {t("requests.theirShift")}
                      <select
                        value={swapShiftID}
                        onChange={(event) => setSwapShiftID(event.target.value)}
                      >
                        <option value="">
                          {t("newRequest.chooseTheirShift")}
                        </option>
                        {swapShifts.map((shift) => (
                          <option value={shift.id} key={shift.id}>
                            {formatShiftDate(shift.date)}
                            {" · "}
                            {minutesToTime(shift.start)}
                            {"–"}
                            {minutesToTime(shift.end)}
                            {" · "}
                            {shift.department}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </>
              )}

              <label>
                {t("requests.reason")}
                <span className="label-help">{t("common.optional")}</span>
                <textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder={
                    requestType === "Shift Change"
                      ? t("newRequest.reasonPlaceholderChange")
                      : t("newRequest.reasonPlaceholderDayOff")
                  }
                  rows="4"
                />
              </label>

              <div className="request-warning">
                <strong>{t("newRequest.important")}</strong>
                <span>{t("newRequest.warning")}</span>
              </div>
            </>
          )}

          <div className="form-actions">
            <div />
            <div className="right-actions">
              <button
                className="secondary-button"
                onClick={onClose}
                disabled={saving}
              >
                {t("common.cancel")}
              </button>

              {shifts.length > 0 && (
                <button
                  className="primary-button"
                  onClick={submit}
                  disabled={
                    saving ||
                    !selectedShift ||
                    (requestType === "Shift Change" &&
                      (newStart === null ||
                        newEnd === null ||
                        newStart === newEnd)) ||
                    (requestType === "Shift Swap" &&
                      (!swapEmployeeID || !swapShiftID))
                  }
                >
                  {saving ? t("newRequest.submitting") : t("newRequest.submit")}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
