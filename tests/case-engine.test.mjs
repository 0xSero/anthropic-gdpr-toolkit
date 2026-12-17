import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const E = require("../case-engine.js");

const RULES = {
  uk_eu: {
    key: "uk_eu",
    label: "UK GDPR and EU GDPR",
    citations: ["UK GDPR Art. 12(3) & 12A; EU GDPR Art. 12(3)"],
    response: { months: 1 },
    extension: { months: 2, noticeWithin: { months: 1 } },
    appeal: { consumerWindowDays: null, consumerWindowNote: "Complaint to the ICO or Irish DPC", responseDays: null },
    complaint: "UK ICO or Irish DPC"
  },
  us_ccpa: {
    key: "us_ccpa",
    label: "California CCPA/CPRA",
    citations: ["Cal. Civ. Code § 1798.130; 11 CCR § 7021"],
    acknowledgement: { businessDays: 10 },
    response: { days: 45 },
    extension: { days: 45, noticeWithin: { days: 45 } },
    appeal: { consumerWindowDays: null, consumerWindowNote: "Appeal via privacy@anthropic.com", responseDays: null },
    complaint: "California Privacy Protection Agency or State Attorney General"
  },
  us_wa_mhmda: {
    key: "us_wa_mhmda",
    label: "Washington My Health My Data Act",
    citations: ["RCW 19.373.040(1)(g)-(h)"],
    response: { days: 45 },
    extension: { days: 45, noticeWithin: { days: 45 } },
    appeal: { consumerWindowDays: null, consumerWindowNote: "Within a reasonable period after the decision", responseDays: 45 },
    complaint: "Washington State Attorney General"
  },
  ca: {
    key: "ca",
    label: "Canada PIPEDA",
    citations: ["PIPEDA s. 8(3)-(4)"],
    response: { days: 30 },
    extension: { days: 30, noticeWithin: { days: 30 } },
    complaint: "Office of the Privacy Commissioner of Canada"
  }
};

function baseState(overrides = {}) {
  return {
    schemaVersion: 1,
    title: "Test case",
    jurisdiction: "uk_eu",
    requestType: "Access request",
    sentDate: "2026-06-15",
    events: [{ type: "sent", date: "2026-06-15", summary: "Notice emailed" }],
    artifacts: [{
      name: "notice.txt",
      kind: "notice",
      size: 123,
      sha256: "a".repeat(64)
    }],
    notes: "Keep a copy of the sent email.",
    ...overrides
  };
}

test("SHA-256 hashing matches the standard abc vector and accepts byte inputs", async () => {
  const expected = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
  assert.equal(await E.sha256Hex("abc"), expected);
  assert.equal(await E.sha256Hex(new TextEncoder().encode("abc")), expected);
  const buffer = new TextEncoder().encode("abc").buffer;
  assert.equal(await E.sha256Hex(buffer), expected);
  await assert.rejects(() => E.sha256Hex(123), /expects a string, ArrayBuffer, or typed array/);

  const artifact = await E.createArtifact({ name: "notice.txt", kind: "notice", bytes: "abc" });
  assert.deepEqual(artifact, { name: "notice.txt", kind: "notice", sha256: expected, size: 3 });
  await assert.rejects(() => E.createArtifact({ name: "", bytes: "abc" }), /artifact name is required/);
  await assert.rejects(() => E.createArtifact({ name: "x", bytes: 123 }), /expects a string/);
});

