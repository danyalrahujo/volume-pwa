import { useState } from "react";
import { durationMinutes, durationText, formatDateInput, minutesToTime } from "../lib/time.js";
import TimeOptions from "./TimeOptions.jsx";

// ============================================================
// SHIFT EDITOR
// ============================================================

export default function ShiftEditor({
  shift,
  date,
  defaultDepartment,
  employees,
  shiftPresets,
  onClose,
  onSave,
  onDelete
}) {

  const [employeeID, setEmployeeID] =
    useState(
      shift?.employeeID ||
      ""
    );

    

  const [selectedDate, setSelectedDate] =
  useState(
    formatDateInput(
      shift?.date || date
    )
  );

const [selectedDates, setSelectedDates] =
  useState(
    shift
      ? [formatDateInput(shift.date || date)]
      : [formatDateInput(date)]
  );

const [selectedPreset, setSelectedPreset] =
  useState("");

  const [start, setStart] =
    useState(
      shift?.start ?? 780
    );

  const [end, setEnd] =
    useState(
      shift?.end ?? 1320
    );

   const [departments, setDepartments] =
    useState(
      shift?.departments ||
      [shift?.department || defaultDepartment || "Bar"]
    );


  function save() {

  const datesToSave =
    shift
      ? [selectedDate]
      : selectedDates;

  const parsedDates =
    datesToSave.map(
      (dateValue) =>
        new Date(
          `${dateValue}T00:00:00`
        )
    );

  onSave({

    employeeID,

    date:
      parsedDates[0],

    dates:
      parsedDates,

    start:
      Number(start),

    end:
      Number(end),

    department:
      departments[0],

    departments

  });
}


  return (
    <div className="modal-backdrop">

      <div className="modal">

        <div className="modal-header">

          <div>

            <h2>
              {shift
                ? "Modifica Turno"
                : "Aggiungi turno"}
            </h2>

            <p>
              {shift
                ? "Aggiornare l'orario ufficiale"
                : "Creare un nuovo turno ufficiale"}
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

          <label>

            DIPENDENTE

            <select
              value={employeeID}
              onChange={(event) =>
                setEmployeeID(
                  event.target.value
                )
              }
            >

              <option value="">
                — Seleziona dipendente —
              </option>

              {employees.map(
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


{/* SHIFT PRESET */}

{!shift && (
  <label>

    TURNO PREDEFINITO

    <select
      value={selectedPreset}
      onChange={(event) => {

        const presetId =
          event.target.value;

        setSelectedPreset(
          presetId
        );

        const preset =
          shiftPresets.find(
            (item) =>
              item.id === presetId
          );

        if (preset) {

          setStart(
            Number(preset.start)
          );

          setEnd(
            Number(preset.end)
          );

          if (preset.department) {
            setDepartments([
              preset.department
            ]);
          }
        }
      }}
    >

      <option value="">
        — Seleziona turno —
      </option>

      {shiftPresets.map(
        (preset) => (

          <option
            value={preset.id}
            key={preset.id}
          >
            {preset.name}
            {" — "}
            {minutesToTime(preset.start)}
            {" → "}
            {minutesToTime(preset.end)}
          </option>

        )
      )}

    </select>

  </label>
)}

<label>

  DATE

  <input
    type="date"
    value={selectedDate}
    onChange={(event) =>
      setSelectedDate(
        event.target.value
      )
    }
  />

</label>

{!shift && (
  <div className="form-group">

    <button
      type="button"
      className="secondary-button"
      onClick={() => {

        if (!selectedDate) {
          return;
        }

        if (
          !selectedDates.includes(
            selectedDate
          )
        ) {
          setSelectedDates(
            current => [
              ...current,
              selectedDate
            ]
          );
        }
      }}
    >
      ＋ Aggiungi data
    </button>

    <label style={{ marginTop: "12px" }}>
      DATE SELEZIONATE
    </label>

    <div className="selected-dates">

      {selectedDates.map(
        (dateValue) => (

          <div
            key={dateValue}
            className="selected-date"
          >

            <span>
              {dateValue}
            </span>

            <button
              type="button"
              onClick={() =>
                setSelectedDates(
                  current =>
                    current.filter(
                      date =>
                        date !== dateValue
                    )
                )
              }
            >
              ×
            </button>

          </div>

        )
      )}

    </div>

  </div>
)}




                    <label>
            DIPARTIMENTI

            <div className="form-checkboxes">
              {[
                "Bar",
                "Sala",
                "Piattini",
                "Preparazione/Ricevimento"
              ].map((item) => (
                <label key={item}>
                  <input
                    type="checkbox"
                    checked={departments.includes(item)}
                    onChange={(event) => {
                      setDepartments((current) =>
                        event.target.checked
                          ? [...current, item]
                          : current.filter((value) => value !== item)
                      );
                    }}
                  />
                  {item}
                </label>
              ))}
            </div>
          </label>

          <label>

            Inizio

            <select
              value={start}
              onChange={(event) =>
                setStart(
                  Number(
                    event.target.value
                  )
                )
              }
            >

              <TimeOptions />

            </select>

          </label>


          <label>

            Fine

            <select
              value={end}
              onChange={(event) =>
                setEnd(
                  Number(
                    event.target.value
                  )
                )
              }
            >

              <TimeOptions />

            </select>

          </label>


          <div className="duration-box">

            <span>
              Durata
            </span>

            <strong>
              {durationText(
                Number(start),
                Number(end)
              )}
            </strong>

            {durationMinutes(Number(start), Number(end)) > 16 * 60 && (
              <span className="duration-warning">
                {" "}— troppo lunga (massimo 16 ore)
              </span>
            )}

          </div>


          <div className="form-actions">

            {shift ? (

              <button
                className="delete-button"
                onClick={() =>
                  onDelete(shift)
                }
              >
                Elimina Turno
              </button>

            ) : (

              <div />

            )}

            <div className="right-actions">

              <button
                className="secondary-button"
                onClick={onClose}
              >
                Annulla
              </button>

              <button
                className="primary-button"
                onClick={save}
                disabled={
                  !employeeID ||
                  departments.length === 0 ||
                  durationMinutes(Number(start), Number(end)) > 16 * 60
                }
              >
                Salva
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
