import assert from "node:assert/strict";
import test from "node:test";
import { ownedPushTokens } from "./pushTokens.js";

test("same token under multiple owners: latest updatedAt wins", () => {
  const owned = ownedPushTokens([
    {
      token: "device-token",
      userID: "employee-a",
      tokenID: "t1",
      createdAt: 1000,
      updatedAt: 2000
    },
    {
      token: "device-token",
      userID: "manager",
      tokenID: "t1",
      createdAt: 500,
      updatedAt: 3000
    },
    {
      token: "device-token",
      userID: "employee-b",
      tokenID: "t1",
      createdAt: 4000,
      updatedAt: 1500
    }
  ]);

  assert.equal(owned.length, 1);
  assert.equal(owned[0].userID, "manager");
});

test("unique tokens are all kept, deduped within a user", () => {
  const owned = ownedPushTokens([
    { token: "a-phone", userID: "a", tokenID: "1", updatedAt: 100 },
    { token: "a-phone", userID: "a", tokenID: "2", updatedAt: 200 },
    { token: "a-tablet", userID: "a", tokenID: "3", updatedAt: 50 },
    { token: "b-phone", userID: "b", tokenID: "1", updatedAt: 10 }
  ]);

  assert.deepEqual(
    owned.map((entry) => `${entry.userID}:${entry.token}:${entry.tokenID}`),
    ["a:a-phone:2", "a:a-tablet:3", "b:b-phone:1"]
  );
});

test("missing timestamps fall back to createdAt, then oldest", () => {
  const owned = ownedPushTokens([
    { token: "shared", userID: "no-times", tokenID: "1" },
    { token: "shared", userID: "created-only", tokenID: "1", createdAt: 100 },
    { token: "other", userID: "no-times", tokenID: "2" }
  ]);

  assert.deepEqual(
    owned.map((entry) => `${entry.userID}:${entry.token}`),
    ["created-only:shared", "no-times:other"]
  );
});

test("Firestore-like timestamps and deterministic ties", () => {
  const owned = ownedPushTokens([
    {
      token: "shared",
      userID: "zeta",
      tokenID: "1",
      updatedAt: { seconds: 10, nanoseconds: 0 }
    },
    {
      token: "shared",
      userID: "alpha",
      tokenID: "1",
      updatedAt: { toMillis: () => 10000 }
    },
    { token: "", userID: "alpha", tokenID: "empty" },
    { userID: "alpha", tokenID: "missing" },
    null
  ]);

  assert.equal(owned.length, 1);
  assert.equal(owned[0].userID, "alpha");
});
