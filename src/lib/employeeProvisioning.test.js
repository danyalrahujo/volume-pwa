import assert from "node:assert/strict";
import test from "node:test";
import {
  generateTemporaryPassword,
  isValidEmailAddress,
  provisioningErrorMessage
} from "./employeeProvisioning.js";

test("temporary passwords are long and random", () => {
  const first = generateTemporaryPassword();
  const second = generateTemporaryPassword();
  assert.equal(first.length, 44);
  assert.match(first, /[A-Z]/);
  assert.match(first, /[a-z]/);
  assert.match(first, /[0-9]/);
  assert.match(first, /[^A-Za-z0-9]/);
  assert.notEqual(first, second);
});

test("email validation accepts normal addresses and rejects malformed ones", () => {
  assert.equal(isValidEmailAddress("mike@example.com"), true);
  assert.equal(isValidEmailAddress("mike@example"), false);
  assert.equal(isValidEmailAddress("mike example.com"), false);
});

test("provisioning errors are explained in Italian", () => {
  assert.match(
    provisioningErrorMessage({ code: "auth/email-already-in-use" }),
    /già un account/
  );
  assert.match(
    provisioningErrorMessage({ code: "permission-denied" }),
    /Permesso negato/
  );
  assert.match(provisioningErrorMessage(new Error("boom")), /Impossibile/);
});
