import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_LANGUAGE,
  TRANSLATIONS,
  getLocale,
  normalizeLanguage,
  translate
} from "./i18n.js";
import { provisioningErrorMessage } from "./employeeProvisioning.js";

test("IT and EN dictionaries have identical key sets", () => {
  const itKeys = Object.keys(TRANSLATIONS.it).sort();
  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  assert.deepEqual(enKeys, itKeys);
  assert.ok(itKeys.length > 50);
});

test("normalizeLanguage and getLocale handle variants safely", () => {
  assert.equal(normalizeLanguage("en"), "en");
  assert.equal(normalizeLanguage("EN-US"), "en");
  assert.equal(normalizeLanguage("it-IT"), "it");
  assert.equal(normalizeLanguage("fr"), DEFAULT_LANGUAGE);
  assert.equal(normalizeLanguage(null), DEFAULT_LANGUAGE);

  assert.equal(getLocale("it"), "it-IT");
  assert.equal(getLocale("en"), "en-GB");
});

test("translate interpolates parameters and falls back safely", () => {
  assert.equal(
    translate("it", "common.employeesCount", { count: 5 }),
    "5 dipendenti"
  );
  assert.equal(
    translate("en", "common.employeesCount", { count: 5 }),
    "5 employees"
  );
  assert.equal(translate("en", "missing.key"), "missing.key");
});

test("provisioningErrorMessage supports both Italian and English", () => {
  assert.match(
    provisioningErrorMessage({ code: "auth/email-already-in-use" }, "it"),
    /già un account/
  );
  assert.match(
    provisioningErrorMessage({ code: "auth/email-already-in-use" }, "en"),
    /already exists/
  );
});
