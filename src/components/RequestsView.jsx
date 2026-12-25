import { useMemo, useState } from "react";
import { minutesToTime, startOfDay } from "../lib/time.js";
import NewDayOffRequest from "./NewDayOffRequest.jsx";

const REQUEST_TYPE_LABELS = {
  "Day Off": "Giorno libero",
  "Shift Change": "Cambio turno",
  "Shift Swap": "Scambio turno"
};

const REQUEST_STATUS_LABELS = {
  pending: "In attesa",
  approved: "Approvato",
  approvato: "Approvato",
  rejected: "Rifiutato"
};

function requestStatusClass(status) {
  if (status === "approvato" || status === "approved") {
    return "approved";
  }
  return status || "pending";
}

// ============================================================
// REQUESTS VIEW
// ============================================================

export default function RequestsView({
  isManager,
  profile,
  user,
  requests,
  employees,
  shifts,
  onCreateDayOff,
  onApprove,
  onReject
}) {
  const [showNewRequest, setShowNewRequest] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [decision, setDecision] = useState(null);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function employeeName(employeeID) {
    const employee = employees.find((item) => item.authUID === employeeID);
    if (employee) {
      return employee.name;
    }
    return "Dipendente";
  }

  const shiftsForUser = useMemo(() => {
    const matchedEmployee =
      employees.find((item) => item.authUID === user?.uid) ||
      employees.find(
        (item) =>
          item.name.trim().toLowerCase() ===
          profile?.name?.trim().toLowerCase()
      );

    if (!matchedEmployee) {
      return [];
    }

    const today = startOfDay(new Date());
    return shifts
      .filter(
        (shift) =>
          shift.employeeID === matchedEmployee.id && shift.date >= today
      )
      .sort((a, b) => a.date - b.date || a.start - b.start);
  }, [employees, shifts, user, profile]);

  function formatRequestDate(date) {
    if (!date) {
      return "—";
    }

    return date.toLocaleDateString("it-IT", {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  function closeDecisionModal() {
    if (submitting) {
      return;
    }
    setSelectedRequest(null);
    setDecision(null);
    setComment("");
  }

  async function submitDecision() {
    if (!selectedRequest || !decision || submitting) {
      return;
    }

    setSubmitting(true);
    try {
      if (decision === "approve") {
        await onApprove(selectedRequest, comment);
      } else {
        await onReject(selectedRequest, comment);
      }

      setSelectedRequest(null);
      setDecision(null);
      setComment("");
    } catch {
      // Error is already displayed by App.
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="section-content">
      <div className="section-heading">
        <div>
          <h1>{isManager ? "Richieste" : "Le mie richieste"}</h1>
          <p>
            {isManager
              ? "Esamina le richieste dei dipendenti"
              : "Richiedi ferie, cambi o scambi turno"}
          </p>
        </div>

        {!isManager && (
          <button
            className="primary-button"
            onClick={() => setShowNewRequest(true)}
          >
            + Nuova richiesta
          </button>
        )}
      </div>

      {requests.length === 0 ? (
        <div className="empty-panel">
          <div className="coming-icon">🔄</div>
          <h3>Nessuna richiesta</h3>
          <p>
            {isManager
              ? "Non ci sono ancora richieste dai dipendenti."
              : "Non hai ancora inviato nessuna richiesta."}
          </p>
        </div>
      ) : (
        <div className="requests-list">
          {requests.map((request) => (
            <div className="request-card" key={request.id}>
              <div className="request-main">
                <div className="request-top">
                  <div>
                    <span className="request-type">
                      {REQUEST_TYPE_LABELS[request.type] || request.type}
                    </span>

                    {isManager && (
                      <h3>{employeeName(request.employeeID)}</h3>
                    )}
                  </div>

                  <span
                    className={`request-status ${requestStatusClass(
                      request.status
                    )}`}
                  >
                    {REQUEST_STATUS_LABELS[request.status] || request.status}
                  </span>
                </div>

                <div className="request-date">
                  <strong>Data richiesta</strong>
                  <span>{formatRequestDate(request.requestedDate)}</span>
                </div>

                {request.type === "Shift Swap" && (
                  <div className="request-date">
                    <strong>
                      {isManager
                        ? `Turno di ${employeeName(request.employeeID)}`
                        : "Il tuo turno"}
                    </strong>

                    <span>
                      {(() => {
                        const ownShift = shifts.find(
                          (shift) => shift.id === request.shiftID
                        );
                        if (!ownShift) {
                          return "—";
                        }
                        return (
                          <>
                            {formatRequestDate(ownShift.date)}
                            {" · "}
                            {minutesToTime(ownShift.start)}
                            {"–"}
                            {minutesToTime(ownShift.end)}
                            {" · "}
                            {ownShift.department}
                          </>
                        );
                      })()}
                    </span>

                    <strong>Scambia con</strong>
                    <span>
                      {(() => {
                        const replacementEmployee = employees.find(
                          (employee) =>
                            employee.id === request.replacementEmployeeID
                        );
                        return replacementEmployee
                          ? replacementEmployee.name
                          : "—";
                      })()}
                    </span>

                    <strong>Turno proposto</strong>
                    <span>
                      {(() => {
                        const replacementShift = shifts.find(
                          (shift) => shift.id === request.replacementShiftID
                        );
                        if (!replacementShift) {
                          return "—";
                        }
                        return (
                          <>
                            {formatRequestDate(replacementShift.date)}
                            {" · "}
                            {minutesToTime(replacementShift.start)}
                            {"–"}
                            {minutesToTime(replacementShift.end)}
                            {" · "}
                            {replacementShift.department}
                          </>
                        );
                      })()}
                    </span>
                  </div>
                )}

                {request.type === "Shift Change" && (
                  <div className="request-date">
                    <strong>Turno attuale</strong>
                    <span>
                      {(() => {
                        const currentShift = shifts.find(
                          (shift) => shift.id === request.shiftID
                        );
                        if (!currentShift) {
                          return "—";
                        }
                        return (
                          <>
                            {minutesToTime(currentShift.start)}
                            {"–"}
                            {minutesToTime(currentShift.end)}
                          </>
                        );
                      })()}
                    </span>

                    <strong>Orario richiesto</strong>
                    <span>
                      {request.proposedStart !== null
                        ? minutesToTime(request.proposedStart)
                        : "—"}
                      {"–"}
                      {request.proposedEnd !== null
                        ? minutesToTime(request.proposedEnd)
                        : "—"}
                    </span>
                  </div>
                )}

                {request.reason && (
                  <div className="request-reason">
                    <strong>Motivo</strong>
                    <p>{request.reason}</p>
                  </div>
                )}

                {request.managerComment && (
                  <div className="manager-comment">
                    <strong>Commento del manager</strong>
                    <p>{request.managerComment}</p>
                  </div>
                )}
              </div>

              {isManager && request.status === "pending" && (
                <div className="request-actions">
                  <button
                    className="reject-request-button"
                    onClick={() => {
                      setSelectedRequest(request);
                      setDecision("reject");
                      setComment("");
                    }}
                  >
                    Rifiuta
                  </button>

                  <button
                    className="approve-request-button"
                    onClick={() => {
                      setSelectedRequest(request);
                      setDecision("approve");
                      setComment("");
                    }}
                  >
                    Approva
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* NEW REQUEST */}
      {showNewRequest && (
        <NewDayOffRequest
          shifts={shiftsForUser}
          allShifts={shifts}
          employees={employees}
          user={user}
          onClose={() => setShowNewRequest(false)}
          onSubmit={async ({
            shift,
            requestType,
            newStart,
            newEnd,
            swapEmployeeID,
            swapShiftID,
            reason
          }) => {
            await onCreateDayOff({
              shift,
              requestType,
              newStart,
              newEnd,
              swapEmployeeID,
              swapShiftID,
              reason
            });
            setShowNewRequest(false);
          }}
        />
      )}

      {/* MANAGER DECISION */}
      {selectedRequest && decision && (
        <div
          className="modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeDecisionModal();
            }
          }}
        >
          <div
            className="modal small-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="decision-modal-title"
          >
            <div className="modal-header">
              <div>
                <h2 id="decision-modal-title">
                  {decision === "approve"
                    ? "Approva richiesta"
                    : "Rifiuta richiesta"}
                </h2>

                <p>
                  {employeeName(selectedRequest.employeeID)}
                  {" · "}
                  {REQUEST_TYPE_LABELS[selectedRequest.type] ||
                    selectedRequest.type}
                </p>
              </div>

              <button
                className="close-button"
                onClick={closeDecisionModal}
                disabled={submitting}
                aria-label="Chiudi"
              >
                ×
              </button>
            </div>

            <div className="form">
              {selectedRequest.type === "Shift Swap" ? (
                <div className="decision-information">
                  <strong>
                    Turno di {employeeName(selectedRequest.employeeID)}
                  </strong>
                  <span>
                    {(() => {
                      const ownShift = shifts.find(
                        (shift) => shift.id === selectedRequest.shiftID
                      );
                      if (!ownShift) {
                        return "—";
                      }
                      return (
                        <>
                          {formatRequestDate(ownShift.date)}
                          {" · "}
                          {minutesToTime(ownShift.start)}
                          {"–"}
                          {minutesToTime(ownShift.end)}
                          {" · "}
                          {ownShift.department}
                        </>
                      );
                    })()}
                  </span>

                  <strong>Scambia con</strong>
                  <span>
                    {(() => {
                      const replacementEmployee = employees.find(
                        (employee) =>
                          employee.id === selectedRequest.replacementEmployeeID
                      );
                      return replacementEmployee
                        ? replacementEmployee.name
                        : "—";
                    })()}
                  </span>

                  <strong>Turno proposto</strong>
                  <span>
                    {(() => {
                      const replacementShift = shifts.find(
                        (shift) =>
                          shift.id === selectedRequest.replacementShiftID
                      );
                      if (!replacementShift) {
                        return "—";
                      }
                      return (
                        <>
                          {formatRequestDate(replacementShift.date)}
                          {" · "}
                          {minutesToTime(replacementShift.start)}
                          {"–"}
                          {minutesToTime(replacementShift.end)}
                          {" · "}
                          {replacementShift.department}
                        </>
                      );
                    })()}
                  </span>
                </div>
              ) : (
                <div className="decision-information">
                  <strong>Data richiesta</strong>
                  <span>
                    {formatRequestDate(selectedRequest.requestedDate)}
                  </span>
                </div>
              )}

              <label>
                Commento del manager
                <span className="label-help">Opzionale</span>
                <textarea
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="Aggiungi un commento..."
                  rows="4"
                  disabled={submitting}
                />
              </label>

              <div className="form-actions">
                <div />
                <div className="right-actions">
                  <button
                    className="secondary-button"
                    onClick={closeDecisionModal}
                    disabled={submitting}
                  >
                    Annulla
                  </button>

                  <button
                    className={
                      decision === "approve"
                        ? "approve-request-button"
                        : "reject-request-button"
                    }
                    onClick={submitDecision}
                    disabled={submitting}
                  >
                    {submitting
                      ? "Salvataggio..."
                      : decision === "approve"
                        ? "Approva"
                        : "Rifiuta"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
