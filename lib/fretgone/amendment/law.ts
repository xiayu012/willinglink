// 修改章程：各州法律规则与门槛计算（纯函数，不碰网络/数据库）。
//
// 只写 2026-12-07 逐条打开法条原文核对过的数字（见每州 sources）。没核对过的州只写
// 法律名称（或写明没有通用 HOA 法），门槛一律为 null，邮件里明确说「以本社区章程为准」，
// 不编造任何比例。很多州的法律只适用于某年之后成立、或主动选择适用的社区，notes 里写明。

export type Fraction = { num: number; den: number };

export type AmendmentLaw = {
  state: string;
  name: string;
  /** 本州 HOA / 规划社区主要法律；null 表示我们没找到通用的 HOA 法。 */
  act: string | null;
  /** true = 下面的数字已对照法条原文核对。 */
  reviewed: boolean;
  /** 章程没写时通过修订需要的赞成比例（占全部投票权）。 */
  passFraction: Fraction | null;
  passCite: string | null;
  /** 业主联名召集特别会议需要的投票权比例。 */
  specialMeetingFraction: Fraction | null;
  specialCite: string | null;
  /** 会议通知天数 [最少, 最多]，最多为 null 表示法条未写上限。 */
  noticeDays: [number, number | null] | null;
  /** 本州正式表决方式与通过后的签署、登记步骤（已对照法条）；空数组表示按本社区章程。 */
  procedure: string[];
  notes: string[];
  sources: string[];
};

type Entry = Omit<AmendmentLaw, "state" | "reviewed" | "procedure"> & { reviewed?: boolean };

const f = (num: number, den: number): Fraction => ({ num, den });
const none = (name: string, act: string | null, notes: string[] = []): Entry => ({
  name, act, passFraction: null, passCite: null, specialMeetingFraction: null, specialCite: null, noticeDays: null, notes, sources: [], reviewed: false,
});

