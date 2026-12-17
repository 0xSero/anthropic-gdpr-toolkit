/*
 * Deadline rules for the privacy rights case file.
 *
 * Classic browser script (globalThis.PrivacyCaseDeadlineRules) and CommonJS map
 * for Node tests. Consumed by PrivacyCaseEngine.evaluateCase / renderPacket.
 * No DOM, no network.
 *
 * Rule shape (see case-engine.js):
 * {
 *   key, label, citations: string[],
 *   acknowledgement?: {businessDays|days|months},
 *   response?: {businessDays|days|months},
 *   extension?: {businessDays|days|months, noticeWithin?: {businessDays|days|months}},
 *   appeal?: {consumerWindowDays|null, consumerWindowNote, responseDays|null},
 *   complaint,
 *   sources: [{label, url}],        // the primary text each rule was read from
 *   verifiedOn: "YYYY-MM-DD",       // the day that text was read
 *   notes: string[],                // caveats the numbers cannot carry
 *   rollOverToWorkingDay?: boolean  // informational: the engine does not roll dates
 * }
 * The engine ignores the extra fields.
 *
 * Every pinpoint below was read in the linked text on the verifiedOn date. Where the
 * law is longer than the shape can hold (for example an appeal that may itself be
 * extended), the statute is stated in `notes` and the computed date is the base one.
 * A jurisdiction whose text could not be read from an official source is listed in
 * `notVerified`, never guessed.
 */
