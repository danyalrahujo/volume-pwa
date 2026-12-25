import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { jsPDF } from "jspdf";
import nodemailer from "nodemailer";
import { buildPayrollInvoicePdf } from "../src/lib/payrollPdf.js";
import {
  buildPayrollEmailHtml,
  buildPayrollEmailSubject,
  buildPayrollEmailText
} from "../src/lib/payrollEmail.js";

function getEmailProvider() {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpUser && smtpPass) {
    const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
    const port = Number(process.env.SMTP_PORT || 465);
    const from = process.env.SMTP_FROM?.trim() || `VOLUME Orario <${smtpUser}>`;
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass
      }
    });

    return {
      name: `SMTP (${host})`,
      async send({ to, subject, text, html, pdfBuffer, fileName }) {
        await transporter.sendMail({
          from,
          to,
          subject,
          text,
          html,
          attachments: [
            {
              filename: fileName,
              content: pdfBuffer,
              contentType: "application/pdf"
            }
          ]
        });
      }
    };
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const from =
      process.env.RESEND_FROM?.trim() || "VOLUME Orario <onboarding@resend.dev>";
    return {
      name: "Resend",
      async send({ to, subject, text, html, pdfBuffer, fileName }) {
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            from,
            to: [to],
            subject,
            text,
            html,
            attachments: [
              {
                filename: fileName,
                content: pdfBuffer.toString("base64")
              }
            ]
          })
        });

        if (!response.ok) {
          const detail = await response.text().catch(() => "");
          throw new Error(
            `Resend API error (${response.status}): ${detail || response.statusText}`
          );
        }
      }
    };
  }

  return null;
}

async function processPayrollEmails() {
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
    console.log("FIREBASE_SERVICE_ACCOUNT is not configured. Skipping.");
    return;
  }

  const provider = getEmailProvider();
  if (!provider) {
    console.log(
      "No email provider configured (set SMTP_USER + SMTP_PASS or RESEND_API_KEY). Skipping."
    );
    return;
  }

  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  initializeApp({
    credential: cert(serviceAccount)
  });

  const db = getFirestore();

  try {
    const snapshot = await db
      .collection("payrollEmailQueue")
      .where("status", "==", "pending")
      .get();

    if (snapshot.empty) {
      console.log("No pending payroll invoice emails to process.");
      return;
    }

    console.log(
      `Processing ${snapshot.size} payroll invoice email(s) via ${provider.name}.`
    );

    for (const queueDoc of snapshot.docs) {
      const entry = queueDoc.data();
      const invoice = entry.invoice;
      const recipientEmail = entry.recipientEmail?.trim();

      if (!recipientEmail || !invoice) {
        await queueDoc.ref.delete();
        console.warn(`Removed malformed payroll queue item ${queueDoc.id}.`);
        continue;
      }

      try {
        const pdfDoc = buildPayrollInvoicePdf(jsPDF, invoice);
        const pdfBuffer = Buffer.from(pdfDoc.output("arraybuffer"));
        const fileName =
          invoice.fileName || `VOLUME-ricevuta-${invoice.invoiceNumber}.pdf`;

        await provider.send({
          to: recipientEmail,
          subject: buildPayrollEmailSubject(invoice),
          text: buildPayrollEmailText(invoice),
          html: buildPayrollEmailHtml(invoice),
          pdfBuffer,
          fileName
        });

        // Delete the queue document once delivered so payment history is not
        // retained in Firestore.
        await queueDoc.ref.delete();
        console.log(
          `Delivered payroll invoice ${invoice.invoiceNumber} to ${recipientEmail}.`
        );
      } catch (sendError) {
        console.error(
          `Failed to send payroll invoice ${queueDoc.id}:`,
          sendError
        );
        await queueDoc.ref.update({
          status: "failed",
          errorMessage: String(sendError?.message || sendError).slice(0, 500),
          failedAt: Timestamp.now()
        });
      }
    }
  } catch (error) {
    console.error("Payroll email processor error:", error);
    process.exitCode = 1;
  }
}

processPayrollEmails();