test("ISO date helpers reject invalid dates and clamp calendar months", () => {
  for (const bad of ["2026-02-30", "2026-13-01", "2026-00-10", "06/15/2026", "", 20260615]) {
    assert.throws(() => E.parseISODate(bad), /Invalid ISO date|Invalid calendar date/);
  }
  assert.equal(E.addCalendarDaysISO("2026-06-15", 45), "2026-07-30");
  assert.equal(E.addCalendarDaysISO("2028-03-01", 0), "2028-03-01");
  assert.equal(E.addBusinessDaysISO("2026-06-15", 0), "2026-06-15");
  assert.equal(E.addBusinessDaysISO("2026-06-15", 10), "2026-06-29");
  assert.equal(E.addBusinessDaysISO("2026-06-19", 1), "2026-06-22");

  const monthCases = [
    ["2026-01-31", 1, "2026-02-28"],
    ["2028-01-31", 1, "2028-02-29"],
    ["2026-08-31", 1, "2026-09-30"],
    ["2026-03-31", 1, "2026-04-30"],
    ["2026-04-30", 1, "2026-05-30"],
    ["2026-12-31", 1, "2027-01-31"],
    ["2026-01-15", 1, "2026-02-15"],
    ["2026-01-31", 2, "2026-03-31"]
  ];
  for (const [start, months, expected] of monthCases) {
    assert.equal(E.addCalendarMonthsISO(start, months), expected, `${start} + ${months} month(s)`);
  }
  assert.equal(E.applyDuration("2026-01-31", { months: 1 }), "2026-02-28");
  assert.equal(E.applyDuration("2026-06-15", { days: 45 }), "2026-07-30");
  assert.equal(E.applyDuration("2026-06-15", { businessDays: 10 }), "2026-06-29");
  assert.equal(E.applyDuration("2026-06-15", null), null);
  assert.throws(() => E.applyDuration("2026-06-15", {}), /needs one of days/);
  assert.throws(() => E.applyDuration("2026-06-15", { days: 5, months: 1 }), /exactly one of/);
  assert.throws(() => E.applyDuration("2026-06-15", { days: 0 }), /positive integer/);
  assert.throws(() => E.addCalendarMonthsISO("2026-01-31", -1), /non-negative integer/);
});

test("case validation, JSON round-trips and append helpers fail closed", () => {
  const state = baseState();
  assert.deepEqual(E.validateCase(state), { ok: true, errors: [] });
  const roundTrip = E.parseCaseJson(E.stringifyCase(state));
  assert.deepEqual(roundTrip, state);

  const invalidCases = [
    [null, /JSON object/],
    [baseState({ schemaVersion: 2 }), /schemaVersion/],
    [baseState({ jurisdiction: "" }), /jurisdiction/],
    [baseState({ requestType: "" }), /requestType/],
    [baseState({ sentDate: "2026-02-30" }), /sentDate/],
    [baseState({ events: [{ type: "bogus", date: "2026-06-15" }] }), /type is invalid/],
    [baseState({ events: [{ type: "response", date: "2026-06-01" }] }), /before sentDate/],
    [baseState({ artifacts: [{ name: "notice.txt", sha256: "abc" }] }), /64-character hex/],
    [baseState({ notes: 42 }), /notes must be a string/]
  ];
  for (const [candidate, pattern] of invalidCases) {
    const result = E.validateCase(candidate);
    assert.equal(result.ok, false);
    assert.match(result.errors.join("; "), pattern);
  }
  assert.throws(() => E.stringifyCase(baseState({ jurisdiction: "" })), /Invalid case file/);
  assert.throws(() => E.parseCaseJson("{not json"), /Invalid case JSON/);
  assert.throws(() => E.parseCaseJson(JSON.stringify(baseState({ sentDate: "bad" }))), /Invalid case file/);
  assert.throws(() => E.createCase("not an object"), /expects an object/);
  const created = E.createCase({ title: "New", jurisdiction: "uk_eu" });
  assert.deepEqual(created.events, []);
  assert.deepEqual(created.artifacts, []);
  assert.equal(created.schemaVersion, 1);

  const withEvent = E.appendEvent(state, { type: "acknowledgement", date: "2026-06-16", summary: "Ticket opened" });
  assert.equal(state.events.length, 1);
  assert.equal(withEvent.events.length, 2);
  assert.equal(withEvent.events[1].type, "acknowledgement");
  assert.throws(() => E.appendEvent(state, { type: "bogus", date: "2026-06-16" }), /type is invalid/);
  assert.throws(() => E.appendEvent(state, { type: "note", date: "2026-06-01" }), /before sentDate/);

  const withArtifact = E.appendArtifact(state, { name: "reply.txt", kind: "response", sha256: "b".repeat(64) });
  assert.equal(state.artifacts.length, 1);
  assert.equal(withArtifact.artifacts.length, 2);
  assert.throws(() => E.appendArtifact(state, { name: "bad.txt", sha256: "xyz" }), /64-character hex/);
});

