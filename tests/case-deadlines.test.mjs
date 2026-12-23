import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import vm from "node:vm";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The engine and the deadline table are classic scripts that also export for CommonJS.
const require = createRequire(import.meta.url);
const engine = require("../case-engine.js");
const rules = require("../case-deadlines.js");

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

const SENT = "2027-01-31";

function minimalCase(jurisdiction, extra = {}) {
  return engine.createCase({
    title: "Test case",
    jurisdiction,
    requestType: "Subject access request",
    sentDate: SENT,
    events: [{ type: "sent", date: SENT, summary: "Notice emailed to privacy@anthropic.com" }],
    ...extra
  });
}

test("every deadline rule validates in the engine and carries its sources", () => {
  const keys = Object.keys(rules);
  assert.deepEqual(keys.sort(), [
    "au-privacy-act", "br-lgpd", "ca-pipeda", "ch-fadp", "eu-gdpr", "kr-pipa",
    "uk-gdpr", "us-ca-ccpa", "us-co-cpa", "us-ct-ctdpa", "us-or-ocpa", "us-tx-tdpsa", "us-ut-ucpa",
    "us-va-vcdpa", "us-wa-mhmda"
  ]);
  for (const key of keys) {
    const rule = rules[key];
    assert.equal(rule.key, key, key + ": key field matches");
    assert.doesNotThrow(() => engine.validateRule(rule), key + ": validateRule");
    assert.ok(Array.isArray(rule.sources) && rule.sources.length > 0, key + ": sources");
    const urls = rule.sources.map((source) => source.url);
    assert.equal(new Set(urls).size, urls.length, key + ": a source is listed once");
    for (const source of rule.sources) {
      assert.match(source.url, /^https:\/\/[^\s]+$/, key + ": source url");
      assert.ok(source.label.trim().length > 0, key + ": source label");
    }
    assert.match(rule.verifiedOn, /^\d{4}-\d{2}-\d{2}$/, key + ": verifiedOn");
    assert.ok(Object.isFrozen(rule), key + ": frozen");
    assert.ok(rule.complaint.trim().length > 0, key + ": complaint route is named");
  }
  assert.equal(rules.verifiedOn, "2026-12-16");
  assert.equal(Object.keys(rules).includes("verifiedOn"), false, "metadata is not a jurisdiction key");
  // Only laws whose text could not be read from an official source are listed, each with its reason.
  assert.deepEqual(rules.notVerified, []);
  for (const item of rules.notVerified) assert.match(item.reason, /2026-12-16/, item.name + ": reason is dated");
});

