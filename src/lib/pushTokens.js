/**
 * Push-token ownership.
 *
 * One browser/device has a single FCM token, but that same token string
 * can end up saved under several users/{uid}/pushTokens collections when
 * different people sign in on the same device and enable notifications.
 * Without ownership resolution the device then receives every one of
 * those users' personal notifications (e.g. shift reminders).
 *
 * Rule: a token belongs to the owner whose record was most recently
 * updated (the last user to sign in / enable notifications on that
 * device). Older copies under other users are ignored when sending.
 */

function timestampMillis(value) {
  if (value == null) {
    return null;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (value instanceof Date) {
    const millis = value.getTime();
    return Number.isFinite(millis) ? millis : null;
  }
  if (typeof value === "string") {
    const millis = Date.parse(value);
    return Number.isFinite(millis) ? millis : null;
  }
  if (typeof value.toMillis === "function") {
    const millis = value.toMillis();
    return Number.isFinite(millis) ? millis : null;
  }
  const seconds = value.seconds ?? value._seconds;
  if (typeof seconds === "number") {
    const nanoseconds = value.nanoseconds ?? value._nanoseconds ?? 0;
    return seconds * 1000 + Math.floor(nanoseconds / 1e6);
  }
  return null;
}

/**
 * Ownership timestamp for a token record: updatedAt wins, createdAt is
 * the fallback for records saved before updatedAt existed. Records with
 * neither sort as oldest.
 */
export function pushTokenOwnershipMillis(entry) {
  return (
    timestampMillis(entry?.updatedAt) ??
    timestampMillis(entry?.createdAt) ??
    Number.NEGATIVE_INFINITY
  );
}

function compareEntries(a, b) {
  const byTime =
    pushTokenOwnershipMillis(b) - pushTokenOwnershipMillis(a);
  if (byTime !== 0) {
    return byTime;
  }
  // Deterministic tie-break so every run picks the same owner.
  const byUser = String(a.userID ?? "").localeCompare(
    String(b.userID ?? "")
  );
  if (byUser !== 0) {
    return byUser;
  }
  return String(a.tokenID ?? "").localeCompare(String(b.tokenID ?? ""));
}

/**
 * Given token records from every user
 * ({ token, userID, tokenID, createdAt, updatedAt, ... }), return only
 * the owning record per token string. This also dedupes the same token
 * saved twice under one user. Output order is deterministic
 * (userID, then tokenID).
 */
export function ownedPushTokens(entries) {
  const winnerByToken = new Map();

  for (const entry of entries ?? []) {
    if (!entry || typeof entry.token !== "string" || !entry.token) {
      continue;
    }
    const current = winnerByToken.get(entry.token);
    if (!current || compareEntries(entry, current) < 0) {
      winnerByToken.set(entry.token, entry);
    }
  }

  return [...winnerByToken.values()].sort((a, b) => {
    const byUser = String(a.userID ?? "").localeCompare(
      String(b.userID ?? "")
    );
    if (byUser !== 0) {
      return byUser;
    }
    return String(a.tokenID ?? "").localeCompare(String(b.tokenID ?? ""));
  });
}
