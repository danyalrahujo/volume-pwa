import { formatEuro } from "./payroll.js";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildPayrollEmailSubject(invoice) {
  return `VOLUME - Ricevuta stipendio ${invoice.periodLabel} (${invoice.invoiceNumber})`;
}

export function buildPayrollEmailText(invoice) {
  const lines = [
    `Ciao ${invoice.employee?.name || ""},`,
    "",
    `In allegato trovi la ricevuta di pagamento con il riepilogo dei turni svolti per il periodo ${invoice.periodLabel}.`,
    "",
    `Riferimento: ${invoice.invoiceNumber}`,
    `Giorni lavorati: ${invoice.workedDays}`,
    `Turni svolti: ${invoice.shiftCount}`,
    `Ore totali: ${invoice.totalHoursLabel}`,
    `Modalita di calcolo: ${invoice.paySchemeLabel}`
  ];

  if (invoice.payType === "shift") {
    lines.push(
      `Dettaglio turni: ${invoice.halfShiftCount} mezzi turni, ${invoice.fullShiftCount} turni interi`
    );
  }

  if (invoice.adjustment !== 0) {
    const sign = invoice.adjustment > 0 ? "+" : "";
    lines.push(
      `Subtotale turni: ${formatEuro(invoice.subtotal)}`,
      `Rettifica: ${sign}${formatEuro(invoice.adjustment)}${
        invoice.adjustmentNote ? ` (${invoice.adjustmentNote})` : ""
      }`
    );
  }

  lines.push(
    `TOTALE PAGATO: ${formatEuro(invoice.total)}`,
    "",
    "Grazie per il tuo lavoro!",
    "VOLUME"
  );

  return lines.join("\n");
}

export function buildPayrollEmailHtml(invoice) {
  const rows = (invoice.items || [])
    .map(
      (item) => `
        <tr>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">${escapeHtml(item.dateLabel)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">${escapeHtml(item.timeRange)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">${escapeHtml(item.department)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">${escapeHtml(item.durationLabel)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">${escapeHtml(item.tierLabel)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:600;">${escapeHtml(formatEuro(item.amount))}</td>
        </tr>`
    )
    .join("");

  const adjustmentRow =
    invoice.adjustment !== 0
      ? `<tr>
          <td colspan="5" style="padding:8px 10px;text-align:right;color:#475569;">
            ${invoice.adjustment > 0 ? "Bonus / Integrazione" : "Trattenuta"}${
              invoice.adjustmentNote ? ` (${escapeHtml(invoice.adjustmentNote)})` : ""
            }
          </td>
          <td style="padding:8px 10px;text-align:right;font-weight:600;">
            ${invoice.adjustment > 0 ? "+" : ""}${escapeHtml(formatEuro(invoice.adjustment))}
          </td>
        </tr>`
      : "";

  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;max-width:680px;margin:0 auto;color:#111827;">
      <div style="background:#173b75;color:#ffffff;padding:20px 24px;border-radius:12px 12px 0 0;">
        <div style="font-size:22px;font-weight:800;letter-spacing:3px;">VOLUME</div>
        <div style="font-size:13px;color:#dbe7ff;margin-top:4px;">Ricevuta di pagamento · ${escapeHtml(invoice.periodLabel)}</div>
      </div>

      <div style="border:1px solid #e2e8f0;border-top:none;border-radius:0 0 12px 12px;padding:24px;background:#ffffff;">
        <p style="margin-top:0;">Ciao <strong>${escapeHtml(invoice.employee?.name || "")}</strong>,</p>
        <p style="color:#475569;line-height:1.5;">
          In allegato trovi il PDF della ricevuta con il dettaglio dei turni svolti nel periodo
          <strong>${escapeHtml(invoice.periodLabel)}</strong>.
        </p>

        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;margin:16px 0;">
          <div><strong>Riferimento:</strong> ${escapeHtml(invoice.invoiceNumber)}</div>
          <div><strong>Giorni lavorati:</strong> ${escapeHtml(invoice.workedDays)} · <strong>Turni:</strong> ${escapeHtml(invoice.shiftCount)} · <strong>Ore totali:</strong> ${escapeHtml(invoice.totalHoursLabel)}</div>
          <div><strong>Calcolo:</strong> ${escapeHtml(invoice.paySchemeLabel)}</div>
        </div>

        <table style="width:100%;border-collapse:collapse;font-size:13px;margin:16px 0;">
          <thead>
            <tr style="background:#173b75;color:#ffffff;">
              <th style="padding:8px 10px;text-align:left;">Data</th>
              <th style="padding:8px 10px;text-align:left;">Orario</th>
              <th style="padding:8px 10px;text-align:left;">Reparto</th>
              <th style="padding:8px 10px;text-align:left;">Durata</th>
              <th style="padding:8px 10px;text-align:left;">Tipo</th>
              <th style="padding:8px 10px;text-align:right;">Importo</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
            ${adjustmentRow}
            <tr style="background:#eef3fb;">
              <td colspan="5" style="padding:10px;text-align:right;font-weight:700;color:#173b75;">TOTALE PAGATO</td>
              <td style="padding:10px;text-align:right;font-weight:800;font-size:15px;color:#173b75;">${escapeHtml(formatEuro(invoice.total))}</td>
            </tr>
          </tbody>
        </table>

        <p style="color:#64748b;font-size:12px;margin-bottom:0;">
          Documento riepilogativo generato automaticamente da VOLUME Orario.
        </p>
      </div>
    </div>
  `;
}