test("pinpoints read from primary text on 2026-12-16 stay in the table", () => {
  const text = (key, field) => rules[key][field].join(" ");
  // UK: Article 12A paragraphs, the DPA 2018 complaint route, the Article 15(1A) limit.
  assert.match(text("uk-gdpr", "citations"), /Art\. 12A\(2\)/);
  assert.match(text("uk-gdpr", "citations"), /Art\. 12A\(3\)-\(4\)/);
  assert.match(text("uk-gdpr", "citations"), /inserted with effect from 5 February 2026/);
  assert.match(text("uk-gdpr", "citations"), /164A\(3\)-\(4\)/);
  assert.match(text("uk-gdpr", "notes"), /Art\. 12A\(5\)/);
  assert.match(text("uk-gdpr", "notes"), /reasonable and proportionate search/);
  // The standalone article/12A address does not resolve; Arts. 12 and 12A are read from the chapter page.
  assert.ok(rules["uk-gdpr"].sources.some((source) => source.url.endsWith("/chapter/III/section/1")));
  assert.equal(rules["uk-gdpr"].sources.some((source) => source.url.endsWith("/article/12A")), false);
  // California: the ADMT appeal is named so it is not mistaken for an appeal of a refused request.
  assert.match(rules["us-ca-ccpa"].appeal.consumerWindowNote, /request to appeal ADMT/);
  assert.match(text("us-ca-ccpa", "citations"), /7021\(a\)/);
  assert.match(text("us-ca-ccpa", "citations"), /1798\.130\(a\)\(2\)\(A\)/);
  // Oregon: the appeal period is (6)(a) and the 45-day answer is (6)(d).
  assert.match(text("us-or-ocpa", "citations"), /646A\.576\(5\)\(a\)/);
  assert.match(text("us-or-ocpa", "citations"), /646A\.576\(6\)/);
  // Colorado: the appeal may itself be extended by sixty days, stated in the notes.
  assert.match(text("us-co-cpa", "citations"), /6-1-1306\(2\)\(a\)/);
  assert.match(text("us-co-cpa", "citations"), /6-1-1306\(3\)\(a\)-\(b\)/);
  assert.match(text("us-co-cpa", "notes"), /sixty additional days/);
  assert.match(rules["us-co-cpa"].complaint, /6-1-1306\(3\)\(c\)/);
  // Washington: the letters of the subsection, and that authentication does not extend the clock.
  assert.match(text("us-wa-mhmda", "citations"), /19\.373\.040\(1\)\(g\)/);
  assert.match(text("us-wa-mhmda", "citations"), /19\.373\.040\(1\)\(h\)/);
  assert.match(text("us-wa-mhmda", "notes"), /\(1\)\(f\)/);
  // Switzerland: the report to the FDPIC is Art. 49.
  assert.match(rules["ch-fadp"].complaint, /Art\. 49\(1\)/);
  // Korea: the 10-day periods come from named decree articles, correction and erasure included.
  assert.match(text("kr-pipa", "citations"), /Decree Art\. 41\(4\)/);
  assert.match(text("kr-pipa", "citations"), /Decree Art\. 43\(3\)/);
  assert.match(text("kr-pipa", "citations"), /Decree Art\. 44\(2\)/);
  assert.match(rules["kr-pipa"].complaint, /Art\. 62\(1\)/);
  // Australia: the OAIC's own citation for an organisation.
  assert.match(text("au-privacy-act", "citations"), /APP 12\.4\(a\)\(ii\)/);
  assert.match(text("au-privacy-act", "citations"), /12\.67/);
  // Texas, Connecticut and Utah: read on 2026-12-16 from the enacted texts.
  assert.match(text("us-tx-tdpsa", "citations"), /s\. 541\.052\(b\)/);
  assert.match(text("us-tx-tdpsa", "citations"), /s\. 541\.053/);
  assert.match(text("us-ct-ctdpa", "citations"), /Public Act 22-15 s\. 4\(c\)\(1\)/);
  assert.match(text("us-ut-ucpa", "citations"), /13-61-203\(2\)/);
  assert.equal(rules["us-ut-ucpa"].appeal.responseDays, null, "Utah has no appeal step");
  // PIPEDA: the alternative-format extension is stated, not flattened away.
  assert.match(text("ca-pipeda", "notes"), /s\. 8\(4\)\(b\)/);
  assert.match(text("ca-pipeda", "citations"), /deemed a refusal/);
});

test("the deadline dates follow the verified rules", () => {
  const expected = {
    // One calendar month, clamped at the end of a short month; extension of two further months.
    "uk-gdpr": { acknowledgementDue: null, responseDue: "2027-02-28", extensionNoticeDue: "2027-02-28", extensionMaxDue: "2027-04-28" },
    "eu-gdpr": { acknowledgementDue: null, responseDue: "2027-02-28", extensionNoticeDue: "2027-02-28", extensionMaxDue: "2027-04-28" },
    // Ten business days (weekends skipped), then 45 calendar days and one further 45.
    "us-ca-ccpa": { acknowledgementDue: "2027-02-12", responseDue: "2027-03-17", extensionNoticeDue: "2027-03-17", extensionMaxDue: "2027-05-01" },
    "us-va-vcdpa": { acknowledgementDue: null, responseDue: "2027-03-17", extensionNoticeDue: "2027-03-17", extensionMaxDue: "2027-05-01" },
    "us-or-ocpa": { acknowledgementDue: null, responseDue: "2027-03-17", extensionNoticeDue: "2027-03-17", extensionMaxDue: "2027-05-01" },
    "us-co-cpa": { acknowledgementDue: null, responseDue: "2027-03-17", extensionNoticeDue: "2027-03-17", extensionMaxDue: "2027-05-01" },
    "us-tx-tdpsa": { acknowledgementDue: null, responseDue: "2027-03-17", extensionNoticeDue: "2027-03-17", extensionMaxDue: "2027-05-01" },
    "us-ct-ctdpa": { acknowledgementDue: null, responseDue: "2027-03-17", extensionNoticeDue: "2027-03-17", extensionMaxDue: "2027-05-01" },
    "us-ut-ucpa": { acknowledgementDue: null, responseDue: "2027-03-17", extensionNoticeDue: "2027-03-17", extensionMaxDue: "2027-05-01" },
    "us-wa-mhmda": { acknowledgementDue: null, responseDue: "2027-03-17", extensionNoticeDue: "2027-03-17", extensionMaxDue: "2027-05-01" },
    "ch-fadp": { acknowledgementDue: null, responseDue: "2027-03-02", extensionNoticeDue: null, extensionMaxDue: null },
    "br-lgpd": { acknowledgementDue: null, responseDue: "2027-02-15", extensionNoticeDue: null, extensionMaxDue: null },
    "kr-pipa": { acknowledgementDue: null, responseDue: "2027-02-10", extensionNoticeDue: null, extensionMaxDue: null },
    "au-privacy-act": { acknowledgementDue: null, responseDue: "2027-03-02", extensionNoticeDue: null, extensionMaxDue: null },
    "ca-pipeda": { acknowledgementDue: null, responseDue: "2027-03-02", extensionNoticeDue: "2027-03-02", extensionMaxDue: "2027-04-01" }
  };
  for (const [key, want] of Object.entries(expected)) {
    const got = engine.computeDeadlines(minimalCase(key), rules[key]);
    assert.deepEqual({
      acknowledgementDue: got.acknowledgementDue,
      responseDue: got.responseDue,
      extensionNoticeDue: got.extensionNoticeDue,
      extensionMaxDue: got.extensionMaxDue
    }, want, key);
  }
});

