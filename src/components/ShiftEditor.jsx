import { useState } from "react";
import {
  durationMinutes,
  durationText,
  formatDateInput,
  minutesToTime
} from "../lib/time.js";
import TimeOptions from "./TimeOptions.jsx";

const DEPARTMENTS = [
  "Bar",
  "Sala",
  "Piattini",
  "Preparazione/Ricevimento"
];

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
  const [employeeID, setEmployeeID] = useState(shift?.employeeID || "");
  const [selectedDate, setSelectedDate] = useState(
    formatDateInput(shift?.date || date)
  );
  const [selectedDates, setSelectedDates] = useState(
    shift ? [formatDateInput(shift.date || date)] : [formatDateInput(date)]
  );
  const [hasAddedMultipleDates, setHasAddedMultipleDates] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState("");
  const [start, setStart] = useState(shift?.start ?? 780);
  const [end, setEnd] = useState(shift?.end ?? 1320);
  const [departments, setDepartments] = useState(
    shift?.departments || [shift?.department || defaultDepartment || "Bar"]
  );
  const [saving, setSaving] = useState(false);

  const activePresets = shiftPresets.filter((preset) => preset.active !== false);
  const shiftDuration = durationMinutes(Number(start), Number(end));
  const tooLong = shiftDuration > 16 * 60;
  const hasValidDates = shift
    ? Boolean(selectedDate)
    : selectedDates.length > 0;

  function handleDateInputChange(nextDate) {
    setSelectedDate(nextDate);
    // If the manager hasn't explicitly built a multi-date list yet, keep the
    // single selected date in sync so changing the date picker and clicking
    // Save never silently saves the previous date.
    if (!shift && !hasAddedMultipleDates) {
      setSelectedDates(nextDate ? [nextDate] : []);
    }
  }

  function handleAddDateChip() {
    if (!selectedDate) {
      return;
    }
    setHasAddedMultipleDates(true);
    setSelectedDates((current) =>
      current.includes(selectedDate) ? current : [...current, selectedDate]
    );
  }

  async function save() {
    if (saving || !employeeID || departments.length === 0 || !hasValidDates || tooLong) {
      return;
    }

    const datesToSave = shift ? [selectedDate] : selectedDates;
    const parsedDates = datesToSave.map(
      (dateValue) => new Date(`${dateValue}T00:00:00`)
    );

    setSaving(true);
    try {
      await onSave({
        employeeID,
        date: parsedDates[0],
        dates: parsedDates,
        start: Number(start),
        end: Number(end),
        department: departments[0],
        departments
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
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shift-editor-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="shift-editor-title">
              {shift ? "Modifica turno" : "Aggiungi turno"}
            </h2>
            <p>
              {shift
                ? "Aggiorna l’orario ufficiale"
                : "Crea un nuovo turno ufficiale"}
            </p>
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
          <label>
            DIPENDENTE
            <select
              value={employeeID}
              onChange={(event) => setEmployeeID(event.target.value)}
              disabled={saving}
            >
              <option value="">— Seleziona dipendente —</option>
              {employees.map((employee) => (
                <option value={employee.id} key={employee.id}>
                  {employee.name}
                </option>
              ))}
            </select>
          </label>

          {/* SHIFT PRESET */}
          {!shift && (
            <label>
              TURNO PREDEFINITO
              <select
                value={selectedPreset}
                onChange={(event) => {
                  const presetId = event.target.value;
                  setSelectedPreset(presetId);

                  const preset = activePresets.find(
                    (item) => item.id === presetId
                  );
                  if (preset) {
                    setStart(Number(preset.start));
                    setEnd(Number(preset.end));
                    if (preset.department) {
                      setDepartments([preset.department]);
                    }
                  }
                }}
                disabled={saving}
              >
                <option value="">— Seleziona turno —</option>
                {activePresets.map((preset) => (
                  <option value={preset.id} key={preset.id}>
                    {preset.name}
                    {" — "}
                    {minutesToTime(preset.start)}
                    {" → "}
                    {minutesToTime(preset.end)}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label>
            DATA
            <input
              type="date"
              value={selectedDate}
              onChange={(event) => handleDateInputChange(event.target.value)}
              disabled={saving}
            />
          </label>

          {!shift && (
            <div className="form-group">
              <button
                type="button"
                className="secondary-button"
                onClick={handleAddDateChip}
                disabled={saving || !selectedDate}
              >
                ＋ Aggiungi un’altra data
              </button>

              <label style={{ marginTop: "12px" }}>DATE SELEZIONATE</label>

              <div className="selected-dates">
                {selectedDates.map((dateValue) => (
                  <div key={dateValue} className="selected-date">
                    <span>{dateValue}</span>
                    <button
                      type="button"
                      disabled={saving}
                      aria-label={`Rimuovi ${dateValue}`}
                      onClick={() => {
                        setHasAddedMultipleDates(true);
                        setSelectedDates((current) =>
                          current.filter((item) => item !== dateValue)
                        );
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <label>
            DIPARTIMENTI
            <div className="form-checkboxes">
              {DEPARTMENTS.map((item) => (
                <label key={item}>
                  <input
                    type="checkbox"
                    checked={departments.includes(item)}
                    disabled={saving}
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
              onChange={(event) => setStart(Number(event.target.value))}
              disabled={saving}
            >
              <TimeOptions />
            </select>
          </label>

          <label>
            Fine
            <select
              value={end}
              onChange={(event) => setEnd(Number(event.target.value))}
              disabled={saving}
            >
              <TimeOptions />
            </select>
          </label>

          <div className="duration-box">
            <span>Durata</span>
            <strong>{durationText(Number(start), Number(end))}</strong>
            {tooLong && (
              <span className="duration-warning">
                {" "}— troppo lunga (massimo 16 ore)
              </span>
            )}
          </div>

          <div className="form-actions">
            {shift ? (
              <button
                className="delete-button"
                onClick={() => onDelete(shift)}
                disabled={saving}
              >
                Elimina turno
              </button>
            ) : (
              <div />
            )}

            <div className="right-actions">
              <button
                className="secondary-button"
                onClick={onClose}
                disabled={saving}
              >
                Annulla
              </button>

              <button
                className="primary-button"
                onClick={save}
                disabled={
                  saving ||
                  !employeeID ||
                  departments.length === 0 ||
                  !hasValidDates ||
                  tooLong
                }
              >
                {saving ? "Salvataggio..." : "Salva"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
