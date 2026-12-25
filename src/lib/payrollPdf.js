import { formatEuro } from "./payroll.js";

function pdfText(value) {
  return String(value ?? "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022|\u00B7/g, "-")
    .replace(/\u20AC/g, "EUR")
    .replace(/\u00A0|\u202F/g, " ");
}

function fitText(doc, text, maxWidth) {
  const clean = pdfText(text);
  if (doc.getTextWidth(clean) <= maxWidth) {
    return clean;
  }
  const ellipsis = "...";
  let result = clean;
  while (result.length > 0 && doc.getTextWidth(result + ellipsis) > maxWidth) {
    result = result.slice(0, -1);
  }
  return result + ellipsis;
}

/**
 * Builds a crisp, multi-page A4 vector PDF invoice for an employee payroll
 * summary. Works identically in the browser and in Node.js scripts.
 */
export function buildPayrollInvoicePdf(JsPDF, invoice) {
  const doc = new JsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2; // 182mm

  // ------------------------------------------------------------------
  // HEADER BANNER
  // ------------------------------------------------------------------
  doc.setFillColor(23, 59, 117); // #173b75
  doc.rect(0, 0, pageWidth, 34, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("VOLUME", marginX, 15);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(203, 219, 245);
  doc.text("RICEVUTA DI PAGAMENTO - RIEPILOGO LAVORO", marginX, 23);

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text(
    pdfText(`Rif. ${invoice.invoiceNumber}`),
    pageWidth - marginX,
    13,
    { align: "right" }
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(219, 231, 255);
  doc.text(
    pdfText(`Emessa il ${invoice.issuedDateLabel}`),
    pageWidth - marginX,
    19,
    { align: "right" }
  );

  // Paid badge
  doc.setFillColor(22, 163, 74); // #16a34a
  doc.roundedRect(pageWidth - marginX - 24, 22.5, 24, 6.5, 2, 2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("PAGATO", pageWidth - marginX - 12, 26.8, { align: "center" });

  // ------------------------------------------------------------------
  // METADATA CARDS
  // ------------------------------------------------------------------
  let y = 42;
  const cardGap = 6;
  const cardWidth = (contentWidth - cardGap) / 2;
  const cardHeight = 32;

  // Left card: Employee details
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(219, 227, 239);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, y, cardWidth, cardHeight, 2.5, 2.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text("DIPENDENTE", marginX + 4, y + 6);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(17, 24, 39);
  doc.text(
    fitText(doc, invoice.employee?.name || "Dipendente", cardWidth - 8),
    marginX + 4,
    y + 13
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    fitText(doc, invoice.employee?.email || "Email non indicata", cardWidth - 8),
    marginX + 4,
    y + 19.5
  );

  doc.setFontSize(8);
  doc.setTextColor(23, 59, 117);
  doc.text(
    fitText(doc, invoice.paySchemeLabel || "", cardWidth - 8),
    marginX + 4,
    y + 26.5
  );

  // Right card: Period & summary
  const rightCardX = marginX + cardWidth + cardGap;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(219, 227, 239);
  doc.roundedRect(rightCardX, y, cardWidth, cardHeight, 2.5, 2.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text("PERIODO DI RIFERIMENTO", rightCardX + 4, y + 6);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(17, 24, 39);
  doc.text(
    fitText(doc, invoice.periodLabel || "", cardWidth - 8),
    rightCardX + 4,
    y + 13
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    pdfText(
      `Giorni lavorati: ${invoice.workedDays}  -  Turni: ${invoice.shiftCount}`
    ),
    rightCardX + 4,
    y + 19.5
  );
  doc.text(
    pdfText(`Ore totali lavorate: ${invoice.totalHoursLabel}`),
    rightCardX + 4,
    y + 26.5
  );

  // ------------------------------------------------------------------
  // WORK DETAILS TABLE
  // ------------------------------------------------------------------
  y += cardHeight + 10;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(23, 59, 117);
  doc.text("DETTAGLIO TURNI LAVORATI", marginX, y);
  y += 4;

  const columns = [
    { key: "dateLabel", label: "Data", width: 35, align: "left" },
    { key: "timeRange", label: "Orario", width: 27, align: "left" },
    { key: "department", label: "Reparto", width: 42, align: "left" },
    { key: "durationLabel", label: "Durata", width: 22, align: "left" },
    { key: "tierLabel", label: "Tipo", width: 28, align: "left" },
    { key: "amount", label: "Importo", width: 28, align: "right" }
  ];

  function drawTableHeader(topY) {
    doc.setFillColor(23, 59, 117);
    doc.rect(marginX, topY, contentWidth, 8, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);

    let x = marginX;
    for (const col of columns) {
      if (col.align === "right") {
        doc.text(col.label, x + col.width - 2.5, topY + 5.3, {
          align: "right"
        });
      } else {
        doc.text(col.label, x + 2.5, topY + 5.3);
      }
      x += col.width;
    }
    return topY + 8;
  }

  y = drawTableHeader(y);

  const items = Array.isArray(invoice.items) ? invoice.items : [];
  const rowHeight = 7.5;

  if (items.length === 0) {
    doc.setDrawColor(226, 232, 240);
    doc.rect(marginX, y, contentWidth, 10);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      "Nessun turno registrato nel periodo selezionato.",
      marginX + contentWidth / 2,
      y + 6.3,
      { align: "center" }
    );
    y += 10;
  } else {
    items.forEach((item, index) => {
      if (y + rowHeight > pageHeight - 30) {
        doc.addPage("a4", "portrait");
        y = 18;
        y = drawTableHeader(y);
      }

      if (index % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(marginX, y, contentWidth, rowHeight, "F");
      }

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(marginX, y + rowHeight, marginX + contentWidth, y + rowHeight);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.3);
      doc.setTextColor(30, 41, 59);

      let x = marginX;
      for (const col of columns) {
        const rawValue =
          col.key === "amount"
            ? formatEuro(item.amount, { ascii: true })
            : item[col.key];
        const value = fitText(doc, rawValue, col.width - 4.5);

        if (col.key === "amount") {
          doc.setFont("helvetica", "bold");
        } else {
          doc.setFont("helvetica", "normal");
        }

        if (col.align === "right") {
          doc.text(value, x + col.width - 2.5, y + 5, { align: "right" });
        } else {
          doc.text(value, x + 2.5, y + 5);
        }
        x += col.width;
      }

      y += rowHeight;
    });
  }

  // ------------------------------------------------------------------
  // SUMMARY & TOTALS SECTION
  // ------------------------------------------------------------------
  const summaryBlockHeight = invoice.adjustment !== 0 ? 44 : 36;
  if (y + summaryBlockHeight + 16 > pageHeight - 16) {
    doc.addPage("a4", "portrait");
    y = 20;
  } else {
    y += 10;
  }

  // Left: breakdown & note
  const leftSummaryWidth = 88;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(23, 59, 117);
  doc.text("RIEPILOGO CALCOLO", marginX, y + 4);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.3);
  doc.setTextColor(71, 85, 105);

  let noteY = y + 10;
  if (invoice.payType === "hourly") {
    const rate = invoice.effectiveRates?.hourlyRate ?? 0;
    doc.text(
      pdfText(
        `Ore totali: ${invoice.totalHoursLabel} x ${formatEuro(rate, { ascii: true })}/ora`
      ),
      marginX,
      noteY
    );
    noteY += 5.5;
  } else {
    const halfRate = invoice.effectiveRates?.halfShiftPay ?? 50;
    const fullRate = invoice.effectiveRates?.fullShiftPay ?? 70;
    doc.text(
      pdfText(
        `Mezzi turni: ${invoice.halfShiftCount} x ${formatEuro(halfRate, { ascii: true })} = ${formatEuro(
          invoice.halfShiftCount * halfRate,
          { ascii: true }
        )}`
      ),
      marginX,
      noteY
    );
    noteY += 5.5;
    doc.text(
      pdfText(
        `Turni interi: ${invoice.fullShiftCount} x ${formatEuro(fullRate, { ascii: true })} = ${formatEuro(
          invoice.fullShiftCount * fullRate,
          { ascii: true }
        )}`
      ),
      marginX,
      noteY
    );
    noteY += 5.5;
  }

  if (invoice.adjustmentNote) {
    noteY += 2;
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 41, 59);
    doc.text("Note:", marginX, noteY);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    const wrapped = doc.splitTextToSize(
      pdfText(invoice.adjustmentNote),
      leftSummaryWidth
    );
    doc.text(wrapped.slice(0, 4), marginX, noteY + 4.5);
  }

  // Right: totals box
  const boxWidth = 84;
  const boxX = pageWidth - marginX - boxWidth;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(219, 227, 239);
  doc.setLineWidth(0.3);
  doc.roundedRect(boxX, y, boxWidth, summaryBlockHeight, 2.5, 2.5, "FD");

  let boxY = y + 8;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text("Subtotale turni", boxX + 5, boxY);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(17, 24, 39);
  doc.text(
    formatEuro(invoice.subtotal, { ascii: true }),
    boxX + boxWidth - 5,
    boxY,
    { align: "right" }
  );

  if (invoice.adjustment !== 0) {
    boxY += 7.5;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text(
      invoice.adjustment > 0 ? "Bonus / Integrazione" : "Trattenuta",
      boxX + 5,
      boxY
    );
    doc.setFont("helvetica", "bold");
    doc.setTextColor(17, 24, 39);
    const prefix = invoice.adjustment > 0 ? "+" : "";
    doc.text(
      `${prefix}${formatEuro(invoice.adjustment, { ascii: true })}`,
      boxX + boxWidth - 5,
      boxY,
      { align: "right" }
    );
  }

  // Highlighted total bar
  const totalBarY = y + summaryBlockHeight - 13;
  doc.setFillColor(23, 59, 117);
  doc.roundedRect(boxX + 3, totalBarY, boxWidth - 6, 10, 1.8, 1.8, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("TOTALE PAGATO", boxX + 6.5, totalBarY + 6.5);
  doc.setFontSize(11);
  doc.text(
    formatEuro(invoice.total, { ascii: true }),
    boxX + boxWidth - 6.5,
    totalBarY + 6.6,
    { align: "right" }
  );

  // ------------------------------------------------------------------
  // FOOTER ON EVERY PAGE
  // ------------------------------------------------------------------
  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(marginX, pageHeight - 15, pageWidth - marginX, pageHeight - 15);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      pdfText(
        `VOLUME Orario - Ricevuta ${invoice.invoiceNumber} - Emessa il ${invoice.issuedDateLabel}`
      ),
      marginX,
      pageHeight - 10
    );
    doc.text(
      `Pagina ${page} di ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 10,
      { align: "right" }
    );
  }

  return doc;
}
