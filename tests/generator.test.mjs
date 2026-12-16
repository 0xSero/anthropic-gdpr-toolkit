import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const indexPath = path.join(root, "index.html");
const html = readFileSync(indexPath, "utf8");

function makeElement() {
  return {
    value: "",
    textContent: "",
    innerHTML: "",
    href: "",
    listeners: {},
    addEventListener(type, fn) {
      this.listeners[type] = fn;
    }
  };
}

function createHarness() {
  const ids = [
    "jurisdiction", "mode", "scope", "full-name", "primary-email", "extra-emails",
    "handles", "reply-email", "req-date", "meta-recipients", "meta-controller",
    "meta-deadline", "meta-regulator", "subject-text", "body-text", "mailto-link",
    "toast", "copy-subject", "copy-body", "download-txt", "reset-btn", "export-root"
  ];
  const elements = Object.fromEntries(ids.map(id => [id, makeElement()]));
  // Expose the camelCase keys the generator uses internally as aliases.
  for (const [key, id] of Object.entries({
    fullName: "full-name",
    primaryEmail: "primary-email",
    extraEmails: "extra-emails",
    replyEmail: "reply-email",
    reqDate: "req-date"
  })) {
    elements[key] = elements[id];
  }
  elements.jurisdiction.value = "uk_eu";
  elements.mode.value = "full";
  elements.scope.value = "both";

  const downloads = [];
  const createdBlobs = [];
  const revoked = [];
  const copied = [];

  const document = {
    getElementById(id) {
      const el = elements[id];
      assert.ok(el, `unknown element id requested: ${id}`);
      return el;
    },
    createElement(tag) {
      const el = makeElement();
      el.tag = tag;
      el.clicked = false;
      el.appended = false;
      el.removed = false;
      el.click = () => { el.clicked = true; };
      el.remove = () => { el.removed = true; };
      el.select = () => {};
      downloads.push(el);
      return el;
    },
    body: {
      children: [],
      appendChild(el) {
        this.children.push(el);
        el.appended = true;
      },
      removeChild(el) {
        this.children = this.children.filter(child => child !== el);
        el.removed = true;
      }
    },
    execCommand() {
      return true;
    }
  };

  const sandbox = {
    document,
    window: {},
    navigator: { clipboard: { async writeText(text) { copied.push(text); } } },
    Blob: class FakeBlob {
      constructor(parts, options) {
        this.parts = parts;
        this.options = options;
        this.text = parts.join("");
      }
    },
    URL: {
      createObjectURL(blob) {
        createdBlobs.push(blob);
        return `blob:test/${createdBlobs.length}`;
      },
      revokeObjectURL(url) {
        revoked.push(url);
      }
    },
    setTimeout(fn) {
      fn();
      return 0;
    },
    console
  };

  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, "index.html must contain an inline script");
  vm.createContext(sandbox);
  vm.runInContext(match[1], sandbox, { filename: "index.html" });

  return { elements, sandbox, downloads, createdBlobs, revoked, copied };
}

