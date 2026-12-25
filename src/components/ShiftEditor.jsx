import { useState } from "react";
import {
  durationMinutes,
  durationText,
  formatDateInput,
  minutesToTime
} from "../lib/time.js";
import { useLanguage } from "../lib/useLanguage.js";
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
  const { t } = useLanguage();
  const [employeeID, setEmployeeID] = useState(shift?.employeeID || "");
  const [selectedDate, setSelectedDate] = useState(
    formatDateInput(shift?.date || date)
  );
  const [selectedDates, setSelectedDates] = useState(
    shift ? [formatDateInput(shift.date || date)] : [formatDateInput(date)]
  );
  const [selectedPreset, setSelectedPreset] = useState("");
  const [start, setStart] = useState(shift?.start ?? 780);
  const [end, setEnd] = useState(shift?.end ?? 1320);
  const [departments, setDepartments] = useState(
    shift?.departments || [shift?.department || defaultDepartment || "Bar"]
  );

  function save() {
    const datesToSave = shift ? [selectedDate] : selectedDates;
    const parsedDates = datesToSave.map(
      (dateValue) => new Date(`${dateValue}T00:00:00`)
    );

    onSave({
      employeeID,
      date: parsedDates[0],
      dates: parsedDates,
      start: Number(start),
      end: Number(end),
      department: departments[0],
      departments
    });
  }

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="modal-header">
          <div>
            <h2>
              {shift ? t("shiftEditor.editTitle") : t("shiftEditor.addTitle")}
            </h2>
            <p>
              {shift
                ? t("shiftEditor.editSubtitle")
                : t("shiftEditor.addSubtitle")}
            </p>
          </div>

          <button className="close-button" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="form">
          <label>
            {t("shiftEditor.employee")}
            <select
              value={employeeID}
              onChange={(event) => setEmployeeID(event.target.value)}
            >
              <option value="">{t("shiftEditor.selectEmployee")}</option>
              {employees.map((employee) => (
                <option value={employee.id} key={employee.id}>
                  {employee.name}
                </option>
              ))}
            </select>
          </label>

          {!shift && (
            <label>
              {t("shiftEditor.preset")}
              <select
                value={selectedPreset}
                onChange={(event) => {
                  const presetId = event.target.value;
                  setSelectedPreset(presetId);

                  const preset = shiftPresets.find(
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
              >
                <option value="">{t("shiftEditor.selectPreset")}</option>
                {shiftPresets.map((preset) => (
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
            {t("shiftEditor.date")}
            <input
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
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
                  if (!selectedDates.includes(selectedDate)) {
                    setSelectedDates((current) => [...current, selectedDate]);
                  }
                }}
              >
                {t("shiftEditor.addDate")}
              </button>

              <label style={{ marginTop: "12px" }}>
                {t("shiftEditor.selectedDates")}
              </label>

              <div className="selected-dates">
                {selectedDates.map((dateValue) => (
                  <div key={dateValue} className="selected-date">
                    <span>{dateValue}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedDates((current) =>
                          current.filter((item) => item !== dateValue)
                        )
                      }
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <label>
            {t("shiftEditor.departments")}
            <div className="form-checkboxes">
              {["Bar", "Sala", "Piattini", "Preparazione/Ricevimento"].map(
                (item) => (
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
                )
              )}
            </div>
          </label>

          <label>
            {t("shiftEditor.start")}
            <select
              value={start}
              onChange={(event) => setStart(Number(event.target.value))}
            >
              <TimeOptions />
            </select>
          </label>

          <label>
            {t("shiftEditor.end")}
            <select
              value={end}
              onChange={(event) => setEnd(Number(event.target.value))}
            >
              <TimeOptions />
            </select>
          </label>

          <div className="duration-box">
            <span>{t("shiftEditor.duration")}</span>
            <strong>{durationText(Number(start), Number(end))}</strong>
            {durationMinutes(Number(start), Number(end)) > 16 * 60 && (
              <span className="duration-warning">
                {" "}
                {t("shiftEditor.tooLong")}
              </span>
            )}
          </div>

          <div className="form-actions">
            {shift ? (
              <button
                className="delete-button"
                onClick={() => onDelete(shift)}
              >
                {t("shiftEditor.deleteShift")}
              </button>
            ) : (
              <div />
            )}

            <div className="right-actions">
              <button className="secondary-button" onClick={onClose}>
                {t("common.cancel")}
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
                {t("common.save")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