const STATES: Record<string, Entry> = {
  FL: {
    name: "Florida", act: "Fla. Stat. ch. 720 (Homeowners' Associations)", reviewed: true,
    passFraction: f(2, 3), passCite: "Fla. Stat. 720.306(1)(b)",
    specialMeetingFraction: f(1, 10), specialCite: "Fla. Stat. 720.306(3)",
    noticeDays: [14, null],
    notes: [
      "The proposal must contain the full text of the provision to be amended, and it takes effect when recorded in the county's public records (720.306(1)(e)).",
      "Notice may be sent electronically only to members who consented in writing.",
      "Owners may inspect the member roster, but the association must withhold owners' email addresses and phone numbers (720.303(5)).",
    ],
    sources: ["https://www.flsenate.gov/Laws/Statutes/2024/720.306", "https://www.flsenate.gov/Laws/Statutes/2024/720.303"],
  },
  CA: {
    name: "California", act: "Davis-Stirling Common Interest Development Act (Cal. Civ. Code 4000 et seq.)", reviewed: true,
    passFraction: f(1, 2), passCite: "Cal. Civ. Code 4270(b) (majority of all members if the declaration does not specify a percentage)",
    specialMeetingFraction: f(1, 20), specialCite: "Cal. Corp. Code 7510(e)",
    noticeDays: null,
    notes: [
      "If the declaration requires more than 50% and the amendment still fails, the association or an owner may petition the superior court to reduce the percentage (Civ. Code 4275).",
      "An amendment is effective when recorded in each county where the development is located.",
    ],
    sources: ["https://california.public.law/codes/civil_code_section_4270", "https://california.public.law/codes/corporations_code_section_7510"],
  },
  TX: {
    name: "Texas", act: "Tex. Prop. Code ch. 204 and ch. 209", reviewed: true,
    passFraction: f(67, 100), passCite: "Tex. Prop. Code 209.0041(h), (h-2) (67%, or the lower percentage in the declaration)",
    specialMeetingFraction: null, specialCite: null, noticeDays: null,
    notes: [
      "209.0041 caps the vote needed at 67% of lot owners entitled to vote; a lower percentage in the declaration controls. It does not apply during a development period or to commercial, apartment or condominium portions.",
      "We have not confirmed a statutory owner percentage for calling a special meeting; use your bylaws.",
    ],
    sources: ["https://texas.public.law/statutes/tex._prop._code_section_209.0041"],
  },
  AZ: {
    name: "Arizona", act: "Planned Communities Act (A.R.S. 33-1801 et seq.)", reviewed: true,
    passFraction: null, passCite: "A.R.S. 33-1817(A) (the number of owners specified in the declaration)",
    specialMeetingFraction: f(1, 4), specialCite: "A.R.S. 33-1804(B) (25%, or a lower percentage in the bylaws)",
    noticeDays: [10, 50],
    notes: ["Arizona law sets no default amendment percentage; the declaration's number controls."],
    sources: ["https://www.azleg.gov/ars/33/01817.htm", "https://www.azleg.gov/ars/33/01804.htm"],
  },
  NV: {
    name: "Nevada", act: "Common-Interest Ownership (Uniform Act), NRS ch. 116", reviewed: true,
    passFraction: f(1, 2), passCite: "NRS 116.2117 (a majority of the votes, unless the declaration sets a different percentage)",
    specialMeetingFraction: f(1, 10), specialCite: "NRS 116.3108 (10%, or a lower percentage in the bylaws)",
    noticeDays: [15, 60],
    notes: [],
    sources: ["https://nevada.public.law/statutes/nrs_116.2117", "https://nevada.public.law/statutes/nrs_116.3108"],
  },
  CO: {
    name: "Colorado", act: "Colorado Common Interest Ownership Act (C.R.S. 38-33.3-101 et seq.)", reviewed: true,
    passFraction: f(1, 2), passCite: "C.R.S. 38-33.3-217(1)(a)(I) (more than 50%; a declaration may require more, but never above 67%)",
    specialMeetingFraction: f(1, 5), specialCite: "C.R.S. 38-33.3-308 (20%, or a lower percentage in the bylaws)",
    noticeDays: [10, 50],
    notes: ["Any declaration requirement above 67% is void and treated as 67%."],
    sources: ["https://colorado.public.law/statutes/crs_38-33.3-217", "https://colorado.public.law/statutes/crs_38-33.3-308"],
  },
  NC: {
    name: "North Carolina", act: "North Carolina Planned Community Act (N.C.G.S. ch. 47F)", reviewed: true,
    passFraction: f(67, 100), passCite: "N.C.G.S. 47F-2-117(a) (67%, unless the declaration requires more)",
    specialMeetingFraction: f(1, 10), specialCite: "N.C.G.S. 47F-3-108 (10%, or a lower percentage in the bylaws)",
    noticeDays: [10, 60],
    notes: ["Chapter 47F applies fully to planned communities created on or after January 1, 1999, and partly to older ones."],
    sources: ["https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_47F/GS_47F-2-117.html", "https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_47F/GS_47F-3-108.html"],
  },
  VA: {
    name: "Virginia", act: "Property Owners' Association Act (Va. Code 55.1-1800 et seq.)", reviewed: true,
    passFraction: f(2, 3), passCite: "Va. Code 55.1-1829(D) (two-thirds of lot owners, unless the declaration says otherwise)",
    specialMeetingFraction: null, specialCite: null, noticeDays: [7, null],
    notes: ["Special meetings are called as the bylaws provide. Notice is due 14 days before annual or regular meetings and 7 days before other meetings (55.1-1815)."],
    sources: ["https://law.lis.virginia.gov/vacodefull/title55.1/chapter18/"],
  },
  PA: {
    name: "Pennsylvania", act: "Uniform Planned Community Act (68 Pa.C.S. 5101 et seq.)", reviewed: true,
    passFraction: f(67, 100), passCite: "68 Pa.C.S. 5219(a)(1) (67% of votes, unless the declaration requires more)",
    specialMeetingFraction: null, specialCite: null, noticeDays: null,
    notes: [],
    sources: ["https://www.palegis.us/statutes/consolidated/view-statute&txtType=PDF&ttl=68&div=00.&chpt=052.&sctn=019.&subsctn=000."],
  },
  WA: {
    name: "Washington", act: "Washington Uniform Common Interest Ownership Act (RCW 64.90)", reviewed: true,
    passFraction: f(67, 100), passCite: "RCW 64.90.285(1)(a) (67%, or a different percentage in the declaration up to 90%)",
    specialMeetingFraction: null, specialCite: null, noticeDays: null,
    notes: ["RCW 64.90 covers communities created after July 1, 2018 and those that opted in; older HOAs fall under RCW 64.38 and their own documents."],
    sources: ["https://app.leg.wa.gov/RCW/default.aspx?cite=64.90.285"],
  },
  GA: {
    name: "Georgia", act: "Georgia Property Owners' Association Act (O.C.G.A. 44-3-220 et seq.)", reviewed: true,
    passFraction: f(2, 3), passCite: "O.C.G.A. 44-3-226 (two-thirds of the association vote, unless the instrument requires more)",
    specialMeetingFraction: null, specialCite: null, noticeDays: null,
    notes: ["The Act applies only to communities whose declaration submits to it. Others follow their own documents."],
    sources: ["https://law.justia.com/codes/georgia/2022/title-44/chapter-3/article-6/section-44-3-226/"],
  },
  IL: {
    name: "Illinois", act: "Common Interest Community Association Act (765 ILCS 160)", reviewed: true,
    passFraction: null, passCite: "765 ILCS 160/1-20 (no default; the declaration controls; amendments must be recorded)",
    specialMeetingFraction: null, specialCite: null, noticeDays: null,
    notes: ["The Act does not apply to small associations unless they opt in."],
    sources: ["https://www.ilga.gov/Documents/legislation/ilcs/documents/076501600K1-20.htm"],
  },
  AL: none("Alabama", "Alabama Homeowners' Association Act (Ala. Code 35-20-1 et seq.)", ["Applies to communities formed after January 1, 2016 or that opted in."]),
  AK: none("Alaska", "Common Interest Ownership Act (AS 34.08)"),
  AR: none("Arkansas", null),
  CT: none("Connecticut", "Common Interest Ownership Act (Conn. Gen. Stat. 47-200 et seq.)"),
  DE: none("Delaware", "Delaware Uniform Common Interest Ownership Act (25 Del. C. ch. 81)"),
  DC: none("District of Columbia", null),
  HI: none("Hawaii", "Planned Community Associations (HRS ch. 421J)"),
  ID: none("Idaho", "Homeowner's Association Act (Idaho Code 55-3201 et seq.)"),
  IN: none("Indiana", "Homeowners Association Act (IC 32-25.5)"),
  IA: none("Iowa", null),
  KS: none("Kansas", "Uniform Common Interest Owners Bill of Rights Act (K.S.A. 58-4601 et seq.)"),
  KY: none("Kentucky", null),
  LA: none("Louisiana", "Louisiana Homeowners Association Act (La. R.S. 9:1141.1 et seq.)"),
  ME: none("Maine", null),
  MD: none("Maryland", "Maryland Homeowners Association Act (Md. Real Prop. Code Title 11B)"),
  MA: none("Massachusetts", null),
  MI: none("Michigan", null),
  MN: none("Minnesota", "Minnesota Common Interest Ownership Act (Minn. Stat. ch. 515B)"),
  MS: none("Mississippi", null),
  MO: none("Missouri", null),
  MT: none("Montana", null),
  NE: none("Nebraska", null),
  NH: none("New Hampshire", null),
  NJ: none("New Jersey", "Planned Real Estate Development Full Disclosure Act (N.J.S.A. 45:22A-21 et seq.)"),
  NM: none("New Mexico", "Homeowner Association Act (NMSA 47-16-1 et seq.)"),
  NY: none("New York", null),
  ND: none("North Dakota", null),
  OH: none("Ohio", "Ohio Planned Community Law (R.C. ch. 5312)"),
  OK: none("Oklahoma", null),
  OR: none("Oregon", "Oregon Planned Community Act (ORS 94.550 et seq.)"),
  RI: none("Rhode Island", null),
  SC: none("South Carolina", "South Carolina Homeowners Association Act (S.C. Code 27-30-110 et seq.)"),
  SD: none("South Dakota", null),
  TN: none("Tennessee", null),
  UT: none("Utah", "Community Association Act (Utah Code 57-8a)"),
  VT: none("Vermont", "Vermont Common Interest Ownership Act (27A V.S.A.)"),
  WV: none("West Virginia", "Uniform Common Interest Ownership Act (W. Va. Code ch. 36B)"),
  WI: none("Wisconsin", null),
  WY: none("Wyoming", null),
};


