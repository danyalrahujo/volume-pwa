import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

const serviceAccount = JSON.parse(
  process.env.FIREBASE_SERVICE_ACCOUNT
);

initializeApp({
  credential: cert(serviceAccount)
});

const db = getFirestore();
const messaging = getMessaging();

function formatPublicationPeriod(type) {
  switch (type) {
    case "this-week":
      return "this week";

    case "next-week":
      return "next week";

    case "next-2-weeks":
      return "the next 2 weeks";

    case "this-month":
      return "this month";

    default:
      return "the selected period";
  }
}

async function getEmployeeTokens() {
  const usersSnapshot = await db
    .collection("users")
    .where("role", "==", "employee")
    .get();

  const tokens = [];

  for (const userDoc of usersSnapshot.docs) {
    const userData = userDoc.data();

    if (userData.role !== "employee") {
      continue;
    }

    const tokenSnapshot = await userDoc.ref
      .collection("pushTokens")
      .get();

    tokenSnapshot.forEach((tokenDoc) => {
      const tokenData = tokenDoc.data();

      if (tokenData.token) {
        tokens.push({
          token: tokenData.token,
          userID: userDoc.id,
          tokenID: tokenDoc.id
        });
      }
    });
  }

  return tokens;
}

async function processPublications() {
  try {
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

    const employeeTokens = await getEmployeeTokens();

    if (employeeTokens.length === 0) {
      console.log("No employee push tokens found.");
      return;
    }

    console.log(
      `Found ${employeeTokens.length} employee device(s).`
    );

    for (const publicationDoc of newPublications) {
      const publication = publicationDoc.data();

      const periodText = formatPublicationPeriod(
        publication.type
      );

      let successCount = 0;
      let failureCount = 0;

      // FCM multicast accepts at most 500 tokens per call.
      for (let index = 0; index < employeeTokens.length; index += 500) {
        const chunk = employeeTokens.slice(index, index + 500);
        const response = await messaging.sendEachForMulticast({
          tokens: chunk.map((item) => item.token),
          notification: {
            title: "Timetable Published",
            body: `The timetable for ${periodText} is now available.`
          },
          data: {
            type: "timetable_published",
            publicationID: publicationDoc.id,
            url: "https://danyalrahujo.github.io/volume-pwa/"
          }
        });

        successCount += response.successCount;
        failureCount += response.failureCount;

        // Remove tokens FCM says are no longer registered, so future
        // publications do not keep retrying dead devices.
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
  } catch (error) {
    console.error(
      "Publication processor error:",
      error
    );

    process.exitCode = 1;
  }
}

processPublications();