test("California: ten business days to acknowledge, then 45 days regardless of verification", () => {
  // Sent on a Friday: the tenth following business day is Friday 2027-02-12.
  const sent = engine.createCase({
    title: "CA", jurisdiction: "us-ca-ccpa", requestType: "Right to know", sentDate: "2027-01-29",
    events: [{ type: "sent", date: "2027-01-29" }]
  });
  const deadlines = engine.computeDeadlines(sent, rules["us-ca-ccpa"]);
  assert.equal(deadlines.acknowledgementDue, "2027-02-12");
  assert.equal(deadlines.responseDue, "2027-03-15");
  assert.equal(deadlines.extensionMaxDue, "2027-04-29");

  const beforeAck = engine.evaluateCase(sent, rules, "2027-02-11");
  assert.equal(beforeAck.statuses.find((s) => s.key === "acknowledgement").status, "pending");
  const afterAck = engine.evaluateCase(sent, rules, "2027-02-15");
  assert.equal(afterAck.statuses.find((s) => s.key === "acknowledgement").status, "overdue");

  const acknowledged = engine.appendEvent(sent, { type: "acknowledgement", date: "2027-02-10", summary: "Ticket 1234" });
  const done = engine.evaluateCase(acknowledged, rules, "2027-02-15");
  assert.equal(done.statuses.find((s) => s.key === "acknowledgement").status, "done");
  assert.equal(done.statuses.find((s) => s.key === "response").status, "pending");
});

test("UK: an extension must be notified within the first month and cannot run past three months", () => {
  const base = minimalCase("uk-gdpr");
  const lateNotice = engine.appendEvent(base, { type: "extension-notice", date: "2027-03-03", summary: "Complex request" });
  const late = engine.evaluateCase(lateNotice, rules, "2027-03-05");
  const lateStatus = late.statuses.find((s) => s.key === "extension-notice");
  assert.equal(lateStatus.status, "late");
  assert.ok(late.deadlines.extensionWarnings[0].includes("later than 2027-02-28"));

  const timely = engine.appendEvent(base, { type: "extension-notice", date: "2027-02-20", summary: "Complex request", extendedDue: "2027-05-10" });
  const evaluated = engine.evaluateCase(timely, rules, "2027-03-05");
  assert.equal(evaluated.statuses.find((s) => s.key === "extension-notice").status, "done");
  assert.equal(evaluated.deadlines.effectiveResponseDue, "2027-05-10");
  assert.ok(evaluated.deadlines.extensionWarnings.some((w) => w.includes("maximum 2027-04-28")));
  assert.equal(evaluated.statuses.find((s) => s.key === "response").status, "pending");

  const noExtension = engine.evaluateCase(base, rules, "2027-03-01");
  assert.equal(noExtension.statuses.find((s) => s.key === "response").status, "overdue");
  assert.equal(noExtension.statuses.find((s) => s.key === "extension-notice").status, "window-closed");
});

test("Virginia, Oregon, Colorado, Texas and Connecticut: an appeal must be answered within the statute's period", () => {
  for (const [key, days] of [["us-va-vcdpa", 60], ["us-or-ocpa", 45], ["us-co-cpa", 45], ["us-tx-tdpsa", 60], ["us-ct-ctdpa", 60]]) {
    let state = engine.appendEvent(minimalCase(key), { type: "response", date: "2027-02-20", summary: "Refusal: request could not be verified" });
    const refused = engine.evaluateCase(state, rules, "2027-02-21");
    const appeal = refused.statuses.find((s) => s.key === "appeal");
    assert.equal(appeal.status, "available", key + ": appeal available after a response");
    assert.equal(appeal.due, null, key + ": no fixed consumer window");

    state = engine.appendEvent(state, { type: "appeal", date: "2027-02-25", summary: "Appeal filed" });
    const pending = engine.evaluateCase(state, rules, "2027-03-01");
    const due = engine.addCalendarDaysISO("2027-02-25", days);
    assert.equal(pending.deadlines.appealResponseDue, due, key + ": appeal response due");
    assert.equal(pending.statuses.find((s) => s.key === "appeal-response").status, "pending");
    const late = engine.evaluateCase(state, rules, engine.addCalendarDaysISO(due, 1));
    assert.equal(late.statuses.find((s) => s.key === "appeal-response").status, "overdue", key + ": overdue the day after");
  }
});

