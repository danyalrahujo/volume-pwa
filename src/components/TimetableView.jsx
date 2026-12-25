import ManagerDepartmentTimetable from "./ManagerDepartmentTimetable.jsx";

// ============================================================
// TIMETABLE VIEW
// ============================================================

export default function TimetableView({
  employees,
  shifts,
  isManager,
  currentEmployeeId,
  openAddShift,
  openEditShift,
  onNotice,
  onError
}) {
  return (
    <ManagerDepartmentTimetable
      shifts={shifts}
      employees={employees}
      currentEmployeeId={currentEmployeeId}
      openAddShift={openAddShift}
      openEditShift={openEditShift}
      isManager={isManager}
      onNotice={onNotice}
      onError={onError}
    />
  );
}
