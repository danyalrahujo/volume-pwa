import { durationMinutes, formatHours } from "../lib/time.js";

// ============================================================
// EMPLOYEES VIEW
// ============================================================

export default function EmployeesView({
  employees,
  shifts,
  isManager,
  showAddEmployee,
  setShowAddEmployee,
  newEmployeeName,
  setNewEmployeeName,
  newEmployeeEmail,
  setNewEmployeeEmail,
  newEmployeePayType,
  setNewEmployeePayType,
  newEmployeeHourlyRate,
  setNewEmployeeHourlyRate,
  addEmployee,
  addingEmployee,
  deleteEmployee
}) {

  return (
    <main className="section-content">

      <div className="section-heading">

        <div>

          <h1>
            Dipendenti
          </h1>

          <p>
            {employees.length}{" "}dipendenti
          </p>

        </div>

        {isManager && (

          <button
            className="primary-button"
            onClick={() =>
              setShowAddEmployee(true)
            }
          >
            + Aggiungi dipendente
          </button>

        )}

      </div>


      <div className="employee-grid">

        {employees.length === 0 ? (

          <div className="empty-panel">
            Nessun dipendente ancora.
          </div>

        ) : (

          employees.map(
            (employee) => {

              const employeeShifts =
                shifts.filter(
                  (shift) =>
                    shift.employeeID ===
                    employee.id
                );

              const totalMinutes =
                employeeShifts.reduce(
                  (
                    total,
                    shift
                  ) =>
                    total +
                    durationMinutes(
                      shift.start,
                      shift.end
                    ),
                  0
                );

              const initials =
                employee.name
                  .split(" ")
                  .map(
                    (part) =>
                      part[0]
                  )
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();

              return (

                <div
                  className="employee-card"
                  key={employee.id}
                >

                  <div className="employee-avatar">
                    {initials}
                  </div>

                  <div className="employee-card-info">

                    <h3>
                      {employee.name}
                    </h3>

                    <p>
                      {employeeShifts.length}
                      {" "}
                      {employeeShifts.length === 1
                        ? "turno"
                        : "turni"}
                      {" · "}
                      {formatHours(
                        totalMinutes
                      )}
                    </p>

                  </div>

                  {isManager && (

                    <button
                      className="icon-delete-button"
                      title="Elimina dipendente"
                      onClick={() =>
                        deleteEmployee(
                          employee
                        )
                      }
                    >
                      🗑
                    </button>

                  )}

                </div>

              );
            }
          )

        )}

      </div>


      {/* ADD EMPLOYEE MODAL */}

      {showAddEmployee && (

        <div className="modal-backdrop">

          <div className="modal small-modal">

            <div className="modal-header">

              <div>

                <h2>
                  Aggiungi dipendente
                </h2>

                <p>
                  L’accesso verrà creato automaticamente e il dipendente riceverà un’email per scegliere la password.
                </p>

              </div>

              <button
                className="close-button"
                onClick={() => {

                  setShowAddEmployee(
                    false
                  );

                  setNewEmployeeName("");
                  setNewEmployeeEmail("");
                  setNewEmployeePayType("shift");
                  setNewEmployeeHourlyRate("");

                }}
              >
                ×
              </button>

            </div>


            <div className="form">

              <label>

                Nome del dipendente

                <input
                  type="text"
                  placeholder="e.g. Mike"
                  value={
                    newEmployeeName
                  }
                  onChange={(event) =>
                    setNewEmployeeName(
                      event.target.value
                    )
                  }
                  autoFocus
                  disabled={addingEmployee}
                />

              </label>
              <label>

  Email del dipendente

  <input
    type="email"
    placeholder="e.g. mike@email.com"
    value={
      newEmployeeEmail
    }
    onChange={(event) =>
      setNewEmployeeEmail(
        event.target.value
      )
    }
    disabled={addingEmployee}
  />

</label>

              <label>
                Modalità di retribuzione
                <select
                  value={newEmployeePayType}
                  onChange={(event) =>
                    setNewEmployeePayType(event.target.value)
                  }
                  disabled={addingEmployee}
                >
                  <option value="shift">
                    A turno (predefinito: mezzo / intero)
                  </option>
                  <option value="hourly">
                    Tariffa oraria (€/ora)
                  </option>
                </select>
              </label>

              {newEmployeePayType === "hourly" && (
                <label>
                  Paga oraria (€ / ora)
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    placeholder="Es. 10.00"
                    value={newEmployeeHourlyRate}
                    onChange={(event) =>
                      setNewEmployeeHourlyRate(event.target.value)
                    }
                    disabled={addingEmployee}
                  />
                </label>
              )}


              <div className="form-actions">

                <div />

                <div className="right-actions">

                  <button
                    className="secondary-button"
                    disabled={addingEmployee}
                    onClick={() => {

                      setShowAddEmployee(
                        false
                      );

                      setNewEmployeeName("");
                      setNewEmployeeEmail("");
                      setNewEmployeePayType("shift");
                      setNewEmployeeHourlyRate("");

                    }}
                  >
                    Annulla
                  </button>

                  <button
                    className="primary-button"
                    disabled={
  addingEmployee ||
  !newEmployeeName.trim() ||
  !newEmployeeEmail.trim() ||
  (
    newEmployeePayType === "hourly" &&
    (!newEmployeeHourlyRate.trim() || Number(newEmployeeHourlyRate) <= 0)
  )
}
                    onClick={
                      addEmployee
                    }
                  >
                    {addingEmployee
                      ? "Creazione accesso..."
                      : "Aggiungi e crea accesso"}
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