test("Washington MHMDA: the appeal is answered within 45 days and the complaint route names the Attorney General", () => {
  let state = engine.appendEvent(minimalCase("us-wa-mhmda"), { type: "response", date: "2027-02-10", summary: "Partial denial" });
  state = engine.appendEvent(state, { type: "appeal", date: "2027-02-15", summary: "Appeal filed" });
  const evaluated = engine.evaluateCase(state, rules, "2027-02-20");
  assert.equal(evaluated.deadlines.appealResponseDue, "2027-04-01");
  assert.match(evaluated.rule.complaint, /Attorney General/);
  assert.match(evaluated.rule.citations.join(" "), /RCW 19\.373\.040\(1\)\(g\)/);
});

test("PIPEDA: one extension of thirty days, noticed within the first thirty", () => {
  const base = minimalCase("ca-pipeda");
  const withNotice = engine.appendEvent(base, { type: "extension-notice", date: "2027-03-01", summary: "Consultations needed" });
  const evaluated = engine.evaluateCase(withNotice, rules, "2027-03-15");
  assert.equal(evaluated.deadlines.effectiveResponseDue, "2027-04-01");
  assert.equal(evaluated.statuses.find((s) => s.key === "extension-notice").status, "done");
  assert.match(evaluated.rule.citations.join(" "), /deemed a refusal/);
});

test("jurisdictions without an extension rule compute no extension dates", () => {
  for (const key of ["ch-fadp", "br-lgpd", "kr-pipa", "au-privacy-act"]) {
    const deadlines = engine.computeDeadlines(minimalCase(key), rules[key]);
    assert.equal(deadlines.extensionNoticeDue, null, key);
    assert.equal(deadlines.extensionMaxDue, null, key);
    const evaluated = engine.evaluateCase(minimalCase(key), rules, SENT);
    assert.equal(evaluated.statuses.some((s) => s.key === "extension-notice"), false, key);
  }
});

test("every rule renders a packet that states its sources", () => {
  for (const key of Object.keys(rules)) {
    const state = engine.appendArtifact(minimalCase(key), { name: "notice.txt", kind: "notice", size: 12, sha256: "a".repeat(64) });
    const packet = engine.renderPacket(state, rules, { asOf: SENT });
    assert.match(packet, /# Privacy Rights Case File: Test case/);
    assert.match(packet, new RegExp("^- Jurisdiction / rule: " + rules[key].label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "m"), key);
    assert.match(packet, /^## Timeline$/m, key);
    assert.match(packet, /^## Evidence artifacts$/m, key);
    assert.match(packet, /`a{64}`/, key);
  }
});

test("an unknown jurisdiction is rejected, never defaulted", () => {
  const result = engine.evaluateCase(minimalCase("us-fl-fipa"), rules, SENT);
  assert.equal(result.ok, false);
  assert.match(result.errors[0], /No deadline rule for jurisdiction: us-fl-fipa/);
});

test("classic browser load exposes the same map as a global without CommonJS", () => {
  const source = fs.readFileSync(path.join(root, "case-deadlines.js"), "utf8");
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox);
  assert.ok(sandbox.PrivacyCaseDeadlineRules, "global is set");
  assert.equal(JSON.stringify(Object.keys(sandbox.PrivacyCaseDeadlineRules).sort()), JSON.stringify(Object.keys(rules).sort()));
  // Compare through JSON: objects built inside the VM realm have other prototypes.
  assert.equal(JSON.stringify(sandbox.PrivacyCaseDeadlineRules["uk-gdpr"]), JSON.stringify(rules["uk-gdpr"]));
  assert.equal(JSON.stringify(sandbox.PrivacyCaseDeadlineRules.notVerified), JSON.stringify(rules.notVerified));
});

test("the table files are plain UTF-8 with LF line endings and no BOM", () => {
  for (const file of ["case-deadlines.js", "tests/case-deadlines.test.mjs", "case.html"]) {
    const bytes = fs.readFileSync(path.join(root, file));
    assert.equal(bytes.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf])), false, file + ": BOM");
    assert.equal(bytes.includes(0x0d), false, file + ": carriage return");
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }
});
