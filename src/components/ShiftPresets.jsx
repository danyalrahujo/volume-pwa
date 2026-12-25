import { useState } from "react";
import { durationMinutes, durationText, minutesToTime } from "../lib/time.js";
import TimeOptions from "./TimeOptions.jsx";

function ShiftPresetEditor({
  preset,
  onClose,
  onSave
}) {

  const [name, setName] =
    useState(
      preset?.name || ""
    );

  const [department, setDepartment] =
    useState(
      preset?.department || "Bar"
    );

  const [start, setStart] =
    useState(
      preset?.start ?? 1020
    );

  const [end, setEnd] =
    useState(
      preset?.end ?? 150
    );

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const presetDuration = durationMinutes(Number(start), Number(end));
  const presetTooLong = presetDuration > 16 * 60;

  async function save() {
    if (saving) {
      return;
    }

    if (!name.trim()) {
      setFormError("Inserisci il nome del turno.");
      return;
    }

    if (presetTooLong) {
      setFormError("La durata supera le 16 ore. Controlla inizio e fine.");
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
      setFormError("Impossibile salvare il turno predefinito. Riprova.");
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

          <h2>
            {preset
              ? "Modifica turno predefinito"
              : "Nuovo turno predefinito"}
          </h2>

          <button
            className="icon-button"
            onClick={onClose}
            disabled={saving}
            aria-label="Chiudi"
          >
            ✕
          </button>

        </div>

        {formError && (
          <div className="error-message" role="alert" style={{ marginBottom: "16px" }}>
            {formError}
          </div>
        )}

        <div className="form-group">

          <label>
            Nome turno
          </label>

          <input
            type="text"
            value={name}
            onChange={(event) =>
              setName(event.target.value)
            }
            placeholder="Es. Bar 1"
          />

        </div>

        <div className="form-group">

          <label>
            Reparto
          </label>

          <select
            value={department}
            onChange={(event) =>
              setDepartment(event.target.value)
            }
          >

            <option value="Bar">
              Bar
            </option>

            <option value="Sala">
              Sala
            </option>

            <option value="Piattini">
              Piattini
            </option>

            <option value="Preparazione/Ricevimento">
              Preparazione/Ricevimento
            </option>

          </select>

        </div>

        <div className="form-row">

          <div className="form-group">

            <label>
              Inizio
            </label>

            <select
              value={start}
              onChange={(event) =>
                setStart(
                  Number(event.target.value)
                )
              }
            >

              <TimeOptions />

            </select>

          </div>

          <div className="form-group">

            <label>
              Fine
            </label>

            <select
              value={end}
              onChange={(event) =>
                setEnd(
                  Number(event.target.value)
                )
              }
            >

              <TimeOptions />

            </select>

          </div>

        </div>

        <div className="duration-box">

          Durata:{" "}

          <strong>
            {durationText(
              Number(start),
              Number(end)
            )}
          </strong>

          {presetTooLong && (
            <span className="duration-warning">
              {" "}— troppo lunga (massimo 16 ore)
            </span>
          )}

        </div>

        <div className="modal-actions">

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
            disabled={saving || !name.trim() || presetTooLong}
          >
            {saving ? "Salvataggio..." : "Salva"}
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
  const [showEditor, setShowEditor] =
    useState(false);

  const [editingPreset, setEditingPreset] =
    useState(null);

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

      {/* PAGE HEADER */}

      <div className="preset-page-header">

        <div className="preset-page-title">

          <h1>
            Turni predefiniti
          </h1>

          <p>
            Gestisci gli orari predefiniti
            per ogni reparto.
          </p>

        </div>

        <button
          className="primary-button preset-add-button"
          onClick={openAddPreset}
        >
          + Aggiungi turno
        </button>

      </div>


      {/* PRESET CARD */}

      <section className="preset-card">

        <div className="preset-card-header">

          <div>

            <h2>
              Orari configurati
            </h2>

            <p>
              Seleziona gli orari che vuoi usare
              quando crei un nuovo turno.
            </p>

          </div>

          <span className="preset-count">

            {shiftPresets.length}{" "}

            {shiftPresets.length === 1
              ? "turno"
              : "turni"}

          </span>

        </div>


        {shiftPresets.length === 0 ? (

          <div className="preset-empty">

            <div className="preset-empty-icon">
              ⚙️
            </div>

            <h3>
              Nessun turno predefinito
            </h3>

            <p>
              Crea il primo turno predefinito
              per velocizzare la gestione del calendario.
            </p>

            <button
              className="primary-button"
              onClick={openAddPreset}
            >
              + Crea il primo turno
            </button>

          </div>

        ) : (

          <div className="preset-list">

            {shiftPresets.map((preset) => (

              <div
                key={preset.id}
                className="preset-row"
              >

                {/* PRESET INFO */}

                <div className="preset-main">

                  <div className="preset-title">
                    {preset.name}
                  </div>

                  <div className="preset-department">
                    Reparto:{" "}
                    <span>
                      {preset.department}
                    </span>
                  </div>

                </div>


                {/* TIME */}

                <div className="preset-time">

                  <div className="preset-hours">

                    {minutesToTime(
                      preset.start
                    )}

                    <span>
                      →
                    </span>

                    {minutesToTime(
                      preset.end
                    )}

                  </div>

                  <div className="preset-duration">

                    Durata:{" "}
                    {durationText(
                      preset.start,
                      preset.end
                    )}

                  </div>

                </div>


                {/* ACTIONS */}

                <div className="preset-actions">

                  <button
                    className="secondary-button"
                    onClick={() =>
                      openEditPreset(
                        preset
                      )
                    }
                  >
                    Modifica
                  </button>

                  <button
                    className="danger-button"
                    onClick={() =>
                      removePreset(
                        preset.id
                      )
                    }
                  >
                    Elimina
                  </button>

                </div>

              </div>

            ))}

          </div>

        )}

      </section>


      {/* EDITOR */}

      {showEditor && (

        <ShiftPresetEditor
          preset={editingPreset}

          onClose={() => {
            setShowEditor(false);
            setEditingPreset(null);
          }}

          onSave={async (presetData) => {

            if (presetData.id) {

              await onUpdatePreset(
                presetData.id,
                presetData
              );

            } else {

              await onAddPreset(
                presetData
              );

            }

            setShowEditor(false);
            setEditingPreset(null);

          }}
        />

      )}

    </main>
  );
}
