import { useMemo, useState } from "react";
import {
  durationMinutes,
  durationText,
  minutesToTime
} from "../lib/time.js";
import {
  getEligibleSwapShifts,
  isProposedTimeUpcoming
} from "../lib/shiftRequests.js";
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
  currentEmployeeId = null,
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

  const swapShifts = useMemo(() => {
    return getEligibleSwapShifts(
      allShifts,
      swapEmployeeID,
      selectedShiftID,
      new Date()
    );
  }, [allShifts, swapEmployeeID, selectedShiftID]);

  const swapColleagues = useMemo(
    () =>
      employees.filter(
        (employee) =>
          employee.id !== currentEmployeeId &&
          employee.authUID !== user?.uid
      ),
    [employees, currentEmployeeId, user?.uid]
  );

  const changeTooLong =
    requestType === "Shift Change" &&
    newStart !== null &&
    newEnd !== null &&
    newStart !== newEnd &&
    durationMinutes(newStart, newEnd) > 16 * 60;

  const changeUnchanged =
    requestType === "Shift Change" &&
    Boolean(selectedShift) &&
    newStart === selectedShift.start &&
    newEnd === selectedShift.end;

  const changeStartInPast =
    requestType === "Shift Change" &&
    Boolean(selectedShift) &&
    newStart !== null &&
    !isProposedTimeUpcoming(selectedShift.date, newStart, new Date());

  function formatShiftDate(date) {
    return date.toLocaleDateString(locale, {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  function handleSelectShift(nextShiftId) {
    setSelectedShiftID(nextShiftId);
    const nextShift = shifts.find((shift) => shift.id === nextShiftId);
    if (nextShift) {
      setNewStart(nextShift.start);
      setNewEnd(nextShift.end);
    } else {
      setNewStart(null);
      setNewEnd(null);
    }
  }

  function handleSelectSwapEmployee(nextEmployeeId) {
    setSwapEmployeeID(nextEmployeeId);
    setSwapShiftID("");
  }

  async function submit() {
    if (
      !selectedShift ||
      saving ||
      changeTooLong ||
      changeUnchanged ||
      changeStartInPast
    ) {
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
    } catch {
      // Error is displayed by App.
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
        aria-labelledby="new-request-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="new-request-title">{t("newRequest.title")}</h2>
            <p>{t("newRequest.subtitle")}</p>
          </div>

          <button
            className="close-button"
            onClick={onClose}
            disabled={saving}
            aria-label={t("common.close")}
          >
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
                  disabled={saving}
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
                  disabled={saving}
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
                  disabled={saving}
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
                  disabled={saving}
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
                      disabled={saving}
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
                      disabled={saving}
                    >
                      <TimeOptions />
                    </select>
                  </label>

                  {newStart !== null && newEnd !== null && newStart !== newEnd && (
                    <div className="duration-box">
                      <span>{t("shiftEditor.duration")}</span>
                      <strong>{durationText(newStart, newEnd)}</strong>
                      {changeTooLong && (
                        <span className="duration-warning">
                          {" "}
                          {t("shiftEditor.tooLong")}
                        </span>
                      )}
                    </div>
                  )}

                  {changeStartInPast && (
                    <div className="error-message" role="alert">
                      {t("newRequest.errorProposedTimePast")}
                    </div>
                  )}

                  {!changeStartInPast && changeUnchanged && (
                    <div className="request-warning">
                      <span>{t("newRequest.errorNoChange")}</span>
                    </div>
                  )}
                </>
              )}

              {requestType === "Shift Swap" && (
                <>
                  <label>
                    {t("requests.swapWith")}
                    <select
                      value={swapEmployeeID}
                      onChange={(event) =>
                        handleSelectSwapEmployee(event.target.value)
                      }
                      disabled={saving}
                    >
                      <option value="">{t("newRequest.chooseEmployee")}</option>
                      {swapColleagues.map((employee) => (
                        <option value={employee.id} key={employee.id}>
                          {employee.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  {swapEmployeeID && (
                    <label>
                      {t("requests.theirShift")}
                      {swapShifts.length === 0 ? (
                        <div className="request-warning">
                          <span>
                            {t("newRequest.noSwapShifts")}
                          </span>
                        </div>
                      ) : (
                        <select
                          value={swapShiftID}
                          onChange={(event) =>
                            setSwapShiftID(event.target.value)
                          }
                          disabled={saving}
                        >
                          <option value="">{t("newRequest.chooseTheirShift")}</option>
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
                      )}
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
                      : requestType === "Shift Swap"
                        ? t("newRequest.reasonPlaceholderSwap")
                        : t("newRequest.reasonPlaceholderDayOff")
                  }
                  rows="4"
                  disabled={saving}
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
                        newStart === newEnd ||
                        changeTooLong ||
                        changeUnchanged ||
                        changeStartInPast)) ||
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
