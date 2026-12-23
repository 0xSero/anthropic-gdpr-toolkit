# Anthropic / Claude Privacy Rights & GDPR Toolkit

A public, reusable, zero-PII legal template collection and client-side generator for exercising statutory data protection rights with **Anthropic** (Claude.ai, Claude Code, Anthropic Console/API, Claude for Work/Enterprise, and Non-User / Training Data).

> **Disclaimer:** These templates are provided for general informational purposes only and do not constitute legal advice. Review and adapt them to your specific circumstances or consult a qualified lawyer if you have a complex legal dispute.

---

## Why This Toolkit Exists

Anthropic's Privacy Policy (updated December 10, 2026) splits data governance across specific legal entities, product tiers, and retention rules that generic GDPR templates often miss:

1. **Export BEFORE Erasure Sequencing:** If you request deletion and access in the same email without explicit sequencing, a controller may delete your data before exporting it. Every combined template here enforces a strict sequence: **halt non-essential processing immediately -> preserve & deliver full export -> permanently erase upon confirmed delivery**.
2. **Pseudonymised / Re-identifiable Data (GDPR Art. 4(5)):** Anthropic's Privacy Policy (Section 6) states that flagged Trust & Safety content or Feedback may be *"disassociated from your user ID"* while retaining the ability to *"re-identify the Inputs or Outputs to enforce our Terms of Service or Usage Policy."* Under **Article 4(5) and Recital 26 of the EU/UK GDPR**, data that can be re-identified is **pseudonymised personal data**, not anonymous data, and remains fully within scope of Access (Art. 15), Erasure (Art. 17), and Objection (Art. 21).
3. **Feedback Conversations (Section 1):** Clicking thumbs-up/thumbs-down on an output can store the **entire associated conversation** as Feedback. These templates explicitly cover Feedback-linked conversations, Study Participation Data (e.g., Anthropic Interviewer), dictation/audio recordings, connected health apps, and indirect user IDs (e.g., `USER12345`).
4. **Two Separate Privacy Policies:** These templates invoke **both** Anthropic's **Privacy Policy** (for account holders) and Anthropic's **Non-User Privacy Policy** (for personal data collected from third-party/public sources in training datasets or reproduced inaccurately in model outputs).
5. **Consumer vs. Commercial / Enterprise / API Distinction:** For consumer products (Claude Free, Pro, Max), Anthropic acts as **Data Controller**. For Commercial/Enterprise/API customer content governed by the Anthropic Data Processing Addendum (DPA), your **Organization** is typically the Data Controller while Anthropic acts as **Data Processor** (though Anthropic remains Controller for account, billing, console, and administrative metadata). These templates address both roles explicitly, including **Article 28(3)(e)** processor assistance obligations.
6. **Published retention periods:** Anthropic's ["How long do you store my data?"](https://privacy.anthropic.com/en/articles/10023548-how-long-do-you-store-personal-data) (July 1, 2026) gives exact periods: deleted conversations leave back-end storage within 30 days; chats and coding sessions used to improve Claude may be kept de-identified for up to 5 years in model training pipelines; where a chat or session is flagged by automated trust and safety systems, inputs and outputs are kept for up to 2 years and trust and safety classification scores for up to 7 years; Feedback data is kept for 5 years. The access and erasure templates name these periods and ask which apply and when each ends.
7. **Training-data requests need specifics:** Anthropic's [training-data article](https://privacy.claude.com/en/articles/15865314-privacy-rights-requests-relating-to-anthropic-s-training-data) (July 8, 2026) asks requesters for their name, email address, screenshots or details of the response that shows the personal data, the prompt used, and the URLs referenced, and states that Anthropic does not link training data to a specific individual. The Non-User template and the generator's Non-User request type collect exactly those details and then ask the Article 14 questions.
8. **Washington consumer health data (MHMDA):** Anthropic's [Consumer Health Data Privacy Policy](https://anthropic.com/legal/consumer-health-data-privacy-policy) (effective January 12, 2026) covers consumer health data collected directly or through connected third-party health apps and gives rights to know, access, delete, and withdraw consent. For Washington consumers, the **My Health My Data Act (RCW 19.373)** adds a statutory list of third parties and affiliates, deletion including archived and backup systems (delay up to six months), a 45-day response with one 45-day extension on notice, an appeal that must be answered in writing within 45 days, free responses up to twice annually, and Attorney General enforcement. The dedicated MHMDA template and the generator's health-data request type exercise those rights.

