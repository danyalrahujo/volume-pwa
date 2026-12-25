import { useState } from "react";
import { durationMinutes, durationText, minutesToTime } from "../lib/time.js";
import { useLanguage } from "../lib/useLanguage.js";
import TimeOptions from "./TimeOptions.jsx";

function ShiftPresetEditor({ preset, onClose, onSave }) {
  const { t } = useLanguage();
  const [name, setName] = useState(preset?.name || "");
  const [department, setDepartment] = useState(preset?.department || "Bar");
  const [start, setStart] = useState(preset?.start ?? 1020);
  const [end, setEnd] = useState(preset?.end ?? 150);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const presetDuration = durationMinutes(Number(start), Number(end));
  const presetTooLong = presetDuration > 16 * 60;

  async function save() {
    if (saving) {
      return;
    }

    if (!name.trim()) {
      setFormError(t("presets.nameRequired"));
      return;
    }

    if (presetTooLong) {
      setFormError(t("presets.tooLongAlert"));
      return;
    }

    setFormError("");
    setSaving(true);
    try {
      await onSave({
        id: preset?.id,
        name: name.trim(),
        department,
        start: Number(start),
        end: Number(end),
        active: preset?.active !== false
      });
    } catch {
      setFormError(
        preset?.id ? t("presets.errorUpdate") : t("presets.errorCreate")
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2>{preset ? t("presets.editTitle") : t("presets.newTitle")}</h2>

          <button
            className="icon-button"
            onClick={onClose}
            disabled={saving}
            aria-label={t("common.close")}
          >
            ✕
          </button>
        </div>

        {formError && (
          <div
            className="error-message"
            role="alert"
            style={{ marginBottom: "16px" }}
          >
            {formError}
          </div>
        )}

        <div className="form-group">
          <label>{t("presets.nameLabel")}</label>

          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t("presets.namePlaceholder")}
          />
        </div>

        <div className="form-group">
          <label>{t("presets.departmentLabel")}</label>

          <select
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
          >
            <option value="Bar">Bar</option>
            <option value="Sala">Sala</option>
            <option value="Piattini">Piattini</option>
            <option value="Preparazione/Ricevimento">
              Preparazione/Ricevimento
            </option>
          </select>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>{t("shiftEditor.start")}</label>
            <select
              value={start}
              onChange={(event) => setStart(Number(event.target.value))}
            >
              <TimeOptions />
            </select>
          </div>

          <div className="form-group">
            <label>{t("shiftEditor.end")}</label>
            <select
              value={end}
              onChange={(event) => setEnd(Number(event.target.value))}
            >
              <TimeOptions />
            </select>
          </div>
        </div>

        <div className="duration-box">
          {t("presets.durationPrefix")}{" "}
          <strong>{durationText(Number(start), Number(end))}</strong>
          {presetTooLong && (
            <span className="duration-warning">
              {" "}
              {t("shiftEditor.tooLong")}
            </span>
          )}
        </div>

        <div className="modal-actions">
          <button
            className="secondary-button"
            onClick={onClose}
            disabled={saving}
          >
            {t("common.cancel")}
          </button>

          <button
            className="primary-button"
            onClick={save}
            disabled={saving || !name.trim() || presetTooLong}
          >
            {saving ? t("common.saving") : t("common.save")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ShiftPresetsView({
  shiftPresets,
  onAddPreset,
  onUpdatePreset,
  onDeletePreset
}) {
  const { t } = useLanguage();
  const [showEditor, setShowEditor] = useState(false);
  const [editingPreset, setEditingPreset] = useState(null);

  function openAddPreset() {
    setEditingPreset(null);
    setShowEditor(true);
  }

  function openEditPreset(preset) {
    setEditingPreset(preset);
    setShowEditor(true);
  }

  async function removePreset(presetID) {
    await onDeletePreset(presetID);
  }

  return (
    <main className="preset-page">
      <div className="preset-page-header">
        <div className="preset-page-title">
          <h1>{t("presets.title")}</h1>
          <p>{t("presets.subtitle")}</p>
        </div>

        <button
          className="primary-button preset-add-button"
          onClick={openAddPreset}
        >
          {t("presets.add")}
        </button>
      </div>

      <section className="preset-card">
        <div className="preset-card-header">
          <div>
            <h2>{t("presets.configuredTitle")}</h2>
            <p>{t("presets.configuredSubtitle")}</p>
          </div>

          <span className="preset-count">
            {shiftPresets.length}{" "}
            {shiftPresets.length === 1
              ? t("common.shiftSingular")
              : t("common.shiftPlural")}
          </span>
        </div>

        {shiftPresets.length === 0 ? (
          <div className="preset-empty">
            <div className="preset-empty-icon">⚙️</div>
            <h3>{t("presets.emptyTitle")}</h3>
            <p>{t("presets.emptyBody")}</p>

            <button className="primary-button" onClick={openAddPreset}>
              {t("presets.createFirst")}
            </button>
          </div>
        ) : (
          <div className="preset-list">
            {shiftPresets.map((preset) => (
              <div key={preset.id} className="preset-row">
                <div className="preset-main">
                  <div className="preset-title">{preset.name}</div>
                  <div className="preset-department">
                    {t("presets.departmentPrefix")}{" "}
                    <span>{preset.department}</span>
                  </div>
                </div>

                <div className="preset-time">
                  <div className="preset-hours">
                    {minutesToTime(preset.start)}
                    <span>→</span>
                    {minutesToTime(preset.end)}
                  </div>
                  <div className="preset-duration">
                    {t("presets.durationPrefix")}{" "}
                    {durationText(preset.start, preset.end)}
                  </div>
                </div>

                <div className="preset-actions">
                  <button
                    className="secondary-button"
                    onClick={() => openEditPreset(preset)}
                  >
                    {t("common.edit")}
                  </button>

                  <button
                    className="danger-button"
                    onClick={() => removePreset(preset.id)}
                  >
                    {t("common.delete")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {showEditor && (
        <ShiftPresetEditor
          preset={editingPreset}
          onClose={() => {
            setShowEditor(false);
            setEditingPreset(null);
          }}
          onSave={async (presetData) => {
            if (presetData.id) {
              await onUpdatePreset(presetData.id, presetData);
            } else {
              await onAddPreset(presetData);
            }
            setShowEditor(false);
            setEditingPreset(null);
          }}
        />
      )}
    </main>
  );
}
