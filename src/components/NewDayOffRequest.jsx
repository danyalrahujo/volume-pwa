import { useEffect, useState } from "react";
import { minutesToTime, startOfDay } from "../lib/time.js";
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
  const [selectedShiftID, setSelectedShiftID] =
    useState("");
    const [requestType, setRequestType] =
  useState("Day Off");
  const [swapEmployeeID, setSwapEmployeeID] =
  useState("");
  const [swapShiftID, setSwapShiftID] =
  useState("");
  const [newStart, setNewStart] =
  useState(null);

const [newEnd, setNewEnd] =
  useState(null);
  const [reason, setReason] =
    useState("");

  const [saving, setSaving] =
    useState(false);

  const selectedShift =
    shifts.find(
      (shift) =>
        shift.id === selectedShiftID
    );
    const swapShifts =
  allShifts
    .filter(
      (shift) =>
        shift.employeeID ===
          swapEmployeeID &&
        shift.date >=
          startOfDay(new Date())
    )
    .sort(
      (a, b) =>
        a.date - b.date ||
        a.start - b.start
    );
    useEffect(() => {
  if (selectedShift) {
    setNewStart(selectedShift.start);
    setNewEnd(selectedShift.end);
  }
}, [selectedShift]);

  function formatShiftDate(date) {
    return date.toLocaleDateString(
      "it-IT",
      {
        weekday: "short",
        day: "numeric",
        month: "long",
        year: "numeric"
      }
    );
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

            <h2>
              New Request
            </h2>

            <p>
              Select one of your scheduled shifts
            </p>

          </div>

          <button
            className="close-button"
            onClick={onClose}
          >
            ×
          </button>

        </div>


        <div className="form">

          {shifts.length === 0 ? (

            <div className="empty-panel">

              <div className="coming-icon">
                📅
              </div>

              <h3>
                No shifts scheduled
              </h3>

              <p>
                You don't currently have
                any upcoming shifts that you
                can request a day off for.
              </p>

            </div>

          ) : (

            <>

              <label>

                Select your shift

                <select
                  value={selectedShiftID}
                  onChange={(event) =>
                    setSelectedShiftID(
                      event.target.value
                    )
                  }
                >

                  <option value="">
                    Choose a shift...
                  </option>

                  {shifts.map(
                    (shift) => (

                      <option
                        value={shift.id}
                        key={shift.id}
                      >

                        {formatShiftDate(
                          shift.date
                        )}

                        {" · "}

                        {minutesToTime(
                          shift.start
                        )}

                        {"–"}

                        {minutesToTime(
                          shift.end
                        )}

                        {" · "}

                        {shift.department}

                      </option>

                    )
                  )}

                </select>

              </label>


              {selectedShift && (

                <div className="decision-information">

                  <strong>
                    Selected shift
                  </strong>

                  <span>

                    {formatShiftDate(
                      selectedShift.date
                    )}

                    {" · "}

                    {minutesToTime(
                      selectedShift.start
                    )}

                    {"–"}

                    {minutesToTime(
                      selectedShift.end
                    )}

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
    onClick={() =>
      setRequestType("Day Off")
    }
  >
    <span>
      Giorno libero
    </span>

    <small>
      Richiedi un giorno libero per questo turno
    </small>
  </button>

  <button
    type="button"
    className={
      requestType === "Shift Change"
        ? "selected-request-type"
        : "request-type-option"
    }
    onClick={() =>
      setRequestType("Shift Change")
    }
  >
    <span>
      Modifica del turno
    </span>

    <small>
      Richiedi orari di lavoro diversi
    </small>
  </button>
  <button
  type="button"
  className={
    requestType === "Shift Swap"
      ? "selected-request-type"
      : "request-type-option"
  }
  onClick={() =>
    setRequestType("Shift Swap")
  }
>
  <span>
    Scambio di turno
  </span>

  <small>
Scambia questo turno con un altro dipendente
  </small>
</button>

</div>


            {requestType === "Shift Change" && (

  <>
    <label>

      Nuovo orario di inizio

      <select
  value={newStart ?? ""}
  onChange={(event) =>
    setNewStart(
      Number(event.target.value)
    )
  }
>
  <TimeOptions />
</select>

    </label>

    <label>

      Nuovo orario di fine

     <select
  value={newEnd ?? ""}
  onChange={(event) =>
    setNewEnd(
      Number(event.target.value)
    )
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
      Scambia con

<select
  value={swapEmployeeID}
  onChange={(event) =>
    setSwapEmployeeID(
      event.target.value
    )
  }
>
  <option value="">
    Scegli un dipendente...
  </option>

  {employees
    .filter(
      (employee) =>
        employee.authUID !== user?.uid
    )
    .map(
      (employee) => (
        <option
          value={employee.id}
          key={employee.id}
        >
          {employee.name}
        </option>
      )
    )}
</select>
    </label>
    {swapEmployeeID && (

  <label>
    Il loro turno

    <select
      value={swapShiftID}
      onChange={(event) =>
        setSwapShiftID(
          event.target.value
        )
      }
    >
      <option value="">
        Scegli il loro turno...
      </option>

      {swapShifts.map(
        (shift) => (
          <option
            value={shift.id}
            key={shift.id}
          >
            {formatShiftDate(
              shift.date
            )}
            {" · "}
            {minutesToTime(
              shift.start
            )}
            {"–"}
            {minutesToTime(
              shift.end
            )}
            {" · "}
            {shift.department}
          </option>
        )
      )}
    </select>

  </label>

)}
  </>
)}

<label>

  Motivo

  <span className="label-help">
    Optional
  </span>

  <textarea
    value={reason}
    onChange={(event) =>
      setReason(
        event.target.value
      )
    }
    placeholder={
      requestType === "Shift Change"
        ? "Perché hai bisogno di orari di lavoro diversi?"
        : "Perché hai bisogno di questo giorno libero?"
    }
    rows="4"
  />

</label>


              <div className="request-warning">

                <strong>
                  Important
                </strong>

                <span>
                  L'invio di una richiesta lo fa
                  non cambiare il funzionario
                  orario. Il direttore deve
                  approvalo prima.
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
                Cancel
              </button>

              {shifts.length > 0 && (

                <button
                  className="primary-button"
                  onClick={submit}
                  disabled={
  saving ||
  !selectedShift ||
  (
    requestType === "Shift Change" &&
    (
      newStart === null ||
      newEnd === null ||
      newStart === newEnd
    )
  ) ||
  (
    requestType === "Shift Swap" &&
    (
      !swapEmployeeID ||
      !swapShiftID
    )
  )
}
                >

                  {saving
                    ? "Submitting..."
                    : "Submit Request"}

                </button>

              )}

            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
