import { useMemo, useState } from "react";
import { minutesToTime, startOfDay } from "../lib/time.js";
import { useLanguage } from "../lib/useLanguage.js";
import NewDayOffRequest from "./NewDayOffRequest.jsx";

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
  const { t, locale } = useLanguage();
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
    return t("common.employeeFallback");
  }

  function requestTypeLabel(type) {
    return (
      {
        "Day Off": t("requests.typeDayOff"),
        "Shift Change": t("requests.typeShiftChange"),
        "Shift Swap": t("requests.typeShiftSwap")
      }[type] || type
    );
  }

  function requestStatusLabel(status) {
    return (
      {
        pending: t("requests.statusPending"),
        approved: t("requests.statusApproved"),
        approvato: t("requests.statusApproved"),
        rejected: t("requests.statusRejected")
      }[status] || status
    );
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

    return date.toLocaleDateString(locale, {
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
          <h1>
            {isManager
              ? t("requests.titleManager")
              : t("requests.titleEmployee")}
          </h1>
          <p>
            {isManager
              ? t("requests.subtitleManager")
              : t("requests.subtitleEmployee")}
          </p>
        </div>

        {!isManager && (
          <button
            className="primary-button"
            onClick={() => setShowNewRequest(true)}
          >
            {t("requests.newButton")}
          </button>
        )}
      </div>

      {requests.length === 0 ? (
        <div className="empty-panel">
          <div className="coming-icon">🔄</div>
          <h3>{t("requests.emptyTitle")}</h3>
          <p>
            {isManager
              ? t("requests.emptyManager")
              : t("requests.emptyEmployee")}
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
                      {requestTypeLabel(request.type)}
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
                    {requestStatusLabel(request.status)}
                  </span>
                </div>

                <div className="request-date">
                  <strong>{t("requests.requestedDate")}</strong>
                  <span>{formatRequestDate(request.requestedDate)}</span>
                </div>

                {request.type === "Shift Swap" && (
                  <div className="request-date">
                    <strong>
                      {isManager
                        ? t("requests.employeeShift", {
                            name: employeeName(request.employeeID)
                          })
                        : t("requests.yourShift")}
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

                    <strong>{t("requests.swapWith")}</strong>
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

                    <strong>{t("requests.theirShift")}</strong>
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
                    <strong>{t("requests.currentShift")}</strong>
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

                    <strong>{t("requests.requestedShift")}</strong>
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
                    <strong>{t("requests.reason")}</strong>
                    <p>{request.reason}</p>
                  </div>
                )}

                {request.managerComment && (
                  <div className="manager-comment">
                    <strong>{t("requests.managerComment")}</strong>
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
                    {t("requests.reject")}
                  </button>

                  <button
                    className="approve-request-button"
                    onClick={() => {
                      setSelectedRequest(request);
                      setDecision("approve");
                      setComment("");
                    }}
                  >
                    {t("requests.approve")}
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
                    ? t("requests.approveTitle")
                    : t("requests.rejectTitle")}
                </h2>

                <p>
                  {employeeName(selectedRequest.employeeID)}
                  {" · "}
                  {requestTypeLabel(selectedRequest.type)}
                </p>
              </div>

              <button
                className="close-button"
                onClick={closeDecisionModal}
                disabled={submitting}
                aria-label={t("common.close")}
              >
                ×
              </button>
            </div>

            <div className="form">
              {selectedRequest.type === "Shift Swap" ? (
                <div className="decision-information">
                  <strong>
                    {t("requests.employeeShift", {
                      name: employeeName(selectedRequest.employeeID)
                    })}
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

                  <strong>{t("requests.swapWith")}</strong>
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

                  <strong>{t("requests.theirShift")}</strong>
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
                  <strong>{t("requests.requestedDate")}</strong>
                  <span>
                    {formatRequestDate(selectedRequest.requestedDate)}
                  </span>
                </div>
              )}

              <label>
                {t("requests.managerComment")}
                <span className="label-help">{t("common.optional")}</span>
                <textarea
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder={t("requests.commentPlaceholder")}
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
                    {t("common.cancel")}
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
                      ? t("newRequest.submitting")
                      : decision === "approve"
                        ? t("requests.approve")
                        : t("requests.reject")}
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