test("deadline computation clamps calendar months, handles extensions and appeal windows", () => {
  const ukState = baseState({
    jurisdiction: "uk_eu",
    sentDate: "2026-01-31",
    events: [{ type: "sent", date: "2026-01-31" }]
  });
  const uk = E.computeDeadlines(ukState, RULES.uk_eu);
  assert.equal(uk.acknowledgementDue, null);
  assert.equal(uk.responseDue, "2026-02-28");
  assert.equal(uk.extensionNoticeDue, "2026-02-28");
  assert.equal(uk.extensionMaxDue, "2026-04-28");
  assert.equal(uk.effectiveResponseDue, "2026-02-28");
  assert.equal(uk.responseDate, null);
  assert.equal(uk.responseOnTime, null);
  assert.deepEqual(uk.extensionWarnings, []);

  const ukExtended = E.computeDeadlines(baseState({
    jurisdiction: "uk_eu",
    sentDate: "2026-01-31",
    events: [
      { type: "sent", date: "2026-01-31" },
      { type: "extension-notice", date: "2026-02-20", summary: "Two-month extension" }
    ]
  }), RULES.uk_eu);
  assert.equal(ukExtended.extensionUsed, true);
  assert.equal(ukExtended.extensionTimely, true);
  assert.equal(ukExtended.effectiveResponseDue, "2026-04-28");

  const ukCustom = E.computeDeadlines(baseState({
    jurisdiction: "uk_eu",
    sentDate: "2026-01-31",
    events: [
      { type: "sent", date: "2026-01-31" },
      { type: "extension-notice", date: "2026-02-20", extendedDue: "2026-03-31" },
      { type: "response", date: "2026-03-30", summary: "Answered" }
    ]
  }), RULES.uk_eu);
  assert.equal(ukCustom.effectiveResponseDue, "2026-03-31");
  assert.equal(ukCustom.responseDate, "2026-03-30");
  assert.equal(ukCustom.responseOnTime, true);
  assert.deepEqual(ukCustom.extensionWarnings, []);

  const ukBadExtension = E.computeDeadlines(baseState({
    jurisdiction: "uk_eu",
    sentDate: "2026-01-31",
    events: [
      { type: "sent", date: "2026-01-31" },
      { type: "extension-notice", date: "2026-03-10", extendedDue: "2026-06-01" }
    ]
  }), RULES.uk_eu);
  assert.equal(ukBadExtension.extensionTimely, false);
  assert.match(ukBadExtension.extensionWarnings.join("; "), /later than 2026-02-28/);
  assert.match(ukBadExtension.extensionWarnings.join("; "), /later than the maximum 2026-04-28/);

  const ccpa = E.computeDeadlines(baseState({
    jurisdiction: "us_ccpa",
    sentDate: "2026-06-15",
    events: [{ type: "sent", date: "2026-06-15" }]
  }), RULES.us_ccpa);
  assert.equal(ccpa.acknowledgementDue, "2026-06-29");
  assert.equal(ccpa.responseDue, "2026-07-30");
  assert.equal(ccpa.extensionNoticeDue, "2026-07-30");
  assert.equal(ccpa.extensionMaxDue, "2026-09-13");
  assert.equal(ccpa.effectiveResponseDue, "2026-07-30");

  const ccpaExtended = E.computeDeadlines(baseState({
    jurisdiction: "us_ccpa",
    sentDate: "2026-06-15",
    events: [
      { type: "sent", date: "2026-06-15" },
      { type: "extension-notice", date: "2026-07-01" }
    ]
  }), RULES.us_ccpa);
  assert.equal(ccpaExtended.extensionUsed, true);
  assert.equal(ccpaExtended.effectiveResponseDue, "2026-09-13");

  const pipeda = E.computeDeadlines(baseState({
    jurisdiction: "ca",
    sentDate: "2026-06-15",
    events: [{ type: "sent", date: "2026-06-15" }]
  }), RULES.ca);
  assert.equal(pipeda.responseDue, "2026-07-15");
  assert.equal(pipeda.extensionNoticeDue, "2026-07-15");
  assert.equal(pipeda.extensionMaxDue, "2026-08-14");

  const mhmdaAppeal = E.computeDeadlines(baseState({
    jurisdiction: "us_wa_mhmda",
    sentDate: "2026-06-15",
    events: [
      { type: "sent", date: "2026-06-15" },
      { type: "response", date: "2026-07-30", summary: "Partial response" },
      { type: "appeal", date: "2026-08-10", summary: "Appeal filed" }
    ]
  }), RULES.us_wa_mhmda);
  assert.equal(mhmdaAppeal.responseDue, "2026-07-30");
  assert.equal(mhmdaAppeal.appealWindowDue, null);
  assert.match(mhmdaAppeal.appealWindowNote, /reasonable period/);
  assert.equal(mhmdaAppeal.appealResponseDue, "2026-09-24");

  assert.throws(() => E.computeDeadlines(baseState({ jurisdiction: "" }), RULES.uk_eu), /jurisdiction/);
  assert.throws(() => E.computeDeadlines(baseState(), { key: "x", label: "X", citations: [] }), /citations/);
  assert.throws(() => E.computeDeadlines(baseState(), { key: "x", label: "X", citations: ["c"], response: { days: 0 } }), /positive integer/);
});

