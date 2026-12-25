import { useState } from "react";
import { collection, doc, serverTimestamp, Timestamp, writeBatch } from "firebase/firestore";
import { db } from "../firebase";
import {
  durationText,
  formatDateInput,
  minutesToTime,
  sameDay
} from "../lib/time.js";
import { useLanguage } from "../lib/useLanguage.js";

// MANAGER DEPARTMENT WEEKLY TIMETABLE
// ============================================================

export default function ManagerDepartmentTimetable({
  shifts,
  employees,
  currentEmployeeId = null,
  openAddShift,
  openEditShift,
  isManager = true,
  onNotice,
  onError
}) {
  const { t, locale } = useLanguage();

  const departments = [
  "Bar",
  "Sala",
  "Piattini",
  "Preparazione/Ricevimento"
];

  const [weekDate, setWeekDate] =
    useState(new Date());

    const [showPublishModal, setShowPublishModal] =
  useState(false);
  const [publishPeriod, setPublishPeriod] =
  useState("this-week");
  const [showShareModal, setShowShareModal] =
  useState(false);

const [sharePeriod, setSharePeriod] =
  useState("this-week");

const [shareFormat, setShareFormat] =
  useState("png");

const [isGeneratingExport, setIsGeneratingExport] =
  useState(false);
const [isPublishing, setIsPublishing] = useState(false);

 async function publishTimetable() {
  if (isPublishing) {
    return;
  }
  setIsPublishing(true);

  try {

    let publicationStart;
    let publicationEnd;

    if (publishPeriod === "this-week") {

      publicationStart =
        new Date(weekDates[0]);

      publicationEnd =
        new Date(weekDates[6]);

    } else if (publishPeriod === "next-week") {

      publicationStart =
        new Date(weekDates[0]);

      publicationStart.setDate(
        publicationStart.getDate() + 7
      );

      publicationEnd =
        new Date(publicationStart);

      publicationEnd.setDate(
        publicationEnd.getDate() + 6
      );

    } else if (publishPeriod === "two-weeks") {

      publicationStart =
        new Date(weekDates[0]);

      publicationEnd =
        new Date(weekDates[0]);

      publicationEnd.setDate(
        publicationEnd.getDate() + 13
      );

    } else if (publishPeriod === "this-month") {

      publicationStart =
        new Date(
          weekDate.getFullYear(),
          weekDate.getMonth(),
          1
        );

      publicationEnd =
        new Date(
          weekDate.getFullYear(),
          weekDate.getMonth() + 1,
          0
        );

    }

    publicationStart.setHours(
      0, 0, 0, 0
    );

    publicationEnd.setHours(
      23, 59, 59, 999
    );
    const periodText =
  publicationStart.toLocaleDateString(
    locale,
    {
      month: "long",
      day: "numeric",
      year: "numeric"
    }
  ) +
  "–" +
  publicationEnd.toLocaleDateString(
    locale,
    {
      month: "long",
      day: "numeric",
      year: "numeric"
    }
  );

const publicationRef = doc(collection(db, "publications"));
const notificationRef = doc(collection(db, "notifications"));
const publishBatch = writeBatch(db);

publishBatch.set(publicationRef, {
  type: publishPeriod,
  startDate: Timestamp.fromDate(publicationStart),
  endDate: Timestamp.fromDate(publicationEnd),
  createdAt: serverTimestamp(),
  pushStatus: "pending"
});

publishBatch.set(notificationRef, {
  type: "timetable_published",
  title: t("timetable.publishedNotifTitle"),
  message: t("timetable.publishedNotifBody", { period: periodText }),
  publicationID: publicationRef.id,
  createdAt: serverTimestamp(),
  read: false
});

await publishBatch.commit();

    setShowPublishModal(false);

    if (onNotice) {
      onNotice(`${t("timetable.publishedAlert")} (${periodText}).`);
    }

  } catch (error) {

    console.error(
      "Errore di pubblicazione dell'orario:",
      error
    );

    if (onError) {
      onError(t("timetable.publishError", { message: error.message }));
    }
  } finally {
    setIsPublishing(false);
  }
}
function shareTimetableOnWhatsApp() {
  setShowShareModal(true);
}

    function getExportPeriod(period) {
    let start;
    let end;

    if (period === "this-week") {
      start = new Date(weekDates[0]);
      end = new Date(weekDates[6]);
    } else if (period === "next-week") {
      start = new Date(weekDates[0]);
      start.setDate(start.getDate() + 7);

      end = new Date(start);
      end.setDate(end.getDate() + 6);
    } else if (period === "two-weeks") {
      start = new Date(weekDates[0]);
      end = new Date(start);
      end.setDate(end.getDate() + 13);
    } else {
      start = new Date(
        weekDate.getFullYear(),
        weekDate.getMonth(),
        1
      );

      end = new Date(
        weekDate.getFullYear(),
        weekDate.getMonth() + 1,
        0
      );
    }

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    return { start, end };
  }
  function splitIntoWeeks(start, end) {
  const weeks = [];
  let current = new Date(start);

  while (current <= end) {
    const weekStart = new Date(current);
    const weekEnd = new Date(current);

    weekEnd.setDate(weekEnd.getDate() + 6);

    if (weekEnd > end) {
      weekEnd.setTime(end.getTime());
    }

    weeks.push({
      start: weekStart,
      end: weekEnd
    });

    current = new Date(weekEnd);
    current.setDate(current.getDate() + 1);
    current.setHours(0, 0, 0, 0);
  }

  return weeks;
}

    async function generateTimetableExport() {
    setIsGeneratingExport(true);

    let exportElements = [];

    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf")
      ]);
      const { start, end } = getExportPeriod(sharePeriod);
      const weeks = splitIntoWeeks(start, end);

      const monthName = start.toLocaleDateString(locale, {
        month: "long",
        year: "numeric"
      });

      const filePrefix =
        `VOLUME-orario-${formatDateInput(start)}`;

      // Build one readable timetable for each weekly section.
      for (let weekIndex = 0; weekIndex < weeks.length; weekIndex++) {
        const week = weeks[weekIndex];
        const dates = [];
        const current = new Date(week.start);

        while (current <= week.end) {
          dates.push(new Date(current));
          current.setDate(current.getDate() + 1);
        }

        const periodLabel =
          `${week.start.toLocaleDateString(locale)} – ` +
          `${week.end.toLocaleDateString(locale)}`;

        const element = document.createElement("div");

        Object.assign(element.style, {
          position: "fixed",
          left: "-10000px",
          top: "0",
          width: "1200px",
          padding: "32px",
          background: "#ffffff",
          color: "#172033",
          fontFamily: "Arial, sans-serif",
          boxSizing: "border-box"
        });

        const heading = document.createElement("div");

        heading.innerHTML = `
          <div style="font-size:32px;font-weight:800;letter-spacing:3px;color:#173b75">
            VOLUME
          </div>
          <div style="font-size:22px;font-weight:700;margin-top:8px">
            ${t("timetable.exportHeading")}
          </div>
          <div style="font-size:15px;color:#64748b;margin-top:8px">
            ${periodLabel}
          </div>
          ${
            weeks.length > 1
              ? `<div style="font-size:13px;color:#64748b;margin-top:5px">
                   ${t("timetable.exportWeekOf", {
                     month: monthName,
                     current: weekIndex + 1,
                     total: weeks.length
                   })}
                 </div>`
              : ""
          }
        `;

        element.appendChild(heading);

        const table = document.createElement("table");

        Object.assign(table.style, {
          width: "100%",
          borderCollapse: "collapse",
          tableLayout: "fixed",
          marginTop: "28px",
          fontSize: "13px"
        });

        const header = document.createElement("tr");
        const departmentHeader = document.createElement("th");

        departmentHeader.textContent = t("timetable.departmentHeader");

        Object.assign(departmentHeader.style, {
          width: "180px",
          background: "#173b75",
          color: "#ffffff",
          padding: "12px 8px",
          textAlign: "left",
          border: "1px solid #dbe3ef"
        });

        header.appendChild(departmentHeader);

        dates.forEach((date) => {
          const th = document.createElement("th");

          th.textContent = date.toLocaleDateString(locale, {
            weekday: "short",
            day: "2-digit",
            month: "2-digit"
          });

          Object.assign(th.style, {
            background: "#173b75",
            color: "#ffffff",
            padding: "10px 4px",
            border: "1px solid #dbe3ef",
            overflowWrap: "anywhere"
          });

          header.appendChild(th);
        });

        table.appendChild(header);

        departments.forEach((department) => {
          const row = document.createElement("tr");
          const departmentCell = document.createElement("th");

          departmentCell.textContent = department;

          Object.assign(departmentCell.style, {
            background: "#eef3fb",
            color: "#173b75",
            textAlign: "left",
            verticalAlign: "top",
            padding: "12px 8px",
            border: "1px solid #dbe3ef",
            overflowWrap: "anywhere"
          });

          row.appendChild(departmentCell);

          dates.forEach((date) => {
            const cell = document.createElement("td");

            Object.assign(cell.style, {
              verticalAlign: "top",
              padding: "6px",
              border: "1px solid #dbe3ef",
              overflowWrap: "anywhere"
            });

            const dayShifts = shifts
              .filter((shift) =>
                (
                  shift.department === department ||
                  shift.departments?.includes(department)
                ) &&
                sameDay(shift.date, date)
              )
              .sort((a, b) => a.start - b.start);

            dayShifts.forEach((shift) => {
              const card = document.createElement("div");

              Object.assign(card.style, {
                background: "#f5f8fd",
                border: "1px solid #dbe3ef",
                borderRadius: "6px",
                padding: "7px",
                marginBottom: "6px",
                lineHeight: "1.45",
                overflowWrap: "anywhere"
              });

              const name = document.createElement("div");
              name.textContent = employeeName(shift.employeeID);

              Object.assign(name.style, {
                fontWeight: "700",
                color: "#173b75",
                marginBottom: "3px"
              });

              const time = document.createElement("div");

              time.textContent =
                `${minutesToTime(shift.start)}–` +
                `${minutesToTime(shift.end)}` +
                (shift.end <= shift.start ? " (+1)" : "");

              card.appendChild(name);
              card.appendChild(time);
              cell.appendChild(card);
            });

            if (dayShifts.length === 0) {
              cell.textContent = "—";
              cell.style.color = "#94a3b8";
              cell.style.textAlign = "center";
            }

            row.appendChild(cell);
          });

          table.appendChild(row);
        });

        element.appendChild(table);
        document.body.appendChild(element);
        exportElements.push(element);
      }

      // Convert each weekly section into a canvas.
      const canvases = [];

      for (const element of exportElements) {
        const canvas = await html2canvas(element, {
  backgroundColor: "#ffffff",
  scale: 1.5,
  logging: false
});

        canvases.push(canvas);
      }

      if (shareFormat === "pdf") {
        // A multi-week PDF gets one landscape page per week.
        const pdf = new jsPDF({
          orientation: "landscape",
          unit: "mm",
          format: "a3"
        });

        for (let index = 0; index < canvases.length; index++) {
          if (index > 0) {
            pdf.addPage("a3", "landscape");
          }

          const canvas = canvases[index];
          const image = canvas.toDataURL("image/jpeg", 0.82);
          const pageWidth = pdf.internal.pageSize.getWidth();
          const pageHeight = pdf.internal.pageSize.getHeight();

          const ratio = Math.min(
            pageWidth / canvas.width,
            pageHeight / canvas.height
          );

          const width = canvas.width * ratio;
          const height = canvas.height * ratio;

          pdf.addImage(
            image,
            "JPEG",
            (pageWidth - width) / 2,
            (pageHeight - height) / 2,
            width,
            height
          );
        }

        const blob = pdf.output("blob");

        await shareOrDownloadFile(
          blob,
          `${filePrefix}.pdf`,
          "application/pdf",
          `${start.toLocaleDateString(locale)} – ${end.toLocaleDateString(locale)}`
        );
      } else if (canvases.length === 1) {
        // Preserve the current single-week PNG experience.
        const blob = await new Promise((resolve, reject) => {
          canvases[0].toBlob((result) => {
            if (result) {
              resolve(result);
            } else {
              reject(new Error(t("timetable.exportImageError")));
            }
          }, "image/png");
        });

        await shareOrDownloadFile(
          blob,
          `${filePrefix}.png`,
          "image/png",
          `${start.toLocaleDateString(locale)} – ${end.toLocaleDateString(locale)}`
        );
      } else {
        // Longer PNG exports are downloaded individually, one per week.
        for (let index = 0; index < canvases.length; index++) {
          const blob = await new Promise((resolve, reject) => {
            canvases[index].toBlob((result) => {
              if (result) {
                resolve(result);
              } else {
                reject(new Error(t("timetable.exportImageError")));
              }
            }, "image/png");
          });

          const weeklyFileName =
            `${filePrefix}-settimana-${index + 1}.png`;

          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");

          link.href = url;
          link.download = weeklyFileName;
          document.body.appendChild(link);
          link.click();
          link.remove();

          window.setTimeout(() => URL.revokeObjectURL(url), 60000);
        }

        alert(t("timetable.exportMultiPngAlert", { count: canvases.length }));
      }
    } catch (error) {
      console.error("Errore nella creazione dell'orario:", error);
      alert(t("timetable.exportError", { message: error.message }));
    } finally {
      exportElements.forEach((element) => element.remove());
      setIsGeneratingExport(false);
    }
  }

  async function shareOrDownloadFile(blob, fileName, mimeType, periodLabel) {
    const file = new File([blob], fileName, {
      type: mimeType
    });

    const message = t("timetable.whatsappMessage", { period: periodLabel });

    if (
      navigator.canShare &&
      navigator.canShare({ files: [file] }) &&
      navigator.share
    ) {
      try {
        await navigator.share({
          title: t("timetable.whatsappTitle"),
          text: message,
          files: [file]
        });

        return;
      } catch (error) {
        if (error.name === "AbortError") {
          return;
        }

        console.warn("Condivisione diretta non disponibile:", error);
      }
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();

    window.open(
      `https://wa.me/?text=${encodeURIComponent(
        `${message}\n\nhttps://danyalrahujo.github.io/volume-pwa/`
      )}`,
      "_blank",
      "noopener,noreferrer"
    );

    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function getMonday(date) {

    const result =
      new Date(date);

    const day =
      result.getDay();

    const difference =
      day === 0
        ? -6
        : 1 - day;

    result.setDate(
      result.getDate() + difference
    );

    result.setHours(
      0,
      0,
      0,
      0
    );

    return result;
  }

  const weekStart =
    getMonday(weekDate);

  const weekDates =
    Array.from(
      { length: 7 },
      (_, index) => {

        const date =
          new Date(weekStart);

        date.setDate(
          weekStart.getDate() + index
        );

        return date;
      }
    );

  function goPreviousWeek() {

    setWeekDate(
      new Date(
        weekDate.getFullYear(),
        weekDate.getMonth(),
        weekDate.getDate() - 7
      )
    );
  }

  function goNextWeek() {

    setWeekDate(
      new Date(
        weekDate.getFullYear(),
        weekDate.getMonth(),
        weekDate.getDate() + 7
      )
    );
  }

  function goToday() {
    setWeekDate(new Date());
  }

  function employeeName(employeeID) {

    const employee =
      employees.find(
        (item) =>
          item.id === employeeID
      );

    return employee?.name || t("common.employeeFallback");
  }

  function formatWeekTitle() {

    const first =
      weekDates[0];

    const last =
      weekDates[6];

    const firstMonth =
      first.toLocaleDateString(
        locale,
        {
          month: "long"
        }
      );

    const lastMonth =
      last.toLocaleDateString(
        locale,
        {
          month: "long"
        }
      );

    if (
      first.getMonth() ===
      last.getMonth()
    ) {

      return `${firstMonth} ${first.getDate()}–${last.getDate()}, ${last.getFullYear()}`;

    }

    return `${firstMonth} ${first.getDate()} – ${lastMonth} ${last.getDate()}, ${last.getFullYear()}`;
  }

  return (
    <main className="main-content">

      <div className="page-header">

        <div>

          <h1>
            {t("timetable.title")}
          </h1>

          <p>
            {isManager
              ? t("timetable.subtitleManager")
              : t("timetable.subtitleEmployee")}
          </p>

        </div>

      </div>


      {/* WEEK NAVIGATION */}

      <div className="month-navigation">

        <button
          onClick={goPreviousWeek}
        >
          ‹
        </button>

        <strong>
          {formatWeekTitle()}
        </strong>

        <button
          onClick={goNextWeek}
        >
          ›
        </button>

        <button
          className="today-button"
          onClick={goToday}
        >
          {t("common.today")}
        </button>

      </div>


      {/* DEPARTMENT TABLE */}

      <div className="table-wrapper">

        <div className="timetable">

          {/* HEADER */}

          <div className="table-row table-header">

            <div className="employee-column">
              {t("timetable.departmentHeader")}
            </div>

            {weekDates.map(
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
                      locale,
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


          {/* DEPARTMENT ROWS */}

          {departments.map(
            (department) => (

              <div
                className="table-row"
                key={department}
              >

                {/* DEPARTMENT NAME */}

                <div className="employee-column employee-name">

                  {department}

                </div>


                {/* DAYS */}

                {weekDates.map(
                  (date) => {

                    const dayShifts =
                      shifts
                        .filter(
                          (shift) =>
  (
    shift.department === department ||
    shift.departments?.includes(department)
  ) &&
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

                        {dayShifts.length > 0 ? (

                          <div className="shift-list">

                            {dayShifts.map((shift) => {
                              const isOwnShift =
                                Boolean(currentEmployeeId) &&
                                shift.employeeID === currentEmployeeId;

                              return (
                              <button
                                key={shift.id}
                                className={
                                  isOwnShift
                                    ? "shift-card own-shift"
                                    : "shift-card"
                                }
                                onClick={() => {
                                  if (isManager) {
                                    openEditShift(shift);
                                  }
                                }}
                                disabled={!isManager}
                              >
                                <strong>
                                  {employeeName(shift.employeeID)}
                                </strong>

                                <span>
                                  {minutesToTime(shift.start)}
                                  {"–"}
                                  {minutesToTime(shift.end)}
                                  {shift.end <= shift.start && " (+1)"}
                                </span>

                                <small>
                                  {durationText(shift.start, shift.end)}
                                </small>
                              </button>
                              );
                            })}

                            {isManager && (
                              <button
                                className="empty-cell"
                                onClick={() =>
                                  openAddShift(date, department)
                                }
                              >
                                +
                              </button>
                            )}

                          </div>

                        ) : (

                          isManager ? (
                            <button
                              className="empty-cell"
                              onClick={() =>
                                openAddShift(date, department)
                              }
                            >
                              +
                            </button>
                          ) : (
                            <span className="dash">—</span>
                          )

                        )}

                      </div>

                    );

                  }
                )}

              </div>

            )
          )}

        </div>

      </div>


     <div className="info-row">

  {isManager && (
    <span>
      {t("common.employeesCount", { count: employees.length })}
    </span>
  )}

  <span>
    {t("timetable.weeklyView")}
  </span>

  {isManager && (
  <div className="info-actions">

    <button
      className="publish-button"
      onClick={() =>
        setShowPublishModal(true)
      }
    >
      {t("timetable.publish")}
    </button>

    <button
      className="whatsapp-button"
      onClick={shareTimetableOnWhatsApp}
    >
      {t("timetable.shareWhatsApp")}
    </button>

    <button
      className="add-shift-button"
      onClick={() =>
        openAddShift(
          new Date()
        )
      }
    >
      {t("timetable.addShift")}
    </button>

  </div>
)}

</div>
{showShareModal && (
  <div
    className="modal-backdrop"
    onClick={(event) => {
      if (event.target === event.currentTarget) {
        setShowShareModal(false);
      }
    }}
  >
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="modal-header">
        <div>
          <h2 id="share-modal-title">
            {t("timetable.shareTitle")}
          </h2>

          <p>
            {t("timetable.shareSubtitle")}
          </p>
        </div>

        <button
          className="close-button"
          onClick={() => setShowShareModal(false)}
          aria-label={t("common.close")}
        >
          ×
        </button>
      </div>

      <div className="form">
        <label>
          {t("timetable.periodLabel")}

          <select
            value={sharePeriod}
            onChange={(event) =>
              setSharePeriod(event.target.value)
            }
          >
            <option value="this-week">
              {t("timetable.periodThisWeek")}
            </option>

            <option value="next-week">
              {t("timetable.periodNextWeek")}
            </option>

            <option value="two-weeks">
              {t("timetable.periodTwoWeeks")}
            </option>

            <option value="this-month">
              {t("timetable.periodThisMonth")}
            </option>
          </select>
        </label>

        <label>
          {t("timetable.fileFormat")}

          <select
            value={shareFormat}
            onChange={(event) =>
              setShareFormat(event.target.value)
            }
          >
            <option value="png">
              {t("timetable.formatPng")}
            </option>

            <option value="pdf">
              {t("timetable.formatPdf")}
            </option>
          </select>
        </label>

        <div className="form-actions">
          <button
            className="secondary-button"
            onClick={() => setShowShareModal(false)}
            disabled={isGeneratingExport}
          >
            {t("common.cancel")}
          </button>

          <button
            className="primary-button"
            onClick={generateTimetableExport}
            disabled={isGeneratingExport}
          >
            {isGeneratingExport
              ? t("timetable.generating")
              : t("timetable.generateAndShare")}
          </button>
        </div>
      </div>
    </div>
  </div>
)}
{showPublishModal && (

  <div
    className="modal-backdrop"
    onClick={(event) => {
      if (event.target === event.currentTarget && !isPublishing) {
        setShowPublishModal(false);
      }
    }}
  >

    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-modal-title"
    >

      <div className="modal-header">

        <div>

          <h2 id="publish-modal-title">
            {t("timetable.publishTitle")}
          </h2>

          <p>
            {t("timetable.publishSubtitle")}
          </p>

        </div>

        <button
          className="close-button"
          disabled={isPublishing}
          aria-label={t("common.close")}
          onClick={() =>
            setShowPublishModal(false)
          }
        >
          ×
        </button>

      </div>


      <div className="form">

        <label>
          {t("timetable.periodLabel")}

          <select
  value={publishPeriod}
  disabled={isPublishing}
  onChange={(event) =>
    setPublishPeriod(
      event.target.value
    )
  }
>

            <option value="this-week">
              {t("timetable.periodThisWeek")}
            </option>

            <option value="next-week">
              {t("timetable.periodNextWeek")}
            </option>

            <option value="two-weeks">
              {t("timetable.periodTwoWeeks")}
            </option>

            <option value="this-month">
              {t("timetable.periodThisMonth")}
            </option>

          </select>

        </label>


        <div className="form-actions">

          <div />

          <div className="right-actions">

            <button
              className="secondary-button"
              disabled={isPublishing}
              onClick={() =>
                setShowPublishModal(false)
              }
            >
              {t("common.cancel")}
            </button>

            <button
  className="primary-button"
  disabled={isPublishing}
  onClick={publishTimetable}
>
  {isPublishing ? t("timetable.publishing") : t("timetable.publishConfirm")}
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
