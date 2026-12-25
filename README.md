# VOLUME — Orario

Private employee shift-scheduling PWA for VOLUME: realtime timetable,
employees, working hours, day-off / shift-change / shift-swap requests,
shift presets, timetable publishing with push notifications, and
WhatsApp / PNG / PDF sharing.

Built with React, Vite, Firebase Auth, Firestore, and Firebase Cloud
Messaging. Deployed to GitHub Pages by GitHub Actions on pushes to `main`.

## Develop

```bash
npm ci
npm run dev
```

## Check

```bash
npm run lint
npm test
npm run build
```

CI runs lint, tests, and the production build before deploying.

## Firestore Security Rules

`firestore.rules` is the source of truth for data access: signed-in users
can read the timetable, only managers can change shifts/employees/presets
and review requests, employees can create and read only their own
requests, and push tokens are private to their owner.

The rules in this repo do **not** deploy automatically with GitHub Pages.
After changing them, deploy them to Firebase:

```bash
npx firebase-tools deploy --only firestore:rules
```

or paste the file into Firebase Console → Firestore Database → Rules and
publish. Verify in the Rules Playground with a manager and an employee
account before relying on a change.

## Role-Based Access Control (RBAC)

VOLUME supports four user roles enforced in both the UI (`src/lib/rbac.js`)
and `firestore.rules`:

- **Admin (`admin`)** — full unrestricted access to every section, payroll,
  timetable, employees, and the Admin-only **Permessi / Access** view
  (`PermissionsView.jsx`).
  - **Existing manager migration:** any existing `users/{uid}` account created
    before RBAC (`role: "manager"` with no `permissions` map) is immediately
    recognized as an **Admin** and automatically upgraded to `role: "admin"`
    on next sign-in.
- **Manager (`manager`)** — customizable privileges granted/revoked in real
  time by an Admin from the **Permessi / Access** view (and optionally during
  user creation):
  - `manageCalendar` — add/edit/delete shifts, publish timetable, share on
    WhatsApp, and manage shift presets.
  - `manageRequests` — review, approve, and reject employee requests.
  - `manageEmployees` — view worked hours and add/remove `employee` accounts.
  - `viewPayroll` — read-only access to payroll totals and shift breakdowns.
  - `handlePayroll` — full payroll & payment management (edit rates, confirm
    payments, download PDF invoices, send automated emails).
- **Accountant (`accountant`)** — pre-assigned privileges for **Hours** and
  full **Payroll & employee payments** (view/edit rates, mark paid, PDF
  invoices, automated emails) with read-only timetable access and no admin,
  employee-management, or calendar-editing rights.
- **Employee (`employee`)** — strict privacy: read-only timetable, private
  **My earnings**, own shift requests, and notifications.

## Employee identity

Timetable records live in `employees`; logins live in Firebase Auth with a
profile in `users/{uid}`.

When a manager adds an employee with a name and email, the app provisions
access automatically:

1. It creates the Firebase Auth login on a secondary Firebase app instance,
   so the manager stays signed in.
2. It creates `users/{uid}` with role `employee`.
3. It creates the `employees` record with `authUID` already linked, or links
   an existing unlinked employee record with the same email.
4. It emails the employee a Firebase password-reset link so they can choose
   their own password. The manager never sees that password.

If Firestore record creation fails after the login is created, the app
deletes the just-created login so the manager can retry. If the email
already has a Firebase Auth account, provisioning stops with an explanation:
the client SDK cannot look up another account's UID by email, so an existing
orphan login still needs an administrator to link it manually.

Deleting an employee also deletes their employee profile and shifts,
revoking app access. The client SDK cannot delete another user's Firebase
Auth account, so that login may remain in Firebase Authentication with no
VOLUME profile until an administrator removes or disables it there.

## Push notifications

Publishing a timetable creates a `publications` document with
`pushStatus: "pending"`. The `process-publications` GitHub Actions
workflow runs every five minutes, sends FCM notifications to employee
devices, removes stale tokens, and marks the publication as sent. It
needs the `FIREBASE_SERVICE_ACCOUNT` repository secret.

A device has one FCM token, shared by whoever signs in on it. The
token follows the last signed-in user: signing in with notification
permission already granted re-registers the token under that user, and
signing out removes it from the departing user. The notification
script also resolves ownership globally (most recently updated record
wins), so personal shift reminders go only to the device's current
owner, while timetable publications still go to all employees (one
copy per device).

## Next-shift card & shift reminders

The timetable tab opens with a card for the signed-in user's own
employee record: their next shift (in-progress and overnight shifts
included), shifts done/total this month, and hours worked this month.
It is localized IT/EN like the rest of the app.

The same `process-publications` workflow also sends per-employee shift
reminder pushes (Italian text) in Europe/Rome time:

- **Evening before:** at/after 18:00 for tomorrow's shift.
- **Soon:** within 2 hours before the shift starts.

Reminders go only to the shift owner's devices
(`employees` → `authUID` → `users/{uid}/pushTokens`, active profile
required). Each reminder is claimed first as a deterministic
`shiftReminders/{shiftId}_evening` / `{shiftId}_soon` document, so
overlapping cron runs never send duplicates; employees with no push
tokens are skipped without claiming, so enabling notifications inside
the window still works. No Firestore rules change is needed: clients
are denied by the catch-all rule and the Admin SDK bypasses rules.

## Payroll, employee earnings & automated invoice emails

- **Manager Payroll (`Stipendi`)** — visible only to managers:
  - **Automatic pay calculation:** defaults to half shift (`≤ 6 h` = `€ 50,00`)
    and full shift (`> 6 h`, e.g. `9 h` = `€ 70,00`). Managers can adjust the
    default threshold/rates and configure any employee with custom shift rates
    or a dedicated **hourly rate (`€/ora`)** (also available when adding a new
    employee).
  - **Periods:** supports both monthly navigation and custom date ranges
    (weekly, last 14 days, or any custom start/end date).
  - **PDF invoices:** marking an employee as paid generates a detailed A4 PDF
    invoice with shift-by-shift work dates, times, departments, hours, and
    totals without storing payment history in Firestore.
- **Employee Privacy & Personal Earnings (`Guadagni` / `Earnings`):**
  - Employees do not see the **Dipendenti** or **Ore** tabs (preventing
    visibility into other employees' working hours or totals).
  - Instead, employees have a private **I miei guadagni** tab showing only
    their own worked days, hours, shift breakdown, and total earnings.
  - `firestore.rules` restricts `payrollSettings` so employees can only read
    default shift rates and their own pay config (`authUID == request.auth.uid`),
    never other employees' rates.
- **Free automated email delivery:** clicking **Invia automaticamente via
  Email** queues an invoice in `payrollEmailQueue`. The
  `process-payroll-emails` GitHub Actions workflow generates the PDF, emails
  it to the employee with the PDF attached, and deletes the queue item after
  delivery. To enable automated emailing:
  1. Deploy the updated `firestore.rules` to Firebase.
  2. In GitHub → Settings → Secrets and variables → Actions, add either:
     - **Free Gmail SMTP (recommended, 500 emails/day free):** `SMTP_USER`
       (your Gmail address) and `SMTP_PASS` (a Google App Password). Optional:
       `SMTP_HOST` (default `smtp.gmail.com`), `SMTP_PORT` (default `465`),
       `SMTP_FROM`.
     - **Or Resend free tier (3,000 emails/month free):** `RESEND_API_KEY`
       and optional `RESEND_FROM`.
  - Without secrets configured, managers can still download the PDF and use
    **Condividi / Apri Email** (native Share with PDF on mobile, or PDF
    download + pre-filled email on desktop).
