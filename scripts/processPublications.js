import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { buildPublicationNotification } from "../src/lib/publications.js";
import {
  buildShiftReminderNotification,
  dueReminders
} from "../src/lib/shiftReminders.js";
import { ownedPushTokens } from "../src/lib/pushTokens.js";

const serviceAccount = JSON.parse(
  process.env.FIREBASE_SERVICE_ACCOUNT
);

initializeApp({
  credential: cert(serviceAccount)
});

const db = getFirestore();
const messaging = getMessaging();

const APP_URL = "https://danyalrahujo.github.io/volume-pwa/";

async function getUserTokens(userID, role = null) {
  const tokenSnapshot = await db
    .collection("users")
    .doc(userID)
    .collection("pushTokens")
    .get();

  const tokens = [];

  tokenSnapshot.forEach((tokenDoc) => {
    const tokenData = tokenDoc.data();

    if (tokenData.token) {
      tokens.push({
        token: tokenData.token,
        userID,
        tokenID: tokenDoc.id,
        role,
        createdAt: tokenData.createdAt ?? null,
        updatedAt: tokenData.updatedAt ?? null
      });
    }
  });

  return tokens;
}

/**
 * Load every user's push tokens and resolve device ownership: the same
 * FCM token saved under several accounts (shared browser, multiple
 * sign-ins) belongs only to the most recently updated record, so
 * personal reminders go to the last signed-in user of that device
 * instead of everyone who ever enabled notifications on it.
 * Publications go to all roles (admin, manager, accountant, employee)
 * — filtered to owned tokens,
 * so each device gets one copy.
 */
let ownedTokensPromise = null;

function getOwnedTokens() {
  if (!ownedTokensPromise) {
    ownedTokensPromise = (async () => {
      const usersSnapshot = await db.collection("users").get();
      const allTokens = [];

      for (const userDoc of usersSnapshot.docs) {
        allTokens.push(
          ...(await getUserTokens(userDoc.id, userDoc.data().role ?? null))
        );
      }

      const owned = ownedPushTokens(allTokens);
      if (owned.length !== allTokens.length) {
        console.log(
          `Push token ownership: ${allTokens.length} token record(s), ` +
          `${owned.length} owned device(s); duplicates under older ` +
          "accounts are ignored."
        );
      }
      return owned;
    })();
  }
  return ownedTokensPromise;
}

async function getAllUserTokens() {
  // Timetable publish goes to everyone, whatever their role; owned-token
  // dedupe still ensures one copy per device.
  return getOwnedTokens();
}

/**
 * Send one notification to a list of device tokens, removing tokens FCM
 * says are no longer registered so future sends skip dead devices.
 */
async function sendToTokens(deviceTokens, notification, data) {
  let successCount = 0;
  let failureCount = 0;

  // FCM multicast accepts at most 500 tokens per call.
  for (let index = 0; index < deviceTokens.length; index += 500) {
    const chunk = deviceTokens.slice(index, index + 500);
    const response = await messaging.sendEachForMulticast({
      tokens: chunk.map((item) => item.token),
      notification,
      data
    });

    successCount += response.successCount;
    failureCount += response.failureCount;

    await Promise.all(
      response.responses.map(async (result, resultIndex) => {
        const code = result.error?.code || "";
        if (
          !result.success &&
          (code.includes("registration-token-not-registered") ||
            code.includes("invalid-registration-token"))
        ) {
          const stale = chunk[resultIndex];
          await db
            .collection("users")
            .doc(stale.userID)
            .collection("pushTokens")
            .doc(stale.tokenID)
            .delete()
            .catch(() => {});
        }
      })
    );
  }

  return { successCount, failureCount };
}

async function processPublications() {
  const publicationsSnapshot = await db
    .collection("publications")
    .where("pushStatus", "==", "pending")
    .get();

  const newPublications = publicationsSnapshot.docs;

  if (newPublications.length === 0) {
    console.log("No new publications to process.");
    return;
  }

  console.log(
    `Found ${newPublications.length} publication(s) to process.`
  );

  const allUserTokens = await getAllUserTokens();

  if (allUserTokens.length === 0) {
    console.log(
      "No push tokens found. Marking pending publications as skipped so they do not pile up."
    );
    await Promise.all(
      newPublications.map((publicationDoc) =>
        publicationDoc.ref.update({
          pushStatus: "skipped_no_tokens",
          pushProcessedAt: Timestamp.now()
        })
      )
    );
    return;
  }

  console.log(
    `Found ${allUserTokens.length} device(s) across all roles.`
  );

  for (const publicationDoc of newPublications) {
    const publication = publicationDoc.data();
    const notification = buildPublicationNotification(publication.type);

    const { successCount, failureCount } = await sendToTokens(
      allUserTokens,
      notification,
      {
        type: "timetable_published",
        publicationID: publicationDoc.id,
        url: APP_URL
      }
    );

    console.log(
      `Publication ${publicationDoc.id}: ` +
      `${successCount} sent, ${failureCount} failed.`
    );

    await publicationDoc.ref.update({
      pushStatus: "sent",
      pushSentAt: Timestamp.now()
    });

    console.log(
      `Publication ${publicationDoc.id} marked as notified.`
    );
  }
}

