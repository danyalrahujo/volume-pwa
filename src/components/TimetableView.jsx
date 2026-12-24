import { durationText, minutesToTime, sameDay } from "../lib/time.js";
import ManagerDepartmentTimetable from "./ManagerDepartmentTimetable.jsx";

// ============================================================
// TIMETABLE VIEW
// ============================================================

export default function TimetableView({
  month,
  setMonth,
  monthDates,
  employees,
  shifts,
  isManager,
  dataLoading,
  profile,
  openAddShift,
  openEditShift
}) {
    
    return (
  <ManagerDepartmentTimetable
    shifts={shifts}
    employees={employees}
    openAddShift={openAddShift}
    openEditShift={openEditShift}
    isManager={isManager}
  />
);

  return (
    <main className="main-content">

      <div className="page-header">

        <div>

          <h1>
            Orario
          </h1>

          <p>
            {profile?.name
              ? `Welcome, ${profile.name}`
              : ""}
          </p>

        </div>

        {dataLoading && (
          <span className="sync-text">
            Loading...
          </span>
        )}

      </div>


      {/* MONTH NAVIGATION */}

      <div className="month-navigation">

        <button
          onClick={() =>
            setMonth(
              new Date(
                month.getFullYear(),
                month.getMonth() - 1,
                1
              )
            )
          }
        >
          ‹
        </button>

        <strong>
          {month.toLocaleDateString(
            "it-IT",
            {
              month: "long",
              year: "numeric"
            }
          )}
        </strong>

        <button
          onClick={() =>
            setMonth(
              new Date(
                month.getFullYear(),
                month.getMonth() + 1,
                1
              )
            )
          }
        >
          ›
        </button>

        <button
          className="today-button"
          onClick={() =>
            setMonth(new Date())
          }
        >
          Oggi
        </button>

      </div>


      {/* TABLE */}

      <div className="table-wrapper">

        <div className="timetable">

          <div className="table-row table-header">

            <div className="employee-column">
              EMPLOYEE
            </div>

            {monthDates.map(
              (date) => (

                <div
                  className={
                    sameDay(
                      date,
                      new Date()
                    )
                      ? "day-column today"
                      : "day-column"
                  }
                  key={
                    date.toISOString()
                  }
                >

                  <span>
                    {date.toLocaleDateString(
                      "it-IT",
                      {
                        weekday:
                          "short"
                      }
                    )}
                  </span>

                  <strong>
                    {date.getDate()}
                  </strong>

                </div>

              )
            )}

          </div>


          {employees.length === 0 ? (

            <div className="empty-state">
              No employees yet.
            </div>

          ) : (

            employees.map(
              (employee) => (

                <div
                  className="table-row"
                  key={employee.id}
                >

                  <div className="employee-column employee-name">
                    {employee.name}
                  </div>

                  {monthDates.map(
                    (date) => {

                      const dayShifts =
                        shifts
                          .filter(
                            (shift) =>
                              shift.employeeID ===
                                employee.id &&
                              sameDay(
                                shift.date,
                                date
                              )
                          )
                          .sort(
                            (a, b) =>
                              a.start -
                              b.start
                          );

                      return (

                        <div
                          className="day-column shift-cell"
                          key={
                            date.toISOString()
                          }
                        >

                          {dayShifts.length >
                          0 ? (

                            <div className="shift-list">

                              {dayShifts.map(
                                (shift) => (

                                  <button
                                    key={
                                      shift.id
                                    }
                                    className="shift-card"
                                    onClick={() =>
                                      isManager &&
                                      openEditShift(
                                        shift
                                      )
                                    }
                                    disabled={
                                      !isManager
                                    }
                                  >

                                    <strong>
                                      {
                                        minutesToTime(
                                          shift.start
                                        )
                                      }
                                      {"–"}
                                      {
                                        minutesToTime(
                                          shift.end
                                        )
                                      }
                                    </strong>

                                    <span>
                                      {
                                        shift.department
                                      }
                                    </span>

                                    <small>
                                      {
                                        durationText(
                                          shift.start,
                                          shift.end
                                        )
                                      }
                                    </small>

                                  </button>

                                )
                              )}

                            </div>

                          ) : (

                            isManager ? (

                              <button
                                className="empty-cell"
                                onClick={() =>
                                  openAddShift(
                                    date
                                  )
                                }
                              >
                                +
                              </button>

                            ) : (

                              <span className="dash">
                                —
                              </span>

                            )
                          )}

                        </div>

                      );
                    }
                  )}

                </div>

              )
            )
          )}

        </div>

      </div>


      <div className="info-row">

        <span>
          {employees.length}{" "}dipendenti
        </span>

        <span>
          {shifts.filter(
            (shift) =>
              shift.date.getMonth() ===
                month.getMonth() &&
              shift.date.getFullYear() ===
                month.getFullYear()
          ).length} shifts
        </span>

        {isManager && (

          <button
            className="add-shift-button"
            onClick={() =>
              openAddShift(
                new Date()
              )
            }
          >
            + Aggiungi turno
          </button>

        )}

      </div>

    </main>
  );
}