test("index.html is self-contained and makes no external network requests", () => {
  assert.doesNotMatch(html, /<link\b/i, "generator must not reference external stylesheets");
  assert.doesNotMatch(html, /<script\b[^>]*\bsrc\s*=/i, "generator must not load external scripts");
  assert.doesNotMatch(html, /@import\b/i, "generator must not import external fonts/styles");
  assert.doesNotMatch(html, /\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource)\b/);
  assert.doesNotMatch(html, /\b(?:href|src)\s*=\s*["'](?:https?:)?\/\//i);

  const hrefAttributes = [...html.matchAll(/\bhref\s*=\s*"([^"]*)"/gi)].map(m => m[1]);
  assert.ok(hrefAttributes.length > 0);
  assert.ok(hrefAttributes.every(href => href === "#" || href.startsWith("mailto:")));
});

test("README relative links resolve", () => {
  const readme = readFileSync(path.join(root, "README.md"), "utf8");
  const links = [...readme.matchAll(/\]\(\.\/([^)#]+)\)/g)].map(m => m[1]);
  assert.ok(links.length > 0);
  for (const link of links) {
    assert.ok(existsSync(path.join(root, link)), `README link target missing: ${link}`);
  }
});

test("GDPR calendar-month deadline clamps at month end", () => {
  const h = createHarness();
  const cases = [
    ["uk_eu", "2026-01-31", "2026-02-28"],
    ["eu", "2026-01-31", "2026-02-28"],
    ["uk_eu", "2028-01-31", "2028-02-29"],
    ["eu", "2026-03-31", "2026-04-30"],
    ["uk_eu", "2026-08-31", "2026-09-30"],
    ["uk_eu", "2026-12-31", "2027-01-31"],
    ["uk_eu", "2026-04-30", "2026-05-30"]
  ];
  for (const [jurisdiction, start, expected] of cases) {
    h.elements.jurisdiction.value = jurisdiction;
    h.elements.mode.value = "full";
    h.elements.reqDate.value = start;
    h.sandbox.update();
    assert.ok(
      h.elements["body-text"].textContent.includes(`target deadline: ${expected}`),
      `${jurisdiction} ${start} should be due ${expected}`
    );
    assert.ok(
      h.elements["meta-deadline"].innerHTML.includes(expected),
      `deadline card should show ${expected}`
    );
  }
});

test("fixed-day jurisdictions add their statutory day count", () => {
  const h = createHarness();
  const cases = [
    ["ch", "2026-01-31", "2026-03-02"],
    ["us", "2026-01-01", "2026-02-15"],
    ["br", "2026-01-01", "2026-01-16"],
    ["kr", "2026-01-01", "2026-01-11"],
    ["au", "2026-01-31", "2026-03-02"],
    ["ca", "2026-01-31", "2026-03-02"]
  ];
  for (const [jurisdiction, start, expected] of cases) {
    h.elements.jurisdiction.value = jurisdiction;
    h.elements.mode.value = "full";
    h.elements.reqDate.value = start;
    h.sandbox.update();
    assert.ok(
      h.elements["body-text"].textContent.includes(`target deadline: ${expected}`),
      `${jurisdiction} ${start} should be due ${expected}`
    );
  }
});

test("every jurisdiction, mode and scope renders a complete notice", () => {
  const h = createHarness();
  const jurisdictions = ["uk_eu", "eu", "us", "ch", "br", "kr", "au", "ca"];
  const modes = ["full", "dsar", "erasure", "escalate"];
  const scopes = ["both", "consumer", "commercial", "nonuser"];

  for (const jurisdiction of jurisdictions) {
    for (const mode of modes) {
      for (const scope of scopes) {
        h.elements.jurisdiction.value = jurisdiction;
        h.elements.mode.value = mode;
        h.elements.scope.value = scope;
        h.elements.fullName.value = "Test Person";
        h.elements.primaryEmail.value = "test@example.test";
        h.elements.replyEmail.value = "test@example.test";
        h.elements.reqDate.value = "2026-06-15";
        h.sandbox.update();

        const subject = h.elements["subject-text"].textContent;
        const body = h.elements["body-text"].textContent;
        const context = `${jurisdiction}/${mode}/${scope}`;
        assert.ok(subject.length > 20, `${context}: subject missing`);
        assert.ok(body.includes("Yours faithfully,"), `${context}: closing missing`);
        assert.ok(body.includes("Verified Reply Address: test@example.test"), `${context}: reply address missing`);
        assert.doesNotMatch(`${subject}\n${body}`, /undefined|NaN|\[object Object\]/, `${context}: bad interpolation`);
        assert.match(h.elements["mailto-link"].href, /^mailto:/, `${context}: mailto link missing`);
      }
    }
  }
});

test("mailto link preserves multiple recipients and truncates on a line boundary", () => {
  const h = createHarness();
  h.elements.jurisdiction.value = "kr";
  h.elements.mode.value = "full";
  h.elements.reqDate.value = "2026-06-15";
  h.sandbox.update();

  const href = h.elements["mailto-link"].href;
  assert.ok(
    href.startsWith("mailto:privacy@anthropic.com,anthropic_privacy@kimchang.com?cc=dpo@anthropic.com&subject="),
    "Korean notices must address both the privacy team and the domestic representative"
  );

  const bodyStart = href.indexOf("&body=") + "&body=".length;
  const mailtoBody = decodeURIComponent(href.slice(bodyStart));
  assert.ok(mailtoBody.length <= 2000, `mailto body should fit typical URL limits (${mailtoBody.length})`);

  const marker = "\n\n[Shortened for the mailto link";
  const markerIndex = mailtoBody.indexOf(marker);
  assert.ok(markerIndex > 0, "long notices should carry the truncation note");
  const prefix = mailtoBody.slice(0, markerIndex);
  const fullBody = h.elements["body-text"].textContent;
  assert.ok(fullBody.startsWith(prefix), "shortened body must be a clean prefix of the full notice");
  assert.equal(fullBody[prefix.length], "\n", "shortening must happen at a line boundary");
});

test("download button exports the complete notice and cleans up its object URL", () => {
  const h = createHarness();
  h.elements.jurisdiction.value = "eu";
  h.elements.mode.value = "erasure";
  h.elements.fullName.value = "Ada Example";
  h.elements.primaryEmail.value = "ada@example.test";
  h.elements.reqDate.value = "2026-06-15";
  h.sandbox.update();

  h.elements["download-txt"].listeners.click();

  assert.equal(h.downloads.length, 1);
  const anchor = h.downloads[0];
  assert.equal(anchor.download, "anthropic-privacy-request-eu-erasure.txt");
  assert.equal(anchor.clicked, true);
  assert.equal(anchor.appended, true);
  assert.equal(anchor.removed, true);
  assert.equal(h.createdBlobs.length, 1);
  assert.equal(h.revoked.length, 1);
  assert.equal(h.revoked[0], "blob:test/1");
  const exported = h.createdBlobs[0].text;
  assert.ok(exported.startsWith("Subject: FORMAL EU GDPR TAKEDOWN"));
  assert.ok(exported.includes("Ada Example"));
  assert.ok(exported.includes("RIGHT TO ERASURE"));
});

test("UK GDPR notices cite Article 12A and the section 164A complaint route", () => {
  const h = createHarness();
  const read = (jurisdiction, mode) => {
    h.elements.jurisdiction.value = jurisdiction;
    h.elements.mode.value = mode;
    h.elements.reqDate.value = "2026-06-15";
    h.sandbox.update();
    return {
      body: h.elements["body-text"].textContent,
      card: h.elements["meta-deadline"].innerHTML
    };
  };

  const ukFull = read("uk_eu", "full");
  assert.match(ukFull.body, /Articles 12\(3\) and 12A UK GDPR/);
  assert.match(ukFull.body, /Article 12A\(5\)/);
  assert.match(ukFull.body, /section 164A of the Data Protection Act 2018/);
  assert.match(ukFull.card, /UK GDPR Art\. 12A/);
  assert.match(ukFull.card, /Art\. 12A\(2\)/);

  const ukEscalation = read("uk_eu", "escalate");
  assert.match(ukEscalation.body, /\[UK GDPR\] This is also a complaint to the controller under section 164A/);

  const euFull = read("eu", "full");
  assert.doesNotMatch(euFull.body, /12A/);
  assert.doesNotMatch(euFull.body, /164A/);
  assert.match(euFull.card, /Art\. 12\(3\)/);
});

test("Korea notices name the delegatees from Privacy Policy Section 11", () => {
  const h = createHarness();
  h.elements.jurisdiction.value = "kr";
  h.elements.mode.value = "erasure";
  h.elements.reqDate.value = "2026-06-15";
  h.sandbox.update();
  const body = h.elements["body-text"].textContent;
  assert.match(body, /Korea Credit Bureau \(fraud and abuse detection and identity verification\)/);
  assert.match(body, /Kim & Chang \(anthropic_privacy@kimchang\.com/);
  assert.match(body, /Persona \(privacy@withpersona\.com\)/);
});

test("access requests use the Privacy Policy's own category names", () => {
  const h = createHarness();
  h.elements.jurisdiction.value = "uk_eu";
  h.elements.mode.value = "full";
  h.elements.reqDate.value = "2026-06-15";
  h.sandbox.update();
  const body = h.elements["body-text"].textContent;
  assert.match(body, /2\. Verification Data: /);
  assert.match(body, /facial geometry templates \(biometric data\)/);
  assert.match(body, /Communication Information \(my name, contact details/);
  assert.doesNotMatch(body, /KYC \/ age verification/);
});

test("README documents the UK time limit and the month-end rule", () => {
  const readme = readFileSync(path.join(root, "README.md"), "utf8");
  assert.match(readme, /UK note \(in force since 5 February 2026\)/);
  assert.match(readme, /Counting a "month":/);
  assert.match(readme, /Non-User Privacy Policy/);
});

test("the Article 12A(5) clarification sentence appears only in notices that request access", () => {
  const h = createHarness();
  const read = (mode) => {
    h.elements.jurisdiction.value = "uk_eu";
    h.elements.mode.value = mode;
    h.elements.reqDate.value = "2026-06-15";
    h.sandbox.update();
    return h.elements["body-text"].textContent;
  };

  for (const mode of ["full", "dsar"]) {
    const body = read(mode);
    assert.match(body, /RIGHT OF ACCESS/, `${mode}: access section expected`);
    assert.match(body, /Article 12A\(5\)/, `${mode}: Article 12A(5) sentence expected`);
  }
  for (const mode of ["erasure", "escalate"]) {
    const body = read(mode);
    assert.doesNotMatch(body, /RIGHT OF ACCESS/, `${mode}: no access section expected`);
    assert.doesNotMatch(body, /12A\(5\)/, `${mode}: the Article 12A(5) sentence needs an access request`);
    assert.doesNotMatch(body, /Article 15 request/, `${mode}: no Article 15 request is made`);
  }
  assert.match(read("erasure"), /Article 12A\(2\)/, "erasure: the clock-start rule still applies");
});

test("the escalation example uses the Privacy Policy's category name", () => {
  const h = createHarness();
  h.elements.jurisdiction.value = "uk_eu";
  h.elements.mode.value = "escalate";
  h.elements.reqDate.value = "2026-06-15";
  h.sandbox.update();
  const body = h.elements["body-text"].textContent;
  assert.match(body, /Verification Data/);
  assert.doesNotMatch(body, /KYC/);
});
