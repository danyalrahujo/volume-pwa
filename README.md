# VOLUME — Shift Scheduling & Payroll PWA

![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%C2%B7%20Firestore%20%C2%B7%20FCM-ffca28?logo=firebase&logoColor=black)
![PWA](https://img.shields.io/badge/PWA-installable-173b75)
![Tests](https://img.shields.io/badge/tests-54%20passing-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

A production shift-scheduling and payroll web app built for a real hospitality
team in Florence, Italy — realtime timetable, role-based access, automatic
employee onboarding, push reminders, and payroll with PDF invoices.

**▶ Live app:** https://danyalrahujo.github.io/volume-pwa/
*(private team app — login required; screenshots below use demo data)*

![Weekly timetable with next-shift card](docs/screenshots/timetable.png)

## Screenshots

| Payroll | Roles & permissions |
| --- | --- |
| ![Payroll](docs/screenshots/payroll.png) | ![Roles](docs/screenshots/roles.png) |

![Installable PWA with push reminders](docs/screenshots/mobile.png)

## What it does

### Scheduling
- Realtime weekly timetable by department (Bar, Sala, Piattini,
  Preparazione/Ricevimento), including overnight shifts
- Shift presets, multi-date shift creation, overlap validation
- Day-off, shift-change and shift-swap requests with manager approval
- Publish timetable → push notification to **all roles**; WhatsApp sharing
  with PNG/PDF export

### People & access
- **Automatic onboarding:** manager adds name + email → the app creates the
  Firebase Auth login, the user profile and the linked employee record, and
  emails a set-password link. No manual Firebase Console work.
- **RBAC:** Admin, configurable Manager (per-privilege toggles), Accountant,
  Employee — enforced in the UI *and* in Firestore Security Rules
- Employee privacy: staff see only their own earnings, never colleagues' pay

### Payroll
- Half-shift / full-shift rates (€50 / €70 defaults), per-employee custom
  rates or hourly €/ora, monthly and custom periods
- A4 PDF invoice per employee with shift-by-shift breakdown
- Optional automated invoice email queue (Gmail SMTP / Resend)
- Private “My earnings” view for every employee

### Notifications
- Personal shift reminders: evening before (18:00 Europe/Rome) and 2 hours
  before start — sent **only to the shift owner**
- Timetable-publish notifications to everyone, one copy per device
- Device-token ownership handling for shared browsers (token follows the
  last signed-in user, removed on sign-out, deduplicated server-side)

### Experience
- Installable PWA (manifest, icons, standalone display)
- Italian / English toggle
- Next-shift card: upcoming shift, shifts and hours this month

## Tech stack & skills demonstrated

| Area | Technology / skill |
| --- | --- |
| Frontend | React 19, Vite, component architecture, i18n (IT/EN), responsive + PWA |
| Backend | Firebase Auth, Firestore realtime listeners, Cloud Messaging (FCM) |
| Security | Firestore Security Rules, RBAC, server-side privacy enforcement |
| Automation | GitHub Actions CI/CD, scheduled jobs (notifications, payroll email) |
| Documents | PDF invoice generation (jsPDF), PNG export (html2canvas) |
| Quality | oxlint, 54 unit tests (`node:test`), error boundaries, code splitting |

## Architecture

```mermaid
flowchart LR
    U[Employees & managers] --> PWA[React PWA<br/>GitHub Pages]
    PWA --> AUTH[Firebase Auth]
    PWA --> FS[(Firestore<br/>+ Security Rules)]
    PWA --> FCM[Firebase Cloud<br/>Messaging]
    GHA[GitHub Actions<br/>cron every 5 min] --> FS
    GHA --> FCM
    GHA --> MAIL[Payroll invoice<br/>email queue]
```

## Engineering highlights

- **Atomic writes:** multi-date shifts, request approvals, employee deletion
  and timetable publishing use Firestore batches
- **Idempotent reminders:** deterministic reminder documents are claimed
  before sending, so overlapping cron runs never double-send
- **Timezone-correct scheduling:** reminder windows computed in Europe/Rome
  wall-clock time, tested across CET/CEST
- **Safe provisioning:** secondary Firebase app instance creates employee
  logins without signing the manager out, with rollback on failure
- **CI gate:** lint + tests + build run before every GitHub Pages deploy

## Getting started

```bash
npm ci
npm run dev
```

Checks:

```bash
npm run lint
npm test
npm run build
```

You will need your own Firebase project (Auth email/password, Firestore,
Cloud Messaging) and to deploy `firestore.rules`:

```bash
npx firebase-tools deploy --only firestore:rules
```

Scheduled notifications and payroll email run in GitHub Actions and need
repository secrets (`FIREBASE_SERVICE_ACCOUNT`, plus SMTP/Resend settings
for payroll email). See `scripts/processPublications.js` and
`scripts/processPayrollEmails.js`.

Regenerate the demo screenshots:

```bash
python3 scripts/generateScreenshots.py
```

## Project structure

```text
src/
  components/   timetable, payroll, requests, roles, earnings views
  lib/          pure logic + unit tests (payroll, RBAC, reminders, i18n…)
scripts/        scheduled notification & payroll-email jobs
firestore.rules server-side access control (source of truth)
docs/           screenshots
```

## Roadmap

- Persist payment history in Firestore
- Offline support
- Native iOS widget (Capacitor + WidgetKit)

## Author

Built by **Daniyal Rahujo** — IT support specialist in Florence building real
products for real teams.
GitHub: [@danyalrahujo](https://github.com/danyalrahujo)

## License

[MIT](LICENSE) © 2026 Daniyal Rahujo
