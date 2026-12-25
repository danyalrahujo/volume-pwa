import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPublicationNotification,
  formatPublicationPeriod
} from "./publications.js";

test("formatPublicationPeriod supports both two-weeks and legacy next-2-weeks", () => {
  assert.equal(formatPublicationPeriod("this-week"), "questa settimana");
  assert.equal(formatPublicationPeriod("next-week"), "la prossima settimana");
  assert.equal(formatPublicationPeriod("two-weeks"), "le prossime 2 settimane");
  assert.equal(
    formatPublicationPeriod("next-2-weeks"),
    "le prossime 2 settimane"
  );
  assert.equal(formatPublicationPeriod("this-month"), "questo mese");
  assert.equal(formatPublicationPeriod("unknown"), "il periodo selezionato");
});

test("buildPublicationNotification formats Italian title and body", () => {
  const notif = buildPublicationNotification("two-weeks");
  assert.equal(notif.title, "Orario pubblicato");
  assert.match(notif.body, /prossime 2 settimane/);
});
