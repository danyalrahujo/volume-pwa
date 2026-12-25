import { useMemo, useState } from "react";
import {
  durationMinutes,
  durationText,
  minutesToTime,
  startOfDay
} from "../lib/time.js";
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
    if (!swapEmployeeID) {
      return [];
    }
    const today = startOfDay(new Date());
    return allShifts
      .filter(
        (shift) =>
          shift.employeeID === swapEmployeeID &&
          shift.id !== selectedShiftID &&
          shift.date >= today
      )
      .sort((a, b) => a.date - b.date || a.start - b.start);
  }, [allShifts, swapEmployeeID, selectedShiftID]);

  const changeTooLong =
    requestType === "Shift Change" &&
    newStart !== null &&
    newEnd !== null &&
    newStart !== newEnd &&
    durationMinutes(newStart, newEnd) > 16 * 60;

  function formatShiftDate(date) {
    return date.toLocaleDateString("it-IT", {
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
    if (!selectedShift || saving || changeTooLong) {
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
            <h2 id="new-request-title">Nuova richiesta</h2>
            <p>Seleziona uno dei tuoi turni programmati</p>
          </div>

          <button
            className="close-button"
            onClick={onClose}
            disabled={saving}
            aria-label="Chiudi"
          >
            ×
          </button>
        </div>

        <div className="form">
          {shifts.length === 0 ? (
            <div className="empty-panel">
              <div className="coming-icon">📅</div>
              <h3>Nessun turno programmato</h3>
              <p>
                Al momento non hai turni futuri per cui inviare una richiesta.
              </p>
            </div>
          ) : (
            <>
              <label>
                Seleziona il tuo turno
                <select
                  value={selectedShiftID}
                  onChange={(event) => handleSelectShift(event.target.value)}
                  disabled={saving}
                >
                  <option value="">Scegli un turno...</option>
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
                  <strong>Turno selezionato</strong>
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
                  <span>Giorno libero</span>
                  <small>Richiedi un giorno libero per questo turno</small>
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
                  <span>Cambio turno</span>
                  <small>Richiedi un orario di lavoro diverso</small>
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
                  <span>Scambio turno</span>
                  <small>Scambia questo turno con un altro dipendente</small>
                </button>
              </div>

              {requestType === "Shift Change" && (
                <>
                  <label>
                    Nuovo orario di inizio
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
                    Nuovo orario di fine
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
                      <span>Nuova durata</span>
                      <strong>{durationText(newStart, newEnd)}</strong>
                      {changeTooLong && (
                        <span className="duration-warning">
                          {" "}— troppo lunga (massimo 16 ore)
                        </span>
                      )}
                    </div>
                  )}
                </>
              )}

              {requestType === "Shift Swap" && (
                <>
                  <label>
                    Scambia con
                    <select
                      value={swapEmployeeID}
                      onChange={(event) =>
                        handleSelectSwapEmployee(event.target.value)
                      }
                      disabled={saving}
                    >
                      <option value="">Scegli un dipendente...</option>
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
                      Turno del collega
                      {swapShifts.length === 0 ? (
                        <div className="request-warning">
                          <span>
                            Questo dipendente non ha turni futuri disponibili
                            per lo scambio.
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
                          <option value="">Scegli il suo turno...</option>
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
                Motivo
                <span className="label-help">Opzionale</span>
                <textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder={
                    requestType === "Shift Change"
                      ? "Perché hai bisogno di un orario diverso?"
                      : requestType === "Shift Swap"
                        ? "Aggiungi eventuali dettagli sullo scambio..."
                        : "Perché hai bisogno di questo giorno libero?"
                  }
                  rows="4"
                  disabled={saving}
                />
              </label>

              <div className="request-warning">
                <strong>Importante</strong>
                <span>
                  L’invio di una richiesta non modifica l’orario ufficiale: è
                  necessaria l’approvazione del manager.
                </span>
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
                Annulla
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
                        changeTooLong)) ||
                    (requestType === "Shift Swap" &&
                      (!swapEmployeeID || !swapShiftID))
                  }
                >
                  {saving ? "Invio in corso..." : "Invia richiesta"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
