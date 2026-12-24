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

## Employee identity

Timetable records live in `employees`; logins live in Firebase Auth with a
profile in `users/{uid}`. When a manager adds an employee, use the same
email the employee signs in with. On first sign-in the app links the
record by setting `employees/{id}.authUID` automatically (the rules allow
only that one-field self-link).

## Push notifications

Publishing a timetable creates a `publications` document with
`pushStatus: "pending"`. The `process-publications` GitHub Actions
workflow runs every five minutes, sends FCM notifications to employee
devices, removes stale tokens, and marks the publication as sent. It
needs the `FIREBASE_SERVICE_ACCOUNT` repository secret.
