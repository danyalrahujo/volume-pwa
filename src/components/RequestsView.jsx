import { useEffect, useMemo, useState } from "react";
import { minutesToTime } from "../lib/time.js";
import {
  getEligibleShiftsForEmployee,
  isPendingRequestExpired
} from "../lib/shiftRequests.js";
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
  currentEmployee = null,
  usersByUid = {},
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
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  function employeeName(employeeID) {
    const employee =
      employees.find((item) => item.authUID === employeeID) ||
      employees.find((item) => item.id === employeeID);
    if (employee) {
      return employee.name;
    }
    if (usersByUid[employeeID]?.name) {
      return usersByUid[employeeID].name;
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

  const matchedEmployee = useMemo(() => {
    if (currentEmployee) {
      return currentEmployee;
    }
    const cleanEmail = user?.email?.trim().toLowerCase();
    return (
      employees.find((item) => item.authUID === user?.uid) ||
      (cleanEmail
        ? employees.find(
            (item) => item.email?.trim().toLowerCase() === cleanEmail
          )
        : null) ||
      employees.find(
        (item) =>
          item.name.trim().toLowerCase() ===
          profile?.name?.trim().toLowerCase()
      ) ||
      null
    );
  }, [currentEmployee, employees, user, profile]);

  const shiftsForUser = useMemo(
    () => getEligibleShiftsForEmployee(shifts, matchedEmployee?.id, now),
    [shifts, matchedEmployee?.id, now]
  );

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

  function renderShiftSummary(shift, fallback = {}) {
    const date = shift?.date || fallback.date || null;
    const start = shift?.start ?? fallback.start ?? null;
    const end = shift?.end ?? fallback.end ?? null;
    const department = shift?.department || fallback.department || null;

    if (start === null || end === null) {
      return "—";
    }

    return (
      <>
        {date ? `${formatRequestDate(date)} · ` : ""}
        {minutesToTime(start)}
        {"–"}
        {minutesToTime(end)}
        {department ? ` · ${department}` : ""}
      </>
    );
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
          {requests.map((request) => {
            const expired = isPendingRequestExpired(request, shifts, now);
            const liveShift = request.shiftID
              ? shifts.find((shift) => shift.id === request.shiftID)
              : null;
            const liveReplacementShift = request.replacementShiftID
              ? shifts.find((shift) => shift.id === request.replacementShiftID)
              : null;
            const isApproved =
              request.status === "approvato" || request.status === "approved";

            return (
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

                    <div className="request-status-group">
                      {expired && (
                        <span className="request-status expired">
                          {t("requests.statusExpired")}
                        </span>
                      )}
                      <span
                        className={`request-status ${requestStatusClass(
                          request.status
                        )}`}
                      >
                        {requestStatusLabel(request.status)}
                      </span>
                    </div>
                  </div>

                  <div className="request-date">
                    <strong>{t("requests.requestedDate")}</strong>
                    <span>{formatRequestDate(request.requestedDate)}</span>
                  </div>

                  {request.type === "Day Off" &&
                    (liveShift || request.originalStart !== null) && (
                      <div className="request-date">
                        <strong>
                          {isManager
                            ? t("requests.employeeShift", {
                                name: employeeName(request.employeeID)
                              })
                            : t("requests.yourShift")}
                        </strong>
                        <span>
                          {renderShiftSummary(liveShift, {
                            date: request.requestedDate,
                            start: request.originalStart,
                            end: request.originalEnd,
                            department: request.originalDepartment
                          })}
                        </span>
                      </div>
                    )}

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
                        {renderShiftSummary(liveShift, {
                          date: request.requestedDate,
                          start: request.originalStart,
                          end: request.originalEnd,
                          department: request.originalDepartment
                        })}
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
                        {renderShiftSummary(liveReplacementShift, {
                          date: request.replacementDate,
                          start: request.replacementStart,
                          end: request.replacementEnd,
                          department: request.replacementDepartment
                        })}
                      </span>
                    </div>
                  )}

                  {request.type === "Shift Change" && (
                    <div className="request-date">
                      <strong>
                        {isApproved || request.originalStart !== null
                          ? t("requests.originalShift")
                          : t("requests.currentShift")}
                      </strong>
                      <span>
                        {request.originalStart !== null &&
                        request.originalEnd !== null ? (
                          <>
                            {minutesToTime(request.originalStart)}
                            {"–"}
                            {minutesToTime(request.originalEnd)}
                          </>
                        ) : liveShift ? (
                          <>
                            {minutesToTime(liveShift.start)}
                            {"–"}
                            {minutesToTime(liveShift.end)}
                          </>
                        ) : (
                          "—"
                        )}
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

                  {expired && (
                    <div className="request-warning">
                      <span>{t("requests.expiredNotice")}</span>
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
                      disabled={expired}
                      title={expired ? t("requests.expiredNotice") : undefined}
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
            );
          })}
        </div>
      )}

      {/* NEW REQUEST */}
      {showNewRequest && (
        <NewDayOffRequest
          shifts={shiftsForUser}
          allShifts={shifts}
          employees={employees}
          user={user}
          currentEmployeeId={matchedEmployee?.id || null}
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
                    {renderShiftSummary(
                      shifts.find(
                        (shift) => shift.id === selectedRequest.shiftID
                      ),
                      {
                        date: selectedRequest.requestedDate,
                        start: selectedRequest.originalStart,
                        end: selectedRequest.originalEnd,
                        department: selectedRequest.originalDepartment
                      }
                    )}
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
                    {renderShiftSummary(
                      shifts.find(
                        (shift) =>
                          shift.id === selectedRequest.replacementShiftID
                      ),
                      {
                        date: selectedRequest.replacementDate,
                        start: selectedRequest.replacementStart,
                        end: selectedRequest.replacementEnd,
                        department: selectedRequest.replacementDepartment
                      }
                    )}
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