(function (root, factory) {
  const rules = factory();
  if (typeof module === "object" && module.exports) module.exports = rules;
  if (root && typeof root === "object") root.PrivacyCaseDeadlineRules = rules;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const VERIFIED_ON = "2026-12-16";

  const LEG_UK_CH3S1 = { label: "UK GDPR Arts. 12 and 12A (legislation.gov.uk, revised text)", url: "https://www.legislation.gov.uk/eur/2016/679/chapter/III/section/1" };
  const LEG_UK_15 = { label: "UK GDPR Art. 15 (legislation.gov.uk)", url: "https://www.legislation.gov.uk/eur/2016/679/article/15" };
  const LEG_UK_164A = { label: "DPA 2018 s. 164A (legislation.gov.uk)", url: "https://www.legislation.gov.uk/ukpga/2018/12/section/164A" };
  const ICO_MONTH = { label: "ICO, Right of access: What should we consider when responding to a request? (section: How do we calculate a month?)", url: "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/right-of-access/what-should-we-consider-when-responding-to-a-request/" };
  const ANTHROPIC_POLICY = { label: "Anthropic Privacy Policy, effective Dec 10, 2026", url: "https://www.anthropic.com/legal/privacy" };
  const LEG_EU_12 = { label: "EU GDPR Art. 12 (text as adopted, legislation.gov.uk)", url: "https://www.legislation.gov.uk/eur/2016/679/article/12/adopted" };
  const LEG_EU_77 = { label: "EU GDPR Art. 77 (text as adopted, legislation.gov.uk)", url: "https://www.legislation.gov.uk/eur/2016/679/article/77/adopted" };
  const LEG_EU_79 = { label: "EU GDPR Art. 79 (text as adopted, legislation.gov.uk)", url: "https://www.legislation.gov.uk/eur/2016/679/article/79/adopted" };
  const EDPB_ACCESS = { label: "EDPB Guidelines 01/2022 on the right of access, Version 2.1 (para 57; section 5.3, paras 157-161)", url: "https://www.edpb.europa.eu/system/files/documents/2023-04/edpb_guidelines_202201_data_subject_rights_access_v2_en.pdf" };
  const CCR_7021 = { label: "11 CCR s. 7021 (Barclays Official California Code of Regulations; amendment operative 2026-01-01)", url: "https://govt.westlaw.com/calregs/Document/I89B3DED09E0F11F0817BFF41120EDC73" };
  const CA_130 = { label: "Cal. Civ. Code s. 1798.130 (leginfo)", url: "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?sectionNum=1798.130.&lawCode=CIV" };
  const VA_577 = { label: "Va. Code s. 59.1-577 (law.lis.virginia.gov)", url: "https://law.lis.virginia.gov/vacode/title59.1/chapter53/section59.1-577/" };
  const VA_584 = { label: "Va. Code s. 59.1-584 (law.lis.virginia.gov)", url: "https://law.lis.virginia.gov/vacode/title59.1/chapter53/section59.1-584/" };
  const OR_576 = { label: "ORS 646A.576 (Oregon Legislature)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors646A.html" };
  const CO_1306 = { label: "C.R.S. s. 6-1-1306 (Colorado Revised Statutes 2026, Title 6, Office of Legislative Legal Services)", url: "https://olls.info/crs/crs2026-title-06.htm" };
  const WA_040 = { label: "RCW 19.373.040 (app.leg.wa.gov)", url: "https://app.leg.wa.gov/RCW/default.aspx?cite=19.373.040" };
  const WA_090 = { label: "RCW 19.373.090 (app.leg.wa.gov)", url: "https://app.leg.wa.gov/RCW/default.aspx?cite=19.373.090" };
  const CH_25 = { label: "revFADP Arts. 25 and 49 (Fedlex SR 235.1, English translation)", url: "https://fedlex.data.admin.ch/filestore/fedlex.data.admin.ch/eli/cc/2022/491/20250707/en/html/fedlex-data-admin-ch-eli-cc-2022-491-20250707-en-html.html" };
  const BR_19 = { label: "LGPD Arts. 18 and 19 (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm" };
  const KR_ACT = { label: "PIPA Arts. 35 to 37, 43, 62 and 64 (KLRI English text, Act No. 21445)", url: "https://elaw.klri.re.kr/eng_service/lawViewContent.do?hseq=75275" };
  const KR_DECREE = { label: "Enforcement Decree of the PIPA, Presidential Decree No. 36671 (KLRI English text)", url: "https://elaw.klri.re.kr/eng_service/lawViewContent.do?hseq=75279" };
  const AU_APP12 = { label: "OAIC, Australian Privacy Principles Guidelines, chapter 12 (APP 12), paras 12.66-12.67", url: "https://www.oaic.gov.au/privacy/australian-privacy-principles/australian-privacy-principles-guidelines/chapter-12-app-12-access-to-personal-information" };
  const CA_PIPEDA_8 = { label: "PIPEDA s. 8 (Justice Laws; Wayback capture of 2026-08-09)", url: "https://web.archive.org/web/20260809160059/https://laws-lois.justice.gc.ca/eng/acts/P-8.6/section-8.html" };
  const TX_HB4 = { label: "Texas H.B. 4, 88th Legislature, enrolled text (Texas Legislature Online); codified as Bus. & Com. Code ch. 541", url: "https://capitol.texas.gov/tlodocs/88R/billtext/html/HB00004F.HTM" };
  const CT_PA2215 = { label: "Connecticut Public Act 22-15, An Act Concerning Personal Data Privacy and Online Monitoring (Connecticut General Assembly)", url: "https://www.cga.ct.gov/2022/act/pa/pdf/2022PA-00015-R00SB-00006-PA.PDF" };
  const UT_203 = { label: "Utah Code s. 13-61-203, text effective 2023-12-31 (Utah Legislature)", url: "https://le.utah.gov/xcode/Title13/Chapter61/C13-61-S203_2022050420231231.html" };

  const ROLL_OVER_NOTE = "If the last day falls on a Saturday, Sunday or public holiday, the controller has until the next working day. This file does not roll dates and does not know public holidays.";
  const BUSINESS_DAY_NOTE = "Business days are counted as Monday to Friday only; public holidays are not known.";
  const REASONABLE_PERIOD_NOTE = "You may appeal within a reasonable period after receiving the decision; the statute sets no number of days.";

  const rules = {
    "uk-gdpr": {
      key: "uk-gdpr",
      label: "United Kingdom: UK GDPR and DPA 2018",
      citations: [
        "UK GDPR Arts. 12(3) and 12A (inserted with effect from 5 February 2026): without undue delay and before the end of the applicable time period, which is one month beginning with the relevant time (Art. 12A(1))",
        "UK GDPR Art. 12A(2): the relevant time is the latest of receipt of the request, of any information requested to confirm identity, and of any fee",
        "UK GDPR Art. 12A(3)-(4): may be extended by two further months where necessary because of the complexity or the number of requests; the notice must be given before the end of the first month and state the reasons for the delay",
        "DPA 2018 s. 164A(3)-(4): a complaint to the controller is acknowledged within 30 days and answered without undue delay",
        "ICO guidance: count to the same date next month (the last day if the month is shorter); a weekend or public holiday moves the deadline to the next working day"
      ],
      response: { months: 1 },
      extension: { months: 2, noticeWithin: { months: 1 } },
      appeal: {
        consumerWindowDays: null,
        consumerWindowNote: "No fixed window. You may complain to Anthropic as controller under s. 164A DPA 2018 (acknowledged within 30 days, answered without undue delay) and to the ICO. Anthropic's Privacy Policy also says denied requests may be appealed by emailing privacy@anthropic.com.",
        responseDays: null
      },
      complaint: "First a complaint to the controller under s. 164A DPA 2018, the route Art. 12(4) UK GDPR requires it to tell you about; then the UK Information Commissioner's Office (ico.org.uk/make-a-complaint/).",
      sources: [LEG_UK_CH3S1, LEG_UK_15, LEG_UK_164A, ICO_MONTH, ANTHROPIC_POLICY],
      verifiedOn: VERIFIED_ON,
      rollOverToWorkingDay: true,
      notes: [
        "The month runs from the latest of receipt of the request, of any information requested to confirm identity (Art. 12(6)), and of any fee (Art. 12A(2)). Record the date Anthropic confirms it has what it needs.",
        "If the controller reasonably needs further information to identify what an Article 15 request covers, the time from its request to its receipt of that information does not count (Art. 12A(5)).",
        "Article 15(1A) limits what must be provided to what a reasonable and proportionate search finds.",
        "Anthropic's Privacy Policy says it answers within one calendar month of receiving a verifiable request, may extend by up to two further months for complex or numerous requests, and names Anthropic Ireland, Limited as controller for the UK.",
        ROLL_OVER_NOTE
      ]
    },
    "eu-gdpr": {
      key: "eu-gdpr",
      label: "European Union: EU GDPR",
      citations: [
        "EU GDPR Art. 12(3): without undue delay and within one month of receipt, extendable by two further months where necessary because of complexity or the number of requests, with notice within one month stating the reasons for the delay",
        "EU GDPR Art. 77: right to lodge a complaint with a supervisory authority; Art. 79: right to an effective judicial remedy against a controller",
        "EDPB Guidelines 01/2022, section 5.3: periods are calculated under Regulation No 1182/71; a request received on 31 August is due by 30 September (Example 33); if the last day is a weekend or public holiday, the controller has until the next working day (para 161)",
        "EDPB Guidelines 01/2022, para 57: good practice to confirm receipt in writing and state that the one-month period runs from day X to day Y"
      ],
      response: { months: 1 },
      extension: { months: 2, noticeWithin: { months: 1 } },
      appeal: {
        consumerWindowDays: null,
        consumerWindowNote: "No fixed window. You may complain to a supervisory authority where you live or work (Art. 77). Anthropic's Privacy Policy says it answers within one calendar month of receiving a verifiable request, may extend by up to two further months, and that denied requests may be appealed by emailing privacy@anthropic.com.",
        responseDays: null
      },
      complaint: "A supervisory authority in the Member State where you live or work (Art. 77 GDPR), which Anthropic's Privacy Policy also names as the complaint route.",
      sources: [LEG_EU_12, LEG_EU_77, LEG_EU_79, EDPB_ACCESS, ANTHROPIC_POLICY],
      verifiedOn: VERIFIED_ON,
      rollOverToWorkingDay: true,
      notes: [
        "The EDPB considers it good practice for a controller to confirm receipt in writing and state when the one-month period started and ends (Guidelines 01/2022, para 57).",
        "The EDPB reads the time limit as starting when the request reaches the controller through one of its official channels, and as suspended while the controller waits for information it has asked for to confirm identity (Guidelines 01/2022, para 159).",
        ROLL_OVER_NOTE
      ]
    },
    "us-ca-ccpa": {
      key: "us-ca-ccpa",
      label: "United States, California: CCPA as amended by the CPRA",
      citations: [
        "11 CCR s. 7021(a): no later than 10 business days after receiving the request, confirm receipt and say in general how it will be processed and when to expect a response",
        "11 CCR s. 7021(b): respond no later than 45 calendar days after receipt, beginning on the day the request is received regardless of the time needed to verify; up to an additional 45 calendar days (90 in total) with notice and the reason",
        "Cal. Civ. Code s. 1798.130(a)(2)(A): within 45 days of receiving a verifiable consumer request; may be extended once by an additional 45 days when reasonably necessary, with notice within the first 45-day period"
      ],
      acknowledgement: { businessDays: 10 },
      response: { days: 45 },
      extension: { days: 45, noticeWithin: { days: 45 } },
      appeal: {
        consumerWindowDays: null,
        consumerWindowNote: "The CCPA and its regulations set no appeal for a refused request to know, delete or correct. The timelines in 11 CCR s. 7021 also cover a 'request to appeal ADMT', an appeal of a decision made by automated decisionmaking technology. Anthropic's Privacy Policy says denied requests may be appealed by emailing privacy@anthropic.com.",
        responseDays: null
      },
      complaint: "California Privacy Protection Agency (cppa.ca.gov) or the California Attorney General.",
      sources: [CCR_7021, CA_130, ANTHROPIC_POLICY],
      verifiedOn: VERIFIED_ON,
      notes: [
        "The 45-day period begins on the day the business receives the request and is not paused for verification (11 CCR s. 7021(b)); a request the business cannot verify within 45 days may be denied.",
        "A business need not provide the information more than twice to the same consumer in a 12-month period (Cal. Civ. Code s. 1798.130(b)).",
        BUSINESS_DAY_NOTE
      ]
    },
    "us-va-vcdpa": {
      key: "us-va-vcdpa",
      label: "United States, Virginia: Consumer Data Protection Act",
      citations: [
        "Va. Code s. 59.1-577(B)(1): respond without undue delay and within 45 days of receipt; may be extended once by 45 additional days when reasonably necessary, with notice within the initial 45-day period and the reason",
        "Va. Code s. 59.1-577(B)(2): if declining, tell the consumer without undue delay and at the latest within 45 days of receipt, with the justification and how to appeal",
        "Va. Code s. 59.1-577(C): appeal within a reasonable period after receiving the decision; the controller answers an appeal in writing within 60 days of receipt, with the reasons",
        "Va. Code s. 59.1-584: the Attorney General has exclusive authority to enforce the chapter"
      ],
      response: { days: 45 },
      extension: { days: 45, noticeWithin: { days: 45 } },
      appeal: {
        consumerWindowDays: null,
        consumerWindowNote: REASONABLE_PERIOD_NOTE,
        responseDays: 60
      },
      complaint: "Virginia Attorney General, if the appeal is denied; the controller must give you a way to contact the office.",
      sources: [VA_577, VA_584],
      verifiedOn: VERIFIED_ON
    },
    "us-or-ocpa": {
      key: "us-or-ocpa",
      label: "United States, Oregon: Consumer Privacy Act",
      citations: [
        "ORS 646A.576(5)(a): respond without undue delay and not later than 45 days after receiving the request; may be extended by an additional 45 days if reasonably necessary, with notice within the initial 45-day response period and the reason",
        "ORS 646A.576(5)(b): if declining, notify the consumer without undue delay and not later than 45 days after receiving the request, with the justification and instructions for appealing",
        "ORS 646A.576(6): the appeal process must allow a reasonable period after the consumer receives the refusal (6)(a), and the controller must approve or deny the appeal within 45 days after receiving it, in writing with the reasons (6)(d)"
      ],
      response: { days: 45 },
      extension: { days: 45, noticeWithin: { days: 45 } },
      appeal: {
        consumerWindowDays: null,
        consumerWindowNote: REASONABLE_PERIOD_NOTE,
        responseDays: 45
      },
      complaint: "Oregon Attorney General, if the appeal is denied (ORS 646A.576(6)(d)).",
      sources: [OR_576],
      verifiedOn: VERIFIED_ON
    },
    "us-co-cpa": {
      key: "us-co-cpa",
      label: "United States, Colorado: Colorado Privacy Act",
      citations: [
        "C.R.S. s. 6-1-1306(2)(a): inform the consumer of any action taken without undue delay and within forty-five days after receipt of the request; may be extended by forty-five additional days where reasonably necessary, with notice within forty-five days after receipt and the reasons for the delay",
        "C.R.S. s. 6-1-1306(2)(b): if not taking action, tell the consumer without undue delay and at the latest within forty-five days after receipt, with the reasons and how to appeal",
        "C.R.S. s. 6-1-1306(3)(a)-(b): appeal within a reasonable period after receiving the notice under (2)(b); the controller answers an appeal within forty-five days after receipt, with a written explanation of the reasons"
      ],
      response: { days: 45 },
      extension: { days: 45, noticeWithin: { days: 45 } },
      appeal: {
        consumerWindowDays: null,
        consumerWindowNote: "You may appeal within a reasonable period after receiving the controller's notice under (2)(b); the statute sets no number of days.",
        responseDays: 45
      },
      complaint: "Colorado Attorney General, if you have concerns about the result of the appeal (C.R.S. s. 6-1-1306(3)(c)).",
      sources: [CO_1306],
      verifiedOn: VERIFIED_ON,
      notes: [
        "An appeal response may be extended by sixty additional days where reasonably necessary, with notice within forty-five days after receipt of the appeal and the reasons for the delay (s. 6-1-1306(3)(b)). This file shows only the forty-five-day appeal response date.",
        "Information is provided free of charge, except that a controller may charge for a second or subsequent request within a twelve-month period (s. 6-1-1306(2)(c))."
      ]
    },
    "us-wa-mhmda": {
      key: "us-wa-mhmda",
      label: "United States, Washington: My Health My Data Act",
      citations: [
        "RCW 19.373.040(1)(g): comply without undue delay and in all cases within 45 days of receipt; may be extended once by 45 additional days when reasonably necessary, with notice within the initial 45-day response period and the reason",
        "RCW 19.373.040(1)(h): appeal within a reasonable period of time after the consumer's receipt of the decision; the controller answers an appeal in writing within 45 days of receipt, with the reasons",
        "RCW 19.373.090: a violation is an unfair or deceptive act for the purpose of applying the Consumer Protection Act, chapter 19.86 RCW"
      ],
      response: { days: 45 },
      extension: { days: 45, noticeWithin: { days: 45 } },
      appeal: {
        consumerWindowDays: null,
        consumerWindowNote: REASONABLE_PERIOD_NOTE,
        responseDays: 45
      },
      complaint: "Washington State Attorney General under the Consumer Protection Act, chapter 19.86 RCW; the controller must give you a way to contact the office if the appeal is denied.",
      sources: [WA_040, WA_090],
      verifiedOn: VERIFIED_ON,
      notes: [
        "Authenticating the request does not extend the 45 days (RCW 19.373.040(1)(g)).",
        "Responses are free of charge up to twice annually per consumer (RCW 19.373.040(1)(f))."
      ]
    },
    "us-tx-tdpsa": {
      key: "us-tx-tdpsa",
      label: "United States, Texas: Data Privacy and Security Act",
      citations: [
        "Tex. Bus. & Com. Code s. 541.052(b): respond without undue delay and not later than the 45th day after the date of receipt of the request; may be extended once by an additional 45 days when reasonably necessary, with notice within the initial 45-day response period and the reason",
        "Tex. Bus. & Com. Code s. 541.052(c): if declining, inform the consumer not later than the 45th day after receipt of the request, with the justification and instructions on how to appeal under s. 541.053",
        "Tex. Bus. & Com. Code s. 541.053(a), (c), (d): appeal within a reasonable period of time after the consumer's receipt of the decision; the controller informs the consumer in writing of any action taken or not taken not later than the 60th day after the date of receipt of the appeal; if the appeal is denied, the controller provides the online mechanism through which the consumer may contact the attorney general"
      ],
      response: { days: 45 },
      extension: { days: 45, noticeWithin: { days: 45 } },
      appeal: {
        consumerWindowDays: null,
        consumerWindowNote: "You may appeal within a reasonable period of time after receiving the decision (s. 541.053(a)); the statute sets no number of days.",
        responseDays: 60
      },
      complaint: "Texas Attorney General, through the online mechanism the controller must give you if the appeal is denied (s. 541.053(d)).",
      sources: [TX_HB4],
      verifiedOn: VERIFIED_ON,
      notes: [
        "Enacted as H.B. 4 of the 88th Legislature (2023); the chapter took effect July 1, 2024.",
        "Information in response to a request is free of charge at least twice annually per consumer (s. 541.052(d))."
      ]
    },
    "us-ct-ctdpa": {
      key: "us-ct-ctdpa",
      label: "United States, Connecticut: Connecticut Data Privacy Act",
      citations: [
        "Public Act 22-15 s. 4(c)(1): respond without undue delay and not later than forty-five days after receipt of the request; may extend by forty-five additional days when reasonably necessary, provided the consumer is informed of the extension within the initial forty-five-day response period and of the reason",
        "Public Act 22-15 s. 4(c)(2): if declining, inform the consumer not later than forty-five days after receipt of the request, with the justification and instructions for how to appeal the decision",
        "Public Act 22-15 s. 4(d): appeal within a reasonable period of time after the consumer's receipt of the decision; not later than sixty days after receipt of an appeal the controller informs the consumer in writing of any action taken or not taken, with a written explanation of the reasons; if the appeal is denied, the controller provides an online mechanism, if available, or other method through which the consumer may contact the Attorney General"
      ],
      response: { days: 45 },
      extension: { days: 45, noticeWithin: { days: 45 } },
      appeal: {
        consumerWindowDays: null,
        consumerWindowNote: "You may appeal within a reasonable period of time after receiving the decision; the statute sets no number of days.",
        responseDays: 60
      },
      complaint: "Connecticut Attorney General, through the mechanism the controller must give you if the appeal is denied.",
      sources: [CT_PA2215],
      verifiedOn: VERIFIED_ON,
      notes: [
        "The Connecticut Data Privacy Act took effect July 1, 2023.",
        "Information in response to a request is free of charge once per consumer during any twelve-month period (s. 4(c)(3))."
      ]
    },
    "us-ut-ucpa": {
      key: "us-ut-ucpa",
      label: "United States, Utah: Utah Consumer Privacy Act",
      citations: [
        "Utah Code s. 13-61-203(2): within 45 days after the day on which the controller receives a request, take action on it and inform the consumer of any action taken; may extend once the initial 45-day period by an additional 45 days if reasonably necessary due to the complexity of the request or the volume of requests; before the initial period expires, inform the consumer of the extension, its length and the reasons",
        "Utah Code s. 13-61-203(3): if the controller chooses not to take action, inform the consumer of the reasons within 45 days after the day on which the request is received"
      ],
      response: { days: 45 },
      extension: { days: 45, noticeWithin: { days: 45 } },
      appeal: {
        consumerWindowDays: null,
        consumerWindowNote: "The Utah act has no appeal step with the controller; the controller must only give its reasons for not acting within 45 days.",
        responseDays: null
      },
      complaint: "Utah Division of Consumer Protection, which takes consumer complaints (Utah Code s. 13-61-401).",
      sources: [UT_203],
      verifiedOn: VERIFIED_ON,
      notes: [
        "The act took effect December 31, 2023.",
        "No fee for a first request within a 12-month period; a controller may charge or refuse requests that are excessive, repetitive, technically infeasible or manifestly unfounded and bears the burden of showing it (s. 13-61-203(4))."
      ]
    },
    "ch-fadp": {
      key: "ch-fadp",
      label: "Switzerland: Federal Act on Data Protection (revFADP)",
      citations: [
        "revFADP Art. 25(7): the information shall in general be provided within 30 days"
      ],
      response: { days: 30 },
      appeal: {
        consumerWindowDays: null,
        consumerWindowNote: "The FADP sets no appeal step with the controller; you may report the controller to the FDPIC if it refuses or does not answer.",
        responseDays: null
      },
      complaint: "Federal Data Protection and Information Commissioner (FDPIC), which may open an investigation of a private person on a report (FADP Art. 49(1)) and must inform a data subject who filed one of the steps taken and the result (Art. 49(4)).",
      sources: [CH_25],
      verifiedOn: VERIFIED_ON,
      notes: [
        "The statute says the information shall 'in general' be provided within 30 days; it is not an absolute period, and the Act states no extension rule in Article 25.",
        "Read in the English translation on Fedlex, which states that it is provided for information purposes only and has no legal force."
      ]
    },
    "br-lgpd": {
      key: "br-lgpd",
      label: "Brazil: LGPD (Lei no 13.709/2018)",
      citations: [
        "LGPD Art. 19(II): a clear and complete declaration of access is provided within 15 days counted from the date of the data subject's request",
        "LGPD Art. 19(I): confirmation of whether processing exists, or access, in simplified form is provided immediately",
        "LGPD Art. 18, para 1: the data subject may petition the national authority against the controller"
      ],
      response: { days: 15 },
      appeal: {
        consumerWindowDays: null,
        consumerWindowNote: "The LGPD sets no appeal step with the controller; you may petition the ANPD.",
        responseDays: null
      },
      complaint: "Autoridade Nacional de Protecao de Dados (ANPD), which Anthropic's Privacy Policy also names for Brazil.",
      sources: [BR_19, ANTHROPIC_POLICY],
      verifiedOn: VERIFIED_ON,
      notes: [
        "The 15 days apply to the complete written declaration of access; the ANPD may set different periods for specific sectors (Art. 19, para 4)."
      ]
    },
    "kr-pipa": {
      key: "kr-pipa",
      label: "Republic of Korea: Personal Information Protection Act",
      citations: [
        "PIPA Art. 35(3): access within the period prescribed by Presidential Decree; Enforcement Decree Art. 41(4) sets that period at 10 days",
        "Enforcement Decree Art. 43(3): the data subject is informed within 10 days of a correction or erasure request that it was carried out, or is given an outcome notice with the grounds and how to appeal",
        "Enforcement Decree Art. 44(2): the data subject is informed within 10 days of a suspension request that processing was suspended"
      ],
      response: { days: 10 },
      appeal: {
        consumerWindowDays: null,
        consumerWindowNote: "PIPA sets no appeal step with the controller. You may report an infringement to the Personal Information Protection Commission or apply for dispute mediation. For Korea, Anthropic's Privacy Policy names Anthropic Korea, Limited as its domestic representative under PIPA Art. 31-2 (anthropic_privacy@kimchang.com).",
        responseDays: null
      },
      complaint: "Report the infringement to the Personal Information Protection Commission (PIPA Art. 62(1)), which may order corrective measures (Art. 64(1)), or apply to the Personal Information Dispute Mediation Committee for mediation (Art. 43(1)).",
      sources: [KR_ACT, KR_DECREE, ANTHROPIC_POLICY],
      verifiedOn: VERIFIED_ON,
      notes: [
        "The Act itself says 'without delay' for correction or erasure (Art. 36(2)) and for suspension (Art. 37(2)); the 10-day periods come from the Enforcement Decree.",
        "PIPA Art. 35(3) lets the controller postpone access for good cause after notifying the data subject of the ground; Article 35(3) states no limit for the postponement.",
        "Read in the KLRI English texts: Act No. 21445 of 10 March 2026 and Presidential Decree No. 36671 of 10 September 2026."
      ]
    },
    "au-privacy-act": {
      key: "au-privacy-act",
      label: "Australia: Privacy Act 1988 (Australian Privacy Principles)",
      citations: [
        "APP 12.4(a)(ii): an organisation must respond within a reasonable period after the request is made",
        "OAIC, APP Guidelines chapter 12, para 12.67: as a general guide, a reasonable period should not exceed 30 calendar days",
        "APP 12.4(a)(i) and OAIC para 12.66: an agency must respond within 30 calendar days, counted from the day after it receives the request"
      ],
      response: { days: 30 },
      appeal: {
        consumerWindowDays: null,
        consumerWindowNote: "The Privacy Act sets no appeal step with the organisation; you may complain to the OAIC, which Anthropic's Privacy Policy also names for Australia.",
        responseDays: null
      },
      complaint: "Office of the Australian Information Commissioner (OAIC).",
      sources: [AU_APP12, ANTHROPIC_POLICY],
      verifiedOn: VERIFIED_ON,
      notes: [
        "The law says 'within a reasonable period'. The 30 days here are the OAIC's general guide, not a statutory limit.",
        "The 30-calendar-day rule in APP 12.4(a)(i) applies to agencies; Anthropic is an organisation."
      ]
    },
    "ca-pipeda": {
      key: "ca-pipeda",
      label: "Canada: PIPEDA",
      citations: [
        "PIPEDA s. 8(3): respond with due diligence and not later than thirty days after receipt of the request",
        "PIPEDA s. 8(4): the time limit may be extended by a maximum of thirty days where meeting it would unreasonably interfere with the organisation's activities or where necessary consultations make it impracticable; a notice of extension (new time limit, reasons, right to complain to the Commissioner) must be sent no later than thirty days after the date of the request",
        "PIPEDA s. 8(5): a failure to respond within the time limit is deemed a refusal",
        "PIPEDA s. 8(7)-(8): a refusal must be given in writing with the reasons and any recourse; the information must be kept as long as needed for the individual to exhaust any recourse"
      ],
      response: { days: 30 },
      extension: { days: 30, noticeWithin: { days: 30 } },
      appeal: {
        consumerWindowDays: null,
        consumerWindowNote: "PIPEDA sets no appeal step with the organisation. A refusal must be given in writing with the reasons and any recourse (s. 8(7)); you may complain to the OPC.",
        responseDays: null
      },
      complaint: "Office of the Privacy Commissioner of Canada (priv.gc.ca).",
      sources: [CA_PIPEDA_8],
      verifiedOn: VERIFIED_ON,
      notes: [
        "s. 8(4)(b) also allows an extension for the period needed to convert the information into an alternative format, with no stated maximum. This file computes only the thirty-day maximum of s. 8(4)(a).",
        "Read from a Wayback capture of 2026-08-09 of the Justice Laws page, which shows the Act current to 2026-06-17; the live page refused retrieval on 2026-12-16."
      ]
    }
  };

  // Empty since the enacted texts of Texas, Connecticut and Utah were read on 2026-12-16.
  const notVerified = [];

  // Metadata travels with the map without becoming a jurisdiction key.
  Object.defineProperty(rules, "verifiedOn", { value: VERIFIED_ON, enumerable: false });
  Object.defineProperty(rules, "notVerified", {
    value: Object.freeze(notVerified.map((item) => Object.freeze(item))),
    enumerable: false
  });
  Object.freeze(rules);
  Object.keys(rules).forEach((key) => Object.freeze(rules[key]));

  return rules;
});