/**
 * Per-employee shift reminders (see src/lib/shiftReminders.js for the
 * windows): evening before at/after 18:00 Europe/Rome, and 2 hours
 * before the shift starts.
 *
 * Dedupe: a deterministic shiftReminders/{shiftId}_{type} document is
 * claimed with create() BEFORE sending, so overlapping or crashed cron
 * runs can never send the same reminder twice. Trade-off: a crash
 * between claiming and sending loses that one reminder instead of
 * duplicating it; the document keeps status "sending"/"failed" so it
 * stays visible. Reminders for employees with no push tokens are not
 * claimed, so enabling notifications inside the window still works.
 *
 * No Firestore rules change is needed: clients are denied by the
 * catch-all rule and the Admin SDK bypasses rules.
 */
async function processShiftReminders(now = new Date()) {
  // Shifts that can be due: starting within 2 hours, or tomorrow.
  // A generous date range around now covers both in any timezone.
  const rangeStart = Timestamp.fromMillis(
    now.getTime() - 36 * 60 * 60 * 1000
  );
  const rangeEnd = Timestamp.fromMillis(
    now.getTime() + 48 * 60 * 60 * 1000
  );

  const shiftsSnapshot = await db
    .collection("shifts")
    .where("date", ">=", rangeStart)
    .where("date", "<=", rangeEnd)
    .get();

  const shifts = shiftsSnapshot.docs.map((shiftDoc) => ({
    id: shiftDoc.id,
    ...shiftDoc.data()
  }));

  const due = dueReminders(shifts, now);

  if (due.length === 0) {
    console.log("No shift reminders due.");
    return;
  }

  console.log(`Found ${due.length} shift reminder(s) due.`);

  // shift.employeeID is the employees doc id; map it to the login uid.
  const employeesSnapshot = await db.collection("employees").get();
  const authUIDByEmployeeID = new Map();

  employeesSnapshot.forEach((employeeDoc) => {
    const { authUID } = employeeDoc.data();
    if (authUID) {
      authUIDByEmployeeID.set(employeeDoc.id, authUID);
    }
  });

  const tokensByUserID = new Map();

  async function tokensForUser(userID) {
    if (!tokensByUserID.has(userID)) {
      // Owned tokens only, loaded from existing user profiles: a
      // deleted employee's leftover tokens never load, and a device
      // last claimed by someone else is not reminded for this user.
      const owned = await getOwnedTokens();
      tokensByUserID.set(
        userID,
        owned.filter((entry) => entry.userID === userID)
      );
    }
    return tokensByUserID.get(userID);
  }

  for (const { shift, type, reminderId } of due) {
    const authUID = authUIDByEmployeeID.get(shift.employeeID);

    if (!authUID) {
      console.log(
        `Reminder ${reminderId}: employee ${shift.employeeID} has no linked login, skipping.`
      );
      continue;
    }

    const deviceTokens = await tokensForUser(authUID);

    if (deviceTokens.length === 0) {
      console.log(
        `Reminder ${reminderId}: no push tokens, skipping without claiming.`
      );
      continue;
    }

    const reminderRef = db.collection("shiftReminders").doc(reminderId);

    try {
      await reminderRef.create({
        shiftID: shift.id,
        employeeID: shift.employeeID,
        authUID,
        type,
        status: "sending",
        createdAt: Timestamp.now()
      });
    } catch (error) {
      if (error.code === 6 || /already exists/i.test(error.message)) {
        console.log(`Reminder ${reminderId}: already sent, skipping.`);
        continue;
      }
      throw error;
    }

    const notification = buildShiftReminderNotification(shift, type);

    try {
      const { successCount, failureCount } = await sendToTokens(
        deviceTokens,
        notification,
        {
          type: "shift_reminder",
          reminderType: type,
          shiftID: shift.id,
          url: APP_URL
        }
      );

      await reminderRef.update({
        status: successCount > 0 ? "sent" : "failed",
        successCount,
        failureCount,
        sentAt: Timestamp.now()
      });

      console.log(
        `Reminder ${reminderId}: ${successCount} sent, ${failureCount} failed.`
      );
    } catch (error) {
      await reminderRef
        .update({
          status: "failed",
          error: String(error.message || error),
          sentAt: Timestamp.now()
        })
        .catch(() => {});
      throw error;
    }
  }
}

async function main() {
  // Run both jobs even if one fails, so a publication error cannot
  // block time-sensitive shift reminders (or the other way round).
  const jobs = [
    ["Publication", processPublications],
    ["Shift reminder", processShiftReminders]
  ];

  for (const [name, job] of jobs) {
    try {
      await job();
    } catch (error) {
      console.error(`${name} processor error:`, error);
      process.exitCode = 1;
    }
  }
}

main();
