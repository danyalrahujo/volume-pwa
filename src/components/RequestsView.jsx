import { useState } from "react";
import { minutesToTime, startOfDay } from "../lib/time.js";
import NewDayOffRequest from "./NewDayOffRequest.jsx";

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

  const [showNewRequest, setShowNewRequest] =
    useState(false);

  const [selectedRequest, setSelectedRequest] =
    useState(null);

  const [decision, setDecision] =
    useState(null);

  const [comment, setComment] =
    useState("");


function employeeName(employeeID) {

  const employee =
    employees.find(
      (item) =>
        item.authUID === employeeID
    );

  if (employee) {
    return employee.name;
  }

  return "Employee";
}
    const shiftsForUser =
    shifts
      .filter((shift) => {

        const employee =
          employees.find(
            (item) =>
              item.authUID === user?.uid
          );

        if (employee) {
          return (
            shift.employeeID ===
            employee.id
          );
        }

        const profileEmployee =
          employees.find(
            (item) =>
              item.name
                .trim()
                .toLowerCase() ===
              profile?.name
                ?.trim()
                .toLowerCase()
          );

        return (
          profileEmployee &&
          shift.employeeID ===
            profileEmployee.id
        );
      })
      .filter((shift) => {

        const today =
          startOfDay(
            new Date()
          );

        return (
          shift.date >= today
        );
      })
      .sort(
        (a, b) =>
          a.date - b.date ||
          a.start - b.start
      );


  function formatRequestDate(date) {

    if (!date) {
      return "—";
    }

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


  async function submitDecision() {

    if (
      !selectedRequest ||
      !decision
    ) {
      return;
    }

    try {

      if (
        decision ===
        "approve"
      ) {

        await onApprove(
          selectedRequest,
          comment
        );

      } else {

        await onReject(
          selectedRequest,
          comment
        );
      }

      setSelectedRequest(null);
      setDecision(null);
      setComment("");

    } catch {

      // Error is already displayed by App.
    }
  }


  return (
    <main className="section-content">

      <div className="section-heading">

        <div>

          <h1>
            {isManager
              ? "Richieste"
              : "Le mie richieste"}
          </h1>

          <p>
            {isManager
              ? "Esaminare le richieste dei dipendenti"
              : "Richiedi ferie o modifiche"}
          </p>

        </div>

        {!isManager && (

          <button
            className="primary-button"
            onClick={() =>
              setShowNewRequest(true)
            }
          >
            + Nuova richiesta
          </button>

        )}

      </div>


      {requests.length === 0 ? (

        <div className="empty-panel">

          <div className="coming-icon">
            🔄
          </div>

          <h3>
            Nessuna richiesta
          </h3>

          <p>
            {isManager
              ? "There are no employee requests yet."
              : "You haven't submitted any requests yet."}
          </p>

        </div>

      ) : (

        <div className="requests-list">

          {requests.map(
            (request) => (

              <div
                className="request-card"
                key={request.id}
              >

                <div className="request-main">

                  <div className="request-top">

                    <div>

                      <span className="request-type">
                        {{
                          "Day Off": "Giorno libero",
                          "Shift Change": "Cambio turno",
                          "Shift Swap": "Scambio turno"
                        }[request.type] || request.type}
                      </span>

                      {isManager && (

                        <h3>
                          {
                            employeeName(
                              request.employeeID
                            )
                          }
                        </h3>

                      )}

                    </div>

                    <span
                      className={
                        `request-status ${request.status}`
                      }
                    >
                      {{
                        pending: "In attesa",
                        approved: "Approvato",
                        rejected: "Rifiutato"
                      }[request.status] || request.status}
                    </span>

                  </div>


                  <div className="request-date">

                    <strong>
                      Data richiesta
                    </strong>

                    <span>
                      {
                        formatRequestDate(
                          request.requestedDate
                        )
                      }
                    </span>

                  </div>
                  {request.type === "Shift Swap" && (

  <div className="request-date">

    <strong>
      {isManager
        ? `${employeeName(request.employeeID)}'s shift`
        : "Your shift"}
    </strong>

    <span>
      {(() => {

        const ownShift =
          shifts.find(
            (shift) =>
              shift.id ===
              request.shiftID
          );

        if (!ownShift) {
          return "—";
        }

        return (
          <>
            {formatRequestDate(
              ownShift.date
            )}
            {" · "}
            {minutesToTime(
              ownShift.start
            )}
            {"–"}
            {minutesToTime(
              ownShift.end
            )}
            {" · "}
            {ownShift.department}
          </>
        );

      })()}
    </span>


    <strong>
      Scambia con
    </strong>

    <span>
      {(() => {

        const replacementEmployee =
          employees.find(
            (employee) =>
              employee.id ===
              request.replacementEmployeeID
          );

        return replacementEmployee
          ? replacementEmployee.name
          : "—";

      })()}
    </span>


    <strong>
      Il loro turno
    </strong>

    <span>
      {(() => {

        const replacementShift =
          shifts.find(
            (shift) =>
              shift.id ===
              request.replacementShiftID
          );

        if (!replacementShift) {
          return "—";
        }

        return (
          <>
            {formatRequestDate(
              replacementShift.date
            )}
            {" · "}
            {minutesToTime(
              replacementShift.start
            )}
            {"–"}
            {minutesToTime(
              replacementShift.end
            )}
            {" · "}
            {replacementShift.department}
          </>
        );

      })()}
    </span>

  </div>

)}
                  {isManager &&
  request.type === "Shift Change" && (

    <div className="request-date">

      <strong>
        Turno attuale
      </strong>

      <span>
        {(() => {

          const currentShift =
            shifts.find(
              (shift) =>
                shift.id ===
                request.shiftID
            );

          if (!currentShift) {
            return "—";
          }

          return (
            <>
              {minutesToTime(
                currentShift.start
              )}
              {"–"}
              {minutesToTime(
                currentShift.end
              )}
            </>
          );

        })()}
      </span>

      <strong>
        Turno richiesto
      </strong>

      <span>
        {request.proposedStart !== null
          ? minutesToTime(
              request.proposedStart
            )
          : "—"}
        {"–"}
        {request.proposedEnd !== null
          ? minutesToTime(
              request.proposedEnd
            )
          : "—"}
      </span>

    </div>

)}


                  {request.reason && (

                    <div className="request-reason">

                      <strong>
                        Motivo
                      </strong>

                      <p>
                        {request.reason}
                      </p>

                    </div>

                  )}


                  {request.managerComment && (

                    <div className="manager-comment">

                      <strong>
                        Commento del manager
                      </strong>

                      <p>
                        {request.managerComment}
                      </p>

                    </div>

                  )}

                </div>


                {isManager &&
                  request.status ===
                    "pending" && (

                    <div className="request-actions">

                      <button
                        className="reject-request-button"
                        onClick={() => {

                          setSelectedRequest(
                            request
                          );

                          setDecision(
                            "reject"
                          );

                          setComment("");

                        }}
                      >
                        Rifiuta
                      </button>

                      <button
                        className="approve-request-button"
                        onClick={() => {

                          setSelectedRequest(
                            request
                          );

                          setDecision(
                            "approve"
                          );

                          setComment("");

                        }}
                      >
                        Approva
                      </button>

                    </div>

                  )}

              </div>

            )
          )}

        </div>

      )}


      {/* NEW REQUEST */}

     {showNewRequest && (

  <NewDayOffRequest
  shifts={shiftsForUser}
  allShifts={shifts}
  employees={employees}
  user={user}
    onClose={() =>
      setShowNewRequest(
        false
      )
    }
          onSubmit={
  async ({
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

    setShowNewRequest(
      false
    );
  }
}
        />

      )}


      {/* MANAGER DECISION */}

      {selectedRequest &&
        decision && (

          <div className="modal-backdrop">

            <div className="modal small-modal">

              <div className="modal-header">

                <div>

                  <h2>
                    {decision ===
                    "approve"
                      ? "Approve Request"
                      : "Reject Request"}
                  </h2>

                  <p>
                    {
                      employeeName(
                        selectedRequest.employeeID
                      )
                    }
                    {" · "}
                    {selectedRequest.type}
                  </p>

                </div>

                <button
                  className="close-button"
                  onClick={() => {

                    setSelectedRequest(
                      null
                    );

                    setDecision(
                      null
                    );

                  }}
                >
                  ×
                </button>

              </div>


              <div className="form">

               {selectedRequest.type === "Shift Swap" ? (

  <div className="decision-information">

    <strong>
      {employeeName(selectedRequest.employeeID)}'s shift
    </strong>

    <span>
      {(() => {

        const ownShift =
          shifts.find(
            (shift) =>
              shift.id ===
              selectedRequest.shiftID
          );

        if (!ownShift) {
          return "—";
        }

        return (
          <>
            {formatRequestDate(
              ownShift.date
            )}
            {" · "}
            {minutesToTime(
              ownShift.start
            )}
            {"–"}
            {minutesToTime(
              ownShift.end
            )}
            {" · "}
            {ownShift.department}
          </>
        );

      })()}
    </span>


    <strong>
      Scambia con
    </strong>

    <span>
      {(() => {

        const replacementEmployee =
          employees.find(
            (employee) =>
              employee.id ===
              selectedRequest.replacementEmployeeID
          );

        return replacementEmployee
          ? replacementEmployee.name
          : "—";

      })()}
    </span>


    <strong>
      Their shift
    </strong>

    <span>
      {(() => {

        const replacementShift =
          shifts.find(
            (shift) =>
              shift.id ===
              selectedRequest.replacementShiftID
          );

        if (!replacementShift) {
          return "—";
        }

        return (
          <>
            {formatRequestDate(
              replacementShift.date
            )}
            {" · "}
            {minutesToTime(
              replacementShift.start
            )}
            {"–"}
            {minutesToTime(
              replacementShift.end
            )}
            {" · "}
            {replacementShift.department}
          </>
        );

      })()}
    </span>

  </div>

) : (

  <div className="decision-information">

    <strong>
      Requested date
    </strong>

    <span>
      {
        formatRequestDate(
          selectedRequest.requestedDate
        )
      }
    </span>

  </div>

)}


                <label>

                  Manager comment
                  <span className="label-help">
                    Optional
                  </span>

                  <textarea
                    value={comment}
                    onChange={(event) =>
                      setComment(
                        event.target.value
                      )
                    }
                    placeholder="Add a comment..."
                    rows="4"
                  />

                </label>


                <div className="form-actions">

                  <div />

                  <div className="right-actions">

                    <button
                      className="secondary-button"
                      onClick={() => {

                        setSelectedRequest(
                          null
                        );

                        setDecision(
                          null
                        );

                      }}
                    >
                      Cancel
                    </button>

                    <button
                      className={
                        decision ===
                        "approve"
                          ? "approve-request-button"
                          : "reject-request-button"
                      }
                      onClick={
                        submitDecision
                      }
                    >
                      {decision ===
                      "approve"
                        ? "Approve"
                        : "Reject"}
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