test("case evaluation reports pending, done, late, overdue, appeal and complaint statuses", () => {
  const ukState = baseState({
    jurisdiction: "uk_eu",
    sentDate: "2026-01-31",
    events: [{ type: "sent", date: "2026-01-31" }]
  });
  const ukPending = E.evaluateCase(ukState, RULES, "2026-02-28");
  assert.equal(ukPending.ok, true);
  const pendingResponse = ukPending.statuses.find((s) => s.key === "response");
  assert.equal(pendingResponse.status, "pending");
  assert.equal(pendingResponse.due, "2026-02-28");

  const ukOverdue = E.evaluateCase(ukState, RULES, "2026-03-01");
  const overdueResponse = ukOverdue.statuses.find((s) => s.key === "response");
  assert.equal(overdueResponse.status, "overdue");
  assert.equal(ukOverdue.statuses.find((s) => s.key === "extension-notice").status, "window-closed");
  assert.equal(ukOverdue.statuses.find((s) => s.key === "appeal").status, "pending");
  assert.equal(ukOverdue.statuses.find((s) => s.key === "complaint").status, "available");

  const ccpaBeforeAck = E.evaluateCase(baseState({
    jurisdiction: "us_ccpa",
    sentDate: "2026-06-15",
    events: [{ type: "sent", date: "2026-06-15" }]
  }), RULES, "2026-06-20");
  assert.equal(ccpaBeforeAck.statuses.find((s) => s.key === "acknowledgement").status, "pending");
  assert.equal(ccpaBeforeAck.statuses.find((s) => s.key === "extension-notice").status, "available");

  const ccpaAcked = E.evaluateCase(baseState({
    jurisdiction: "us_ccpa",
    sentDate: "2026-06-15",
    events: [
      { type: "sent", date: "2026-06-15" },
      { type: "acknowledgement", date: "2026-06-24", summary: "Received request #123" }
    ]
  }), RULES, "2026-06-30");
  assert.equal(ccpaAcked.statuses.find((s) => s.key === "acknowledgement").status, "done");

  const ccpaLate = E.evaluateCase(baseState({
    jurisdiction: "us_ccpa",
    sentDate: "2026-06-15",
    events: [
      { type: "sent", date: "2026-06-15" },
      { type: "response", date: "2026-08-05", summary: "Answered late" }
    ]
  }), RULES, "2026-08-10");
  assert.equal(ccpaLate.statuses.find((s) => s.key === "response").status, "late");

  const ccpaExtended = E.evaluateCase(baseState({
    jurisdiction: "us_ccpa",
    sentDate: "2026-06-15",
    events: [
      { type: "sent", date: "2026-06-15" },
      { type: "extension-notice", date: "2026-07-01", summary: "45-day extension" }
    ]
  }), RULES, "2026-08-01");
  assert.equal(ccpaExtended.statuses.find((s) => s.key === "extension-notice").status, "done");
  assert.equal(ccpaExtended.statuses.find((s) => s.key === "response").status, "pending");
  assert.equal(ccpaExtended.statuses.find((s) => s.key === "response").due, "2026-09-13");

  const mhmdaState = baseState({
    jurisdiction: "us_wa_mhmda",
    sentDate: "2026-06-15",
    events: [
      { type: "sent", date: "2026-06-15" },
      { type: "response", date: "2026-07-30", summary: "Partial response" },
      { type: "appeal", date: "2026-08-10", summary: "Appeal filed" }
    ]
  });
  const mhmdaPending = E.evaluateCase(mhmdaState, RULES, "2026-08-20");
  assert.equal(mhmdaPending.statuses.find((s) => s.key === "appeal").status, "done");
  assert.equal(mhmdaPending.statuses.find((s) => s.key === "appeal-response").status, "pending");
  assert.equal(mhmdaPending.statuses.find((s) => s.key === "appeal-response").due, "2026-09-24");

  const mhmdaOverdue = E.evaluateCase(mhmdaState, RULES, "2026-09-25");
  assert.equal(mhmdaOverdue.statuses.find((s) => s.key === "appeal-response").status, "overdue");

  const mhmdaAnswered = E.evaluateCase(baseState({
    jurisdiction: "us_wa_mhmda",
    sentDate: "2026-06-15",
    events: [
      { type: "sent", date: "2026-06-15" },
      { type: "response", date: "2026-07-30" },
      { type: "appeal", date: "2026-08-10" },
      { type: "appeal-response", date: "2026-09-10" }
    ]
  }), RULES, "2026-09-25");
  assert.equal(mhmdaAnswered.statuses.find((s) => s.key === "appeal-response").status, "done");

  const withComplaint = E.evaluateCase(baseState({
    jurisdiction: "uk_eu",
    events: [
      { type: "sent", date: "2026-06-15" },
      { type: "complaint", date: "2026-08-01" }
    ]
  }), RULES, "2026-08-10");
  assert.equal(withComplaint.statuses.find((s) => s.key === "complaint").status, "filed");

  const badState = E.evaluateCase(baseState({ jurisdiction: "" }), RULES, "2026-06-20");
  assert.equal(badState.ok, false);
  assert.match(badState.errors.join("; "), /jurisdiction/);
  const missingRule = E.evaluateCase(baseState({ jurisdiction: "zz" }), RULES, "2026-06-20");
  assert.equal(missingRule.ok, false);
  assert.match(missingRule.errors.join("; "), /No deadline rule/);
  const badAsOf = E.evaluateCase(baseState(), RULES, "2026-02-30");
  assert.equal(badAsOf.ok, false);
});