/** 正式程序：怎么表决、通过后谁签字、去哪登记。2026-12-07 对照法条原文。 */
const PROCEDURES: Record<string, string[]> = {
  "FL": [
    "The vote is taken at a members' meeting. Each owner must receive notice at least 14 days ahead, by mail, hand delivery, or email if the owner consented, and the notice must state the purpose (720.306(5)).",
    "Owners may vote in person or by a signed, dated proxy, unless the governing documents say otherwise (720.306(8)).",
    "The proposal must show the full text of the provision, with new words underlined and deleted words struck through (720.306(1)(e)).",
    "After it passes, the amendment is recorded in the county public records, and owners get a copy or a notice of adoption within 30 days (720.306(1)(e))."
  ],
  "CA": [
    "Amendments must be decided by secret ballot (Civ. Code 5100(a)). The association mails every owner a ballot, two envelopes and the full text of the amendment at least 30 days before the voting deadline. The owner signs the outer envelope, not the ballot (Civ. Code 5115).",
    "No one has to attend a meeting to vote. The inspector of elections opens and counts the ballots in public at a properly noticed meeting (Civ. Code 5120).",
    "After it passes, the designated officer (or the president) signs and acknowledges a certificate of approval, and the amendment is recorded in each county where the community lies (Civ. Code 4270)."
  ],
  "TX": [
    "The vote follows the declaration and bylaws, at a meeting or by written ballot. Owners must be allowed to vote by absentee or electronic ballot (Tex. Prop. Code 209.00592).",
    "After it passes, the amendment is filed in the county real property records (Tex. Prop. Code 202.006)."
  ],
  "AZ": [
    "The vote follows the declaration. Owners may vote by absentee ballot (A.R.S. 33-1812).",
    "After it passes, the amendment is recorded with the county recorder (A.R.S. 33-1817)."
  ],
  "NV": [
    "Owners approve by vote or by written agreement (NRS 116.2117(1)).",
    "After it passes, an officer prepares, signs, records and certifies the amendment. It takes effect only when recorded in the county (NRS 116.2117(3), (5))."
  ],
  "CO": [
    "Owners approve by vote or by written agreement (C.R.S. 38-33.3-217(1)).",
    "After it passes, an officer prepares, signs, records and certifies the amendment. It takes effect only when recorded, and a challenge must be filed within one year after recording (C.R.S. 38-33.3-217)."
  ],
  "NC": [
    "Owners approve by vote or by written agreement (N.C.G.S. 47F-2-117(a)).",
    "After it passes, an officer prepares, signs and records the amendment. It takes effect when recorded (N.C.G.S. 47F-2-117)."
  ],
  "VA": [
    "Owners approve by vote at a meeting, or by signed ballots or written consent where the declaration allows (Va. Code 55.1-1829).",
    "After it passes, the amendment is signed for the association and recorded with the circuit court clerk (Va. Code 55.1-1829)."
  ],
  "PA": [
    "Owners approve by vote or by written agreement (68 Pa.C.S. 5219(a)).",
    "After it passes, an officer prepares, signs, records and certifies the amendment. It takes effect only when recorded (68 Pa.C.S. 5219)."
  ],
  "WA": [
    "Owners approve by vote or by written agreement (RCW 64.90.285(1)).",
    "After it passes, the association prepares, signs and records the amendment. It takes effect only when recorded (RCW 64.90.285)."
  ],
  "GA": [
    "Owners approve by vote or by written agreement (O.C.G.A. 44-3-226).",
    "After it passes, the president signs the amendment, the secretary attests it, and it is recorded in the county (O.C.G.A. 44-3-226)."
  ],
  "IL": [
    "The vote follows the declaration and bylaws.",
    "After it passes, the amendment is recorded in the county (765 ILCS 160/1-20)."
  ]
};

