/*
 * Privacy rights case-file engine.
 *
 * Pure, dependency-free helpers shared by case.html (classic browser script,
 * globalThis.PrivacyCaseEngine) and Node tests (CommonJS module.exports).
 * No DOM, no network, no storage. Date arithmetic is UTC date-only.
 *
 * Rule shape (from case-deadlines.js):
 * {
 *   key, label, citations: string[],
 *   acknowledgement?: {businessDays|days|months},
 *   response?: {businessDays|days|months},
 *   extension?: {businessDays|days|months, noticeWithin?: {businessDays|days|months}},
 *   appeal?: {consumerWindowDays|null, consumerWindowNote, responseDays|null},
 *   complaint?: string
 * }
 * A duration object uses exactly one positive integer unit.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root && typeof root === "object") root.PrivacyCaseEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SCHEMA_VERSION = 1;
  const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const EVENT_TYPES = Object.freeze([
    "sent", "acknowledgement", "response", "extension-notice",
    "appeal", "appeal-response", "complaint", "note"
  ]);
  const DURATION_KINDS = ["days", "businessDays", "months"];

  function isPlainObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function parseISODate(iso) {
    if (typeof iso !== "string" || !ISO_DATE_RE.test(iso)) {
      throw new Error("Invalid ISO date: " + String(iso));
    }
    const parts = iso.split("-").map(Number);
    const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso) {
      throw new Error("Invalid calendar date: " + iso);
    }
    return date;
  }

  function assertNonNegativeInteger(value, name) {
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(name + " must be a non-negative integer");
    }
  }

  function assertPositiveInteger(value, name) {
    if (!Number.isInteger(value) || value <= 0) {
      throw new Error(name + " must be a positive integer");
    }
  }

  function addCalendarDaysISO(iso, days) {
    assertNonNegativeInteger(days, "days");
    const date = parseISODate(iso);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }

  function addBusinessDaysISO(iso, days) {
    assertNonNegativeInteger(days, "days");
    const date = parseISODate(iso);
    let remaining = days;
    while (remaining > 0) {
      date.setUTCDate(date.getUTCDate() + 1);
      const dow = date.getUTCDay();
      if (dow !== 0 && dow !== 6) remaining -= 1;
    }
    return date.toISOString().slice(0, 10);
  }

  function addCalendarMonthsISO(iso, months) {
    assertNonNegativeInteger(months, "months");
    const date = parseISODate(iso);
    const totalMonths = date.getUTCFullYear() * 12 + date.getUTCMonth() + months;
    const year = Math.floor(totalMonths / 12);
    const month = totalMonths % 12;
    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const day = Math.min(date.getUTCDate(), lastDay);
    return new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
  }

  function pureDuration(duration, label) {
    if (duration == null) return null;
    if (!isPlainObject(duration)) throw new Error(label + " must be an object");
    const kinds = DURATION_KINDS.filter((kind) => duration[kind] != null);
    if (kinds.length === 0) {
      throw new Error(label + " needs one of days, businessDays or months");
    }
    if (kinds.length > 1) {
      throw new Error(label + " must use exactly one of days, businessDays or months");
    }
    const kind = kinds[0];
    assertPositiveInteger(duration[kind], label + "." + kind);
    return { kind, amount: duration[kind] };
  }

  function applyDuration(startISO, duration) {
    const parsed = pureDuration(duration, "duration");
    if (!parsed) return null;
    if (parsed.kind === "days") return addCalendarDaysISO(startISO, parsed.amount);
    if (parsed.kind === "businessDays") return addBusinessDaysISO(startISO, parsed.amount);
    return addCalendarMonthsISO(startISO, parsed.amount);
  }

  async function sha256Hex(input) {
    let bytes;
    if (typeof input === "string") {
      bytes = new TextEncoder().encode(input);
    } else if (input instanceof Uint8Array) {
      bytes = input;
    } else if (input instanceof ArrayBuffer) {
      bytes = new Uint8Array(input);
    } else if (ArrayBuffer.isView(input)) {
      bytes = new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    } else {
      throw new TypeError("sha256Hex expects a string, ArrayBuffer, or typed array");
    }
    let subtle = null;
    if (typeof globalThis !== "undefined" && globalThis.crypto && globalThis.crypto.subtle) {
      subtle = globalThis.crypto.subtle;
    }
    if (!subtle && typeof require === "function") {
      try {
        const nodeCrypto = require("node:crypto");
        if (nodeCrypto && nodeCrypto.webcrypto) subtle = nodeCrypto.webcrypto.subtle;
      } catch (err) {
        subtle = null;
      }
    }
    if (!subtle) throw new Error("Web Crypto SHA-256 is unavailable in this environment");
    const digest = await subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  async function createArtifact({ name, bytes, kind = "other" }) {
    if (typeof name !== "string" || !name.trim()) throw new Error("artifact name is required");
    if (typeof kind !== "string" || !kind.trim()) throw new Error("artifact kind must be a non-empty string");
    const sha256 = await sha256Hex(bytes);
    let size;
    if (typeof bytes === "string") size = new TextEncoder().encode(bytes).byteLength;
    else if (bytes && typeof bytes.byteLength === "number") size = bytes.byteLength;
    else if (bytes && typeof bytes.length === "number") size = bytes.length;
    else size = null;
    const artifact = { name: name.trim(), kind: kind.trim(), sha256 };
    if (size != null) artifact.size = size;
    return artifact;
  }

  function validateCase(state) {
    const errors = [];
    if (!isPlainObject(state)) return { ok: false, errors: ["case must be a JSON object"] };
    if (state.schemaVersion !== SCHEMA_VERSION) {
      errors.push("schemaVersion must be " + SCHEMA_VERSION);
    }
    if (typeof state.title !== "string") errors.push("title must be a string");
    if (typeof state.jurisdiction !== "string" || !state.jurisdiction.trim()) {
      errors.push("jurisdiction must be a non-empty string");
    }
    if (typeof state.requestType !== "string" || !state.requestType.trim()) {
      errors.push("requestType must be a non-empty string");
    }
    let sentValid = false;
    try { parseISODate(state.sentDate); sentValid = true; }
    catch (err) { errors.push("sentDate: " + err.message); }
    if (!Array.isArray(state.events)) {
      errors.push("events must be an array");
    } else {
      state.events.forEach((event, index) => {
        const prefix = "events[" + index + "]";
        if (!isPlainObject(event)) { errors.push(prefix + " must be an object"); return; }
        if (!EVENT_TYPES.includes(event.type)) errors.push(prefix + ".type is invalid");
        try { parseISODate(event.date); } catch (err) { errors.push(prefix + ".date: " + err.message); }
        if (event.summary != null && typeof event.summary !== "string") {
          errors.push(prefix + ".summary must be a string");
        }
        if (event.extendedDue != null) {
          try { parseISODate(event.extendedDue); } catch (err) { errors.push(prefix + ".extendedDue: " + err.message); }
        }
        if (sentValid && ISO_DATE_RE.test(String(event.date)) && event.date < state.sentDate) {
          errors.push(prefix + ".date is before sentDate");
        }
      });
    }
    if (!Array.isArray(state.artifacts)) {
      errors.push("artifacts must be an array");
    } else {
      state.artifacts.forEach((artifact, index) => {
        const prefix = "artifacts[" + index + "]";
        if (!isPlainObject(artifact)) { errors.push(prefix + " must be an object"); return; }
        if (typeof artifact.name !== "string" || !artifact.name.trim()) errors.push(prefix + ".name must be a non-empty string");
        if (typeof artifact.sha256 !== "string" || !/^[0-9a-f]{64}$/i.test(artifact.sha256)) {
          errors.push(prefix + ".sha256 must be a 64-character hex SHA-256");
        }
        if (artifact.kind != null && typeof artifact.kind !== "string") errors.push(prefix + ".kind must be a string if present");
        if (artifact.size != null && (!Number.isInteger(artifact.size) || artifact.size < 0)) {
          errors.push(prefix + ".size must be a non-negative integer if present");
        }
      });
    }
    if (state.notes != null && typeof state.notes !== "string") errors.push("notes must be a string if present");
    return { ok: errors.length === 0, errors };
  }

  function assertValidCase(state) {
    const result = validateCase(state);
    if (!result.ok) {
      const error = new Error("Invalid case file: " + result.errors.join("; "));
      error.errors = result.errors;
      throw error;
    }
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function createCase(initial = {}) {
    const base = {
      schemaVersion: SCHEMA_VERSION,
      title: "",
      jurisdiction: "",
      requestType: "",
      sentDate: "",
      events: [],
      artifacts: [],
      notes: ""
    };
    if (!isPlainObject(initial)) throw new Error("createCase expects an object");
    const merged = Object.assign(base, clone(initial));
    merged.schemaVersion = SCHEMA_VERSION;
    if (!Array.isArray(merged.events)) merged.events = [];
    if (!Array.isArray(merged.artifacts)) merged.artifacts = [];
    return merged;
  }

  function parseCaseJson(text) {
    if (typeof text !== "string") throw new Error("parseCaseJson expects a string");
    let parsed;
    try { parsed = JSON.parse(text); }
    catch (err) {
      const error = new Error("Invalid case JSON: " + err.message);
      error.errors = [error.message];
      throw error;
    }
    const result = validateCase(parsed);
    if (!result.ok) {
      const error = new Error("Invalid case file: " + result.errors.join("; "));
      error.errors = result.errors;
      throw error;
    }
    return parsed;
  }

  function stringifyCase(state) {
    assertValidCase(state);
    return JSON.stringify(state, null, 2) + "\n";
  }

  function appendEvent(state, event) {
    const next = clone(state);
    if (!Array.isArray(next.events)) next.events = [];
    next.events.push(clone(event));
    assertValidCase(next);
    return next;
  }

  function appendArtifact(state, artifact) {
    const next = clone(state);
    if (!Array.isArray(next.artifacts)) next.artifacts = [];
    next.artifacts.push(clone(artifact));
    assertValidCase(next);
    return next;
  }

  function validateRule(rule) {
    if (!isPlainObject(rule)) throw new Error("Deadline rule must be an object");
    if (typeof rule.key !== "string" || !rule.key.trim()) throw new Error("Deadline rule needs a non-empty key");
    if (typeof rule.label !== "string" || !rule.label.trim()) throw new Error("Deadline rule needs a non-empty label");
    if (!Array.isArray(rule.citations) || rule.citations.length === 0 || rule.citations.some((c) => typeof c !== "string")) {
      throw new Error("Deadline rule needs a non-empty citations string array");
    }
    pureDuration(rule.acknowledgement, "acknowledgement");
    pureDuration(rule.response, "response");
    if (rule.extension != null) {
      if (!isPlainObject(rule.extension)) throw new Error("extension must be an object");
      const extensionDuration = {};
      DURATION_KINDS.forEach((kind) => {
        if (rule.extension[kind] != null) extensionDuration[kind] = rule.extension[kind];
      });
      pureDuration(extensionDuration, "extension");
      if (rule.extension.noticeWithin != null) {
        pureDuration(rule.extension.noticeWithin, "extension.noticeWithin");
      }
    }
    if (rule.appeal != null) {
      if (!isPlainObject(rule.appeal)) throw new Error("appeal must be an object");
      if (rule.appeal.consumerWindowDays != null) {
        assertNonNegativeInteger(rule.appeal.consumerWindowDays, "appeal.consumerWindowDays");
      }
      if (rule.appeal.responseDays != null) {
        assertPositiveInteger(rule.appeal.responseDays, "appeal.responseDays");
      }
      if (rule.appeal.consumerWindowNote != null && typeof rule.appeal.consumerWindowNote !== "string") {
        throw new Error("appeal.consumerWindowNote must be a string if present");
      }
    }
    if (rule.complaint != null && typeof rule.complaint !== "string") {
      throw new Error("complaint must be a string if present");
    }
    return rule;
  }

  function getRule(rulesMap, key) {
    if (!isPlainObject(rulesMap)) throw new Error("rules map must be an object");
    if (!Object.prototype.hasOwnProperty.call(rulesMap, key)) {
      throw new Error("No deadline rule for jurisdiction: " + String(key));
    }
    return validateRule(rulesMap[key]);
  }

  function sortedEvents(state) {
    return state.events
      .map((event, index) => ({ event, index }))
      .sort((a, b) => (a.event.date < b.event.date ? -1 : a.event.date > b.event.date ? 1 : a.index - b.index))
      .map((item) => item.event);
  }

  function latestEvent(events, type) {
    for (let i = events.length - 1; i >= 0; i -= 1) {
      if (events[i].type === type) return events[i];
    }
    return null;
  }

  function computeDeadlines(state, rule) {
    assertValidCase(state);
    validateRule(rule);
    const events = sortedEvents(state);
    const acknowledgementDue = rule.acknowledgement ? applyDuration(state.sentDate, rule.acknowledgement) : null;
    const responseDue = rule.response ? applyDuration(state.sentDate, rule.response) : null;
    let extensionNoticeDue = null;
    let extensionMaxDue = null;
    if (rule.extension) {
      const extensionDuration = {};
      DURATION_KINDS.forEach((kind) => {
        if (rule.extension[kind] != null) extensionDuration[kind] = rule.extension[kind];
      });
      extensionNoticeDue = rule.extension.noticeWithin
        ? applyDuration(state.sentDate, rule.extension.noticeWithin)
        : responseDue;
      extensionMaxDue = responseDue ? applyDuration(responseDue, extensionDuration) : null;
    }
    const extensionEvent = latestEvent(events, "extension-notice");
    const extensionWarnings = [];
    let extensionTimely = null;
    let effectiveResponseDue = responseDue;
    if (extensionEvent) {
      if (extensionNoticeDue && extensionEvent.date > extensionNoticeDue) {
        extensionTimely = false;
        extensionWarnings.push("extension notice dated " + extensionEvent.date + " is later than " + extensionNoticeDue);
      } else {
        extensionTimely = true;
      }
      if (extensionEvent.extendedDue) {
        effectiveResponseDue = extensionEvent.extendedDue;
        if (extensionMaxDue && extensionEvent.extendedDue > extensionMaxDue) {
          extensionWarnings.push("extension end date " + extensionEvent.extendedDue + " is later than the maximum " + extensionMaxDue);
        }
      } else if (extensionMaxDue) {
        effectiveResponseDue = extensionMaxDue;
      }
    }
    const responseEvent = latestEvent(events, "response");
    const responseDate = responseEvent ? responseEvent.date : null;
    const responseOnTime = responseDate && effectiveResponseDue ? responseDate <= effectiveResponseDue : null;
    const appealEvent = latestEvent(events, "appeal");
    let appealWindowDue = null;
    let appealWindowNote = null;
    let appealResponseDue = null;
    if (rule.appeal) {
      appealWindowNote = rule.appeal.consumerWindowNote || null;
      if (rule.appeal.consumerWindowDays != null && responseDate) {
        appealWindowDue = addCalendarDaysISO(responseDate, rule.appeal.consumerWindowDays);
      }
      if (appealEvent && rule.appeal.responseDays != null) {
        appealResponseDue = addCalendarDaysISO(appealEvent.date, rule.appeal.responseDays);
      }
    }
    return {
      sentDate: state.sentDate,
      acknowledgementDue,
      responseDue,
      extensionNoticeDue,
      extensionMaxDue,
      extensionUsed: Boolean(extensionEvent),
      extensionTimely,
      extensionWarnings,
      effectiveResponseDue,
      responseDate,
      responseOnTime,
      appealWindowDue,
      appealWindowNote,
      appealResponseDue
    };
  }

  function evaluateCase(state, rulesMap, asOfISO) {
    const validation = validateCase(state);
    if (!validation.ok) return { ok: false, errors: validation.errors };
    let rule;
    let asOf;
    try {
      rule = getRule(rulesMap, state.jurisdiction);
      parseISODate(asOfISO);
      asOf = asOfISO;
    } catch (err) {
      return { ok: false, errors: [err.message] };
    }
    const events = sortedEvents(state);
    const deadlines = computeDeadlines(state, rule);
    const statuses = [];
    const addStatus = (key, label, due, status, note) => {
      const item = { key, label, due, status };
      if (note) item.note = note;
      statuses.push(item);
    };

    if (deadlines.acknowledgementDue) {
      const event = latestEvent(events, "acknowledgement");
      if (event) {
        addStatus("acknowledgement", "Acknowledgement", deadlines.acknowledgementDue,
          event.date <= deadlines.acknowledgementDue ? "done" : "late",
          "Received " + event.date);
      } else if (asOf > deadlines.acknowledgementDue) {
        addStatus("acknowledgement", "Acknowledgement", deadlines.acknowledgementDue, "overdue", "No acknowledgement recorded");
      } else {
        addStatus("acknowledgement", "Acknowledgement", deadlines.acknowledgementDue, "pending", null);
      }
    }

    if (deadlines.extensionNoticeDue && deadlines.extensionMaxDue) {
      const event = latestEvent(events, "extension-notice");
      if (event) {
        addStatus("extension-notice", "Extension notice", deadlines.extensionNoticeDue,
          deadlines.extensionTimely ? "done" : "late",
          "Notice dated " + event.date + (deadlines.effectiveResponseDue !== deadlines.responseDue ? "; effective due " + deadlines.effectiveResponseDue : ""));
      } else if (asOf > deadlines.extensionNoticeDue) {
        addStatus("extension-notice", "Extension notice", deadlines.extensionNoticeDue, "window-closed", "No extension notice recorded");
      } else {
        addStatus("extension-notice", "Extension notice", deadlines.extensionNoticeDue, "available", "Optional; max due " + deadlines.extensionMaxDue);
      }
    }

    if (deadlines.effectiveResponseDue) {
      const event = latestEvent(events, "response");
      if (event) {
        addStatus("response", "Response", deadlines.effectiveResponseDue,
          event.date <= deadlines.effectiveResponseDue ? "done" : "late",
          "Response dated " + event.date + (deadlines.extensionUsed ? "; after extension" : ""));
      } else if (asOf > deadlines.effectiveResponseDue) {
        addStatus("response", "Response", deadlines.effectiveResponseDue, "overdue", deadlines.extensionUsed ? "After extension" : "No response recorded");
      } else {
        addStatus("response", "Response", deadlines.effectiveResponseDue, "pending", null);
      }
    }

    if (rule.appeal) {
      const appealEvent = latestEvent(events, "appeal");
      if (appealEvent) {
        addStatus("appeal", "Appeal", deadlines.appealWindowDue, "done", "Appeal dated " + appealEvent.date);
      } else if (deadlines.responseDate) {
        if (deadlines.appealWindowDue) {
          if (asOf > deadlines.appealWindowDue) {
            addStatus("appeal", "Appeal", deadlines.appealWindowDue, "expired", deadlines.appealWindowNote || "Appeal window closed");
          } else {
            addStatus("appeal", "Appeal", deadlines.appealWindowDue, "open", deadlines.appealWindowNote || null);
          }
        } else {
          addStatus("appeal", "Appeal", null, "available", deadlines.appealWindowNote || null);
        }
      } else {
        addStatus("appeal", "Appeal", deadlines.appealWindowDue, "pending", deadlines.appealWindowNote || "After a response");
      }

      if (appealEvent && rule.appeal.responseDays != null) {
        const appealResponseEvent = latestEvent(events, "appeal-response");
        if (appealResponseEvent) {
          addStatus("appeal-response", "Appeal response", deadlines.appealResponseDue,
            appealResponseEvent.date <= deadlines.appealResponseDue ? "done" : "late",
            "Dated " + appealResponseEvent.date);
        } else if (asOf > deadlines.appealResponseDue) {
          addStatus("appeal-response", "Appeal response", deadlines.appealResponseDue, "overdue", "No appeal response recorded");
        } else {
          addStatus("appeal-response", "Appeal response", deadlines.appealResponseDue, "pending", null);
        }
      }
    }

    if (rule.complaint) {
      const complaintEvent = latestEvent(events, "complaint");
      addStatus("complaint", "Complaint route", null, complaintEvent ? "filed" : "available",
        complaintEvent ? "Filed " + complaintEvent.date : rule.complaint);
    }

    return { ok: true, rule, deadlines, statuses, events, asOf };
  }

  function markdownCell(value) {
    return String(value == null ? "" : value).replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
  }

  function renderPacket(state, rulesMap, options = {}) {
    const asOf = options.asOf || new Date().toISOString().slice(0, 10);
    const evaluation = evaluateCase(state, rulesMap, asOf);
    if (!evaluation.ok) {
      const error = new Error("Cannot render packet: " + evaluation.errors.join("; "));
      error.errors = evaluation.errors;
      throw error;
    }
    const lines = [];
    lines.push("# Privacy Rights Case File: " + (state.title.trim() || "(untitled)"));
    lines.push("");
    lines.push("- Jurisdiction / rule: " + evaluation.rule.label + " (" + evaluation.rule.key + ")");
    lines.push("- Request type: " + state.requestType);
    lines.push("- Notice sent: " + state.sentDate);
    lines.push("- As of: " + asOf);
    lines.push("");
    lines.push("## Deadline calculations");
    lines.push("");
    lines.push("| Milestone | Due / window | Status | Basis |");
    lines.push("|---|---|---|---|");
    const basis = evaluation.rule.citations.join("; ");
    evaluation.statuses.forEach((status) => {
      lines.push("| " + markdownCell(status.label) + " | " + markdownCell(status.due || "-") +
        " | " + markdownCell(status.status) + (status.note ? ": " + markdownCell(status.note) : "") +
        " | " + markdownCell(basis) + " |");
    });
    lines.push("");
    lines.push("Sources: " + basis);
    if (evaluation.deadlines.extensionWarnings.length > 0) {
      lines.push("");
      lines.push("Extension warnings:");
      evaluation.deadlines.extensionWarnings.forEach((warning) => lines.push("- " + warning));
    }
    lines.push("");
    lines.push("## Timeline");
    lines.push("");
    if (state.events.length === 0) {
      lines.push("- No events recorded.");
    } else {
      lines.push("| Date | Event | Details |");
      lines.push("|---|---|---|");
      evaluation.events.forEach((event) => {
        lines.push("| " + event.date + " | " + markdownCell(event.type) + " | " + markdownCell(event.summary || "") + " |");
      });
    }
    lines.push("");
    lines.push("## Evidence artifacts");
    lines.push("");
    if (state.artifacts.length === 0) {
      lines.push("- No artifacts hashed.");
    } else {
      lines.push("| Name | Kind | Size (bytes) | SHA-256 |");
      lines.push("|---|---|---|---|");
      state.artifacts.forEach((artifact) => {
        lines.push("| " + markdownCell(artifact.name) + " | " + markdownCell(artifact.kind || "other") +
          " | " + (artifact.size != null ? artifact.size : "-") + " | `" + artifact.sha256.toLowerCase() + "` |");
      });
    }
    if (state.notes && state.notes.trim()) {
      lines.push("");
      lines.push("## Notes");
      lines.push("");
      lines.push(state.notes.trim());
    }
    return lines.join("\n") + "\n";
  }

  return {
    SCHEMA_VERSION,
    EVENT_TYPES,
    sha256Hex,
    createArtifact,
    parseISODate,
    addCalendarDaysISO,
    addBusinessDaysISO,
    addCalendarMonthsISO,
    applyDuration,
    validateCase,
    createCase,
    parseCaseJson,
    stringifyCase,
    appendEvent,
    appendArtifact,
    validateRule,
    computeDeadlines,
    evaluateCase,
    renderPacket
  };
});