test("packet rendering includes deadlines, citations, timeline, hashes and notes", () => {
  const state = baseState({
    title: "Ada | Example case",
    jurisdiction: "us_ccpa",
    requestType: "Access request",
    sentDate: "2026-06-15",
    events: [
      { type: "sent", date: "2026-06-15", summary: "Notice emailed | tracked" },
      { type: "response", date: "2026-08-05", summary: "Late reply\nwith two lines" }
    ],
    artifacts: [{
      name: "notice.txt",
      kind: "notice",
      size: 123,
      sha256: "A".repeat(64)
    }],
    notes: "Follow up with the CPPA if needed."
  });
  const packet = E.renderPacket(state, RULES, { asOf: "2026-08-10" });
  assert.match(packet, /^# Privacy Rights Case File: Ada \| Example case\n/);
  assert.match(packet, /Jurisdiction \/ rule: California CCPA\/CPRA \(us_ccpa\)/);
  assert.match(packet, /Request type: Access request/);
  assert.match(packet, /Notice sent: 2026-06-15/);
  assert.match(packet, /As of: 2026-08-10/);
  assert.match(packet, /## Deadline calculations/);
  assert.match(packet, /\| Response \| 2026-07-30 \| late: Response dated 2026-08-05 \|/);
  assert.match(packet, /Cal\. Civ\. Code § 1798\.130; 11 CCR § 7021/);
  assert.match(packet, /## Timeline/);
  assert.match(packet, /\| 2026-06-15 \| sent \| Notice emailed \\\| tracked \|/);
  assert.match(packet, /\| 2026-08-05 \| response \| Late reply with two lines \|/);
  assert.match(packet, /## Evidence artifacts/);
  assert.match(packet, new RegExp("`" + "a".repeat(64) + "`"));
  assert.match(packet, /## Notes/);
  assert.match(packet, /Follow up with the CPPA if needed\./);
  assert.doesNotMatch(packet, /undefined|NaN|\[object Object\]/);

  assert.throws(() => E.renderPacket(baseState({ jurisdiction: "" }), RULES, { asOf: "2026-08-10" }), /Cannot render packet/);
  assert.throws(() => E.renderPacket(baseState(), { uk_eu: { key: "uk_eu", label: "UK", citations: [] } }, { asOf: "2026-08-10" }), /Cannot render packet/);

  const minimal = E.renderPacket(baseState({ jurisdiction: "uk_eu", events: [{ type: "sent", date: "2026-06-15" }], artifacts: [], notes: "" }), RULES, { asOf: "2026-06-20" });
  assert.match(minimal, /- No artifacts hashed\./);
  assert.doesNotMatch(minimal, /## Notes/);
});