export const STATE_CODES = Object.keys(STATES).sort();
export const stateName = (code: string) => STATES[code.toUpperCase()]?.name ?? code.toUpperCase();

export function lawFor(state: string): AmendmentLaw {
  const code = state.toUpperCase();
  const e = STATES[code];
  if (!e) return { ...none(code, null), state: code, reviewed: false, procedure: [] };
  return { ...e, state: code, reviewed: e.reviewed ?? false, procedure: PROCEDURES[code] ?? [] };
}

/** 邮件里写给董事会/发起人的本州规则摘要。 */
export function lawSummary(law: AmendmentLaw): string[] {
  if (!law.reviewed) {
    return [
      law.act
        ? `${law.name}: the main statute for community associations is ${law.act}. We have not verified its amendment and meeting thresholds, so follow the amendment, meeting and voting provisions of your own declaration and bylaws.`
        : `${law.name}: we did not find a general statute for homeowners' associations, so your declaration, bylaws and the state nonprofit corporation law control. Follow the amendment, meeting and voting provisions of your own documents.`,
    ];
  }
  const pct = (fr: Fraction) => (fr.num === 2 && fr.den === 3 ? "two-thirds" : fr.num * 2 === fr.den ? "more than half" : `${Math.round((fr.num / fr.den) * 100)} percent`);
  return [
    law.passCite ? `Amendment vote: ${law.passFraction ? pct(law.passFraction) + " of the voting interests" : "set by your declaration"} (${law.passCite}).` : "",
    law.specialCite && law.specialMeetingFraction ? `Owners holding ${pct(law.specialMeetingFraction)} of the votes can call a special meeting (${law.specialCite}).` : "",
    law.noticeDays ? `Meeting notice: at least ${law.noticeDays[0]} days${law.noticeDays[1] ? `, at most ${law.noticeDays[1]} days` : ""} ahead.` : "",
    ...law.notes,
    "Your declaration and bylaws may set different numbers within what the statute allows.",
  ].filter(Boolean);
}

const ceilFrac = (total: number, fr: Fraction) => Math.ceil((total * fr.num) / fr.den);

export type Thresholds = { total: number; specialMeeting: number | null; pass: number | null };

/** total = 社区全部投票权数（通常是房屋数）。没核对过的数字一律为 null。 */
export function thresholds(law: AmendmentLaw, total: number | null): Thresholds | null {
  if (!total || !Number.isInteger(total) || total < 1) return null;
  return {
    total,
    specialMeeting: law.specialMeetingFraction ? Math.max(1, ceilFrac(total, law.specialMeetingFraction)) : null,
    // 「过半数」是严格大于一半：20 户需要 11 户，不是 10 户。
    pass: law.passFraction
      ? law.passFraction.num * 2 === law.passFraction.den ? Math.floor(total / 2) + 1 : ceilFrac(total, law.passFraction)
      : null,
  };
}