---

## Official Anthropic Contacts & Controllers

Verified directly against [Anthropic's Privacy Policy](https://www.anthropic.com/legal/privacy) (Section 9 & Section 11):

| Region | Data Controller | Registered Address | Official Contact |
|---|---|---|---|
| **EEA, UK & Switzerland** ("European Region") | **Anthropic Ireland, Limited** | 6th Floor, South Bank House, Barrow Street, Dublin 4, D04 TR29, Ireland | `privacy@anthropic.com` · DPO: `dpo@anthropic.com` |
| **United States & Rest of World** | **Anthropic, PBC** | 548 Market Street, PMB 90375, San Francisco, CA 94104, United States | `privacy@anthropic.com` · DPO: `dpo@anthropic.com` |
| **Republic of Korea** (Domestic Rep. under PIPA Art. 31-2) | **Anthropic Korea, Limited** | 41F, 152 Teheran-ro, Gangnam-gu, Seoul, South Korea | `anthropic_privacy@kimchang.com` (CC `privacy@anthropic.com`) |

- **Privacy Center:** https://privacy.claude.com
- **Appeals of Denied Requests:** Email `privacy@anthropic.com` (explicitly provided in Section 4 of Anthropic's Privacy Policy)
- **Named verification recipient:** Persona (`privacy@withpersona.com`) — listed in Section 11 (Republic of Korea Supplemental Disclosures) of Anthropic's Privacy Policy as the overseas recipient of identity-verification data (name, birthdate, sex, native-foreigner-code, DI), alongside delegatees **Korea Credit Bureau** (fraud and abuse detection and identity verification) and **Kim & Chang** (domestic-representative duties).
- **Non-User Privacy Policy** (effective July 8, 2026): https://anthropic.com/legal/non-user-privacy-policy — governs personal data used to train Claude and obtained from third-party or public sources.
- **Requests about training data:** https://privacy.claude.com/en/articles/15865314-privacy-rights-requests-relating-to-anthropic-s-training-data (linked from Non-User Privacy Policy Section 5).
- **Retention periods** (July 1, 2026): https://privacy.anthropic.com/en/articles/10023548-how-long-do-you-store-personal-data — the published periods, listed in the table below.
- **Anthropic Interviewer** (study participation, March 26, 2026): https://privacy.claude.com/en/articles/14139821-supplemental-anthropic-interviewer-privacy-policy — Study Participation Data may be shared with "select third parties such as external researchers or journalists".
- **Crawler policy** (November 4, 2026): https://www.anthropic.com/crawl — `ClaudeBot` collects web content for training and honours robots.txt; restricting it "signals that the site's future materials should be excluded from our AI model training datasets".
- **Consumer Health Data Privacy Policy** (applies if you connect third-party health apps): https://anthropic.com/legal/consumer-health-data-privacy-policy
- **Subprocessor list:** https://www.anthropic.com/subprocessors (linked from Privacy Policy Section 3).

---

## Supported Laws & Statutory Deadlines

| Jurisdiction | Primary Statutes | Statutory Response Deadline | Supervisory / Enforcement Authority |
|---|---|---|---|
| **European Union / EEA** | **EU GDPR** (Regulation (EU) 2016/679) — Arts. 5, 6, 7(3), 12, 15, 16, 17, 18, 19, 20, 21, 22, 28, 44–49, 77, 79 | **1 calendar month** (Art. 12(3); max +2 months only with reasoned notice for complex requests) | **Irish Data Protection Commission (DPC)** (Lead Authority for Anthropic Ireland, Limited) or your local EU DPA |
| **United Kingdom** | **UK GDPR** & **Data Protection Act 2018** (DPA 2018) | **1 calendar month** (Arts. 12(3) & 12A UK GDPR; max +2 months with notice within the first month — see the UK note below) | **Information Commissioner's Office (ICO)** — https://ico.org.uk/make-a-complaint/ — and, first, a complaint to Anthropic itself under s. 164A DPA 2018 |
| **Switzerland** | **revFADP / DSG (2023)** — Arts. 25, 28, 30–32 | **30 days** (Art. 25(7)) | **FDPIC** (Federal Data Protection and Information Commissioner) |
| **United States** | **California CCPA/CPRA** (Cal. Civ. Code §§ 1798.100–1798.199.100), **VCDPA** (Va. Code § 59.1-575 et seq.), **CPA** (C.R.S. § 6-1-1301 et seq.), **CTDPA** (Public Act 22-15), **TDPSA** (Tex. Bus. & Com. Code ch. 541), **OCPA** (ORS 646A.570 to 646A.589), **UCPA** (Utah Code § 13-61-101 et seq.), **Washington MHMDA** (RCW 19.373) | **45 calendar days**, extendable once by 45 days with notice inside the first 45 (Cal. Civ. Code § 1798.130(a)(2); Va. Code § 59.1-577(B)(1); C.R.S. § 6-1-1306(2)(a); ORS 646A.576(5)(a); Tex. Bus. & Com. Code § 541.052(b); Public Act 22-15 § 4(c); Utah Code § 13-61-203(2); RCW 19.373.040(1)(g)); **California only:** confirm receipt within 10 business days (11 CCR § 7021(a)) | **California Privacy Protection Agency (CPPA)** / State Attorney General |
| **Brazil** | **LGPD** (Lei nº 13.709/2018) — Art. 18 & Art. 19 | **15 days** for full access declaration (Art. 19(II)) | **ANPD** (Autoridade Nacional de Proteção de Dados) |
| **South Korea** | **PIPA** — Arts. 35, 36, 37, 28-8 | **10 days** (PIPA Enforcement Decree) | **PIPC** (Personal Information Protection Commission) |
| **Australia** | **Privacy Act 1988 (Cth)** — Australian Privacy Principles **APP 12 & APP 13** | **30 days** (reasonable period, OAIC guidance) | **OAIC** (Office of the Australian Information Commissioner) |
| **Canada** | **PIPEDA** — Schedule 1, Principle 4.9 (Individual Access) & Québec **Law 25** | **30 days** (PIPEDA s. 8(3)) | **OPC** (Office of the Privacy Commissioner of Canada) |

> **UK note (in force since 5 February 2026):** the Data (Use and Access) Act 2025 moved the UK GDPR's one-month time limit into **Article 12A** — Article 12(3) now says "before the end of the applicable time period (see Article 12A)". The month runs from the latest of receipt of the request, receipt of any information the controller requests to confirm identity, or payment of a fee (Art. 12A(2)); where the controller reasonably needs further information to identify what an Article 15 request covers, the time until it receives that information does not count (Art. 12A(5)); and a refusal must tell you that you may complain to the controller under **s. 164A DPA 2018** (that route has been in force since 19 June 2026; the controller must acknowledge a complaint within 30 days) as well as to the ICO (Art. 12(4)). The EU GDPR's Article 12(3) is unchanged. Sources: [UK GDPR Art. 12](https://www.legislation.gov.uk/eur/2016/679/article/12), [Art. 12A](https://www.legislation.gov.uk/eur/2016/679/article/12A.), [DPA 2018 s. 164A](https://www.legislation.gov.uk/ukpga/2018/12/section/164A), [ICO right of access guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/right-of-access/what-should-we-consider-when-responding-to-a-request/).
>
> **Counting a "month":** it ends on the same date in the following month, or that month's last day if it is shorter (31 August → 30 September), and moves to the next working day if it falls on a weekend or public holiday. Sources: [EDPB Guidelines 01/2022, section 5.3](https://www.edpb.europa.eu/system/files/documents/2023-04/edpb_guidelines_202201_data_subject_rights_access_v2_en.pdf) (Examples 32–33) and the ICO guidance above. The generator's target date applies the month-end rule; it does not know public holidays.
>
> **Washington MHMDA note:** [RCW 19.373.040](https://app.leg.wa.gov/RCW/default.aspx?cite=19.373.040) requires a response without undue delay and within 45 days of receipt, extendable once by 45 additional days on notice given within the initial period with the reason; responses are free up to twice annually; consumers may appeal within a reasonable period after receiving the decision, an appeal must be answered in writing within 45 days of receipt, and if an appeal is denied, there is a route to the Washington State Attorney General. The Attorney General enforces MHMDA violations under the Consumer Protection Act, chapter 19.86 RCW ([RCW 19.373.090](https://app.leg.wa.gov/RCW/default.aspx?cite=19.373.090)). The dedicated MHMDA template and generator request type follow these rules.

## Retention Periods Anthropic Publishes

From ["How long do you store my data?"](https://privacy.anthropic.com/en/articles/10023548-how-long-do-you-store-personal-data) (July 1, 2026). The same article says Anthropic may keep chats and coding sessions as required by law, to resolve disputes, or to combat Usage Policy violations, and may keep anonymised or de-identified data longer for research or statistical purposes.

| Data | Published period |
|---|---|
| A conversation you delete | Removed from chat history immediately; deleted from back-end storage within 30 days |
| Chats and coding sessions used to improve Claude | Up to 5 years, in a de-identified format, in model training pipelines |
| Inputs and outputs of a chat or session flagged by automated trust and safety systems as violating the Usage Policy | Up to 2 years |
| Trust and safety classification scores for that chat or session | Up to 7 years |
| Feedback data (thumbs up/down, bug reports) | 5 years |

[Article 13(2)(a)](https://www.legislation.gov.uk/eur/2016/679/article/13) (data collected from you) and [Article 14(2)(a)](https://www.legislation.gov.uk/eur/2016/679/article/14) (data not collected from you) require the storage period, or the criteria used to determine it. The access and erasure templates name these periods and ask which apply and when each ends.

---

## Templates Included

| File | Use Case |
|---|---|
| [`index.html`](./index.html) | Interactive, offline-capable generator (runs 100% locally in your browser—no tracking, no network calls). Pick jurisdiction, request type, and account scope, fill your placeholders locally, and copy or download. A fifth request type covers non-user / training-data requests and needs no account; a sixth covers Washington MHMDA consumer health-data requests. |
| [`templates/eu-uk-gdpr-full-dsar-and-erasure.md`](./templates/eu-uk-gdpr-full-dsar-and-erasure.md) | **Combined EU/UK GDPR Notice:** Full DSAR (Art. 15) + Data Portability (Art. 20) + Immediate Objection/Restriction (Arts. 18 & 21) + Sequenced Right to be Forgotten (Art. 17) + Third-Party Notification (Art. 19). |
| [`templates/eu-uk-gdpr-dsar-only.md`](./templates/eu-uk-gdpr-dsar-only.md) | **EU/UK GDPR Access & Portability Only:** Request a complete copy of all data Anthropic holds on you *without* deleting your account. |
| [`templates/eu-gdpr-incomplete-access-follow-up.md`](./templates/eu-gdpr-incomplete-access-follow-up.md) | **EU GDPR follow-up for an incomplete export.** Request missing personal data after a partial response or referral to self-service tools. Includes optional paragraphs for objections, portability and erasure after access. |
| [`templates/eu-uk-gdpr-erasure-only.md`](./templates/eu-uk-gdpr-erasure-only.md) | **EU/UK GDPR Right to be Forgotten / Takedown Only:** Immediate permanent erasure, training objection, and sub-processor notification. |
| [`templates/us-ccpa-cpra-request.md`](./templates/us-ccpa-cpra-request.md) | **US CCPA/CPRA & Multi-State Privacy Request:** Right to Know, Right to Delete, Right to Correct, Opt-Out of Sharing/Targeted Ads, Sensitive Personal Information & Consumer Health Data (MHMDA), addressed to **Anthropic, PBC**. |
| [`templates/global-lgpd-pipa-fadp-app.md`](./templates/global-lgpd-pipa-fadp-app.md) | **Global Regional Template:** Tailored legal citations for **Switzerland (revFADP)**, **Brazil (LGPD)**, **South Korea (PIPA)**, **Australia (APPs)**, and **Canada (PIPEDA)**. |
| [`templates/escalation-supervisory-authority.md`](./templates/escalation-supervisory-authority.md) | **Non-Compliance Escalation & Regulatory Complaint:** Follow-up notice and complaint draft for the **UK ICO**, **Irish DPC**, or **CPPA** if Anthropic fails to respond within the statutory deadline or improperly refuses. |
| [`templates/non-user-training-data-request.md`](./templates/non-user-training-data-request.md) | **Non-User / Training Data Request:** For personal data used to train Claude or reproduced in a Claude output when you hold no account. Collects the response, the prompt and the URLs Anthropic asks for, then requests the Article 14 information, rectification, erasure, and an end to training use. |
| [`templates/us-wa-mhmda-health-data-request.md`](./templates/us-wa-mhmda-health-data-request.md) | **Washington MHMDA Consumer Health Data Request:** For Washington consumers and data collected in Washington. Exercises RCW 19.373.040 rights to confirm/access (including third parties and affiliates with contact details), withdraw consent, and delete (including backups and recipient notice); requests RCW 19.373.020 disclosures; states the 45-day response, extension, free-request, appeal and Attorney General routes. |

---

## How to Submit Properly (Following Anthropic's Verification Standards)

1. **Send directly from the email address(es) linked to your Anthropic/Claude account(s).** Section 4 of Anthropic's Privacy Policy states they must verify your identity (e.g., via account email or billing details) before fulfilling a request. Sending from each linked address establishes ownership immediately. Under the UK GDPR the one-month clock runs from receipt of the request or of any identity information the controller asks for (Art. 12A(2)), so verification delays cost time.
2. **If you have multiple accounts:** Send a copy from each email address (or cross-reference all of them in a single primary email and CC your secondary addresses). If one account's incoming email is unavailable, explicitly designate a verified primary reply address.
3. **If you are an authorized agent / lawyer acting on someone's behalf:** Attach evidence of your authorization to act on the data subject's behalf — where a third-party representative submits a request, Section 4 of Anthropic's Privacy Policy requires "evidence of authorization".
4. **Always send to `privacy@anthropic.com` and CC `dpo@anthropic.com`.** Keep a timestamped copy of your Sent email and any automated ticket acknowledgment—the statutory clock starts on the date of receipt.
5. **Before deleting your account in the UI:** Do **not** click "Delete Account" in Claude settings before receiving your DSAR export if you want a complete copy of all backend records (Trust & Safety logs, metadata, Feedback conversations, etc.). Once you delete an account in self-service settings, backend wipes begin automatically (within 30 days for deleted conversations).
6. **For a training-data request you need no account.** Use the Non-User template or the generator's "Non-User / Training Data Request". Anthropic's [training-data article](https://privacy.claude.com/en/articles/15865314-privacy-rights-requests-relating-to-anthropic-s-training-data) asks for your name, email address, screenshots or details of the response that shows your personal data, the prompt used, and the URLs referenced. Because Anthropic states that it does not link training data to a specific individual, name the source, the prompt and the response precisely; the template then asks for each point to be answered separately.
7. **For consumer health data in Washington:** Use the MHMDA template or the generator's "Washington MHMDA Consumer Health Data Request". Anthropic's Consumer Health Data Privacy Policy says you can withdraw consent to third-party health-app integrations in Settings; the MHMDA request also invokes the list of third parties and affiliates, deletion from archived and backup systems (delay up to six months), the 45-day deadline with one 45-day extension on notice, the appeal that must be answered in writing within 45 days, and the Attorney General complaint route.

---

## Local Verification

```sh
node --test tests/generator.test.mjs
```

Requires Node.js 18+ (uses only the built-in test runner; no dependencies or network access).

---

## License

Dedicated to the public domain under **CC0 1.0 Universal** ([`LICENSE`](./LICENSE)). Free to copy, modify, translate, fork, and distribute without attribution.
