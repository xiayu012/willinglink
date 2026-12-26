// 各州"用法院强制力让 HOA 交出记录"的流程说明（首页浮层只做陈列，jimmy 2026-12-09）。
// 只写核对过原文的法条；没核对的州一律走"非营利公司法的法院强制查阅令"的通用说法，不编条文号。
// 调研记录：项目记忆 hoa-records-court-force.md、Claude Doc「50 州 + DC：用法院强制力逼 HOA 交出记录」。

export type CourtStep = { title: string; text: string };
export type CourtRoute = { headline: string; steps: CourtStep[] };

export const STATES = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware",
  "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky",
  "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi",
  "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey", "New Mexico",
  "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania",
  "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont",
  "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming",
] as const;

const writtenRequest = (law: string, wait: string): CourtStep => ({
  title: "Send a written request",
  text: `Ask your HOA in writing for the exact records you want, citing ${law}. Keep a copy and proof of the date it was delivered. ${wait}`,
});

const california: CourtRoute = {
  headline: "Small claims court can fine your HOA up to $500 for each written request it unreasonably denied, and a court subpoena can make it bring the records.",
  steps: [
    writtenRequest("California Civil Code §5205", "Each separate written request counts on its own later."),
    {
      title: "Wait 10 business days",
      text: "Records from this fiscal year are due within 10 business days. Records from the two prior fiscal years are due within 30 calendar days (Civil Code §5210).",
    },
    {
      title: "Send a final demand",
      text: "If the records don't come, send one short final notice: hand them over or you will file in small claims court. The court form asks whether you did this.",
    },
    {
      title: "File in small claims court (SC-100)",
      text: "Ask for up to $500 per denied written request plus costs (Civil Code §5235). No lawyer is needed. The filing fee is usually $30 to $75, and it can be waived with form FW-001. Serve the HOA and file proof of service (SC-104).",
    },
    {
      title: "Subpoena the records (SC-107)",
      text: "The clerk issues a small claims subpoena. List the records and serve it in person on whoever holds them, the HOA or its management company. Ignoring a court subpoena can be treated as contempt of court.",
    },
    {
      title: "Go to the hearing",
      text: "Bring your requests, proof of delivery, and a timeline. The judge decides whether the HOA was unreasonable and how much it pays.",
    },
  ],
};

const tier1: Partial<Record<(typeof STATES)[number], CourtRoute>> = {
  California: california,
  Texas: {
    headline: "A local justice court can order your HOA to release its records and pay your court costs and attorney's fees.",
    steps: [
      writtenRequest("Texas Property Code §209.005", "Texas requires certified mail to the address in the HOA's management certificate."),
      { title: "Wait for the deadline", text: "The HOA has 10 business days to respond, or up to 15 more if it sends written notice that it needs more time." },
      { title: "Send notice of intent to sue", text: "At least 10 business days before filing, send a written notice by certified mail that describes the records in detail." },
      { title: "Petition the justice court", text: "File in the justice court for the precinct where your home is. The judge can order the records released and award costs and attorney's fees, which you can deduct from future assessments." },
      { title: "Before any lawsuit", text: "Texas Rule 202 also lets a court order testimony or documents to investigate a possible claim before a lawsuit is filed." },
    ],
  },
  Utah: {
    headline: "A court can order your HOA to comply, award $1,000 or your actual damages, and hold a hearing within 30 days.",
    steps: [
      writtenRequest("Utah Code §57-8a-227", ""),
      { title: "Send a notice to fix it", text: "Deliver written notice listing what the HOA failed to provide, with a cure deadline at least 10 days out. Wait at least 10 days before filing." },
      { title: "File in court", text: "Ask for an order requiring compliance, $1,000 or actual damages (whichever is greater), copy costs, and attorney's fees. Core records such as minutes, budgets, and financial statements also add $25 per day from the 11th business day." },
      { title: "Ask for a fast hearing", text: "The court must hold a hearing within 30 days of your motion if it finds the HOA likely won't comply." },
    ],
  },
  Arizona: {
    headline: "A state administrative judge can order your HOA to comply and impose civil penalties. The order is enforceable through contempt of court.",
    steps: [
      writtenRequest("A.R.S. §33-1805 (or §33-1258 for condominiums)", "The HOA has 10 business days."),
      { title: "Petition the Department of Real Estate", text: "File an HOA dispute petition with the Arizona Department of Real Estate. It is heard by an administrative law judge." },
      { title: "Hearing and order", text: "The judge can order compliance, impose a civil penalty for each violation, and order your filing fee refunded if you win (A.R.S. §32-2199.02)." },
    ],
  },
  Florida: {
    headline: "Florida presumes willful refusal after 10 business days, and you can claim $50 a day for up to 10 days or your actual damages.",
    steps: [
      writtenRequest("Florida Statutes §720.303 (HOAs) or §718.111(12) (condominiums)", "Send it by certified mail, return receipt requested."),
      { title: "Wait 10 business days", text: "If the HOA doesn't provide access, willful noncompliance is presumed." },
      { title: "Go to court or arbitration", text: "Claim $50 a day for up to 10 days, or actual damages, in county court (small claims for most amounts). Condominium owners can also use the state's mandatory arbitration for records disputes (§718.1255)." },
      { title: "Subpoena the records", text: "Once a case is filed, the court can issue a subpoena for the records." },
    ],
  },
  Colorado: {
    headline: "From the 11th business day, your HOA owes $50 a day, up to $500 or your actual damages, whichever is greater.",
    steps: [
      writtenRequest("C.R.S. §38-33.3-317", "Send it by certified mail, return receipt requested, and pay any copy fees."),
      { title: "Wait 30 days", text: "If the HOA doesn't allow inspection within 30 calendar days, the daily penalty runs from the 11th business day." },
      { title: "File in small claims court", text: "Claim the penalty in county small claims court, and use a subpoena to require the records at trial." },
    ],
  },
  "New Mexico": {
    headline: "After 10 business days, willful refusal is presumed and you can claim $50 a day or your actual damages.",
    steps: [
      writtenRequest("N.M. Stat. §47-16-5", "The HOA has 10 business days."),
      { title: "File in court", text: "Claim the greater of actual damages or $50 per day from the 11th business day, and subpoena the records for trial." },
    ],
  },
  Illinois: {
    headline: "If your HOA doesn't respond in 30 days, that counts as a denial, and a court can make it pay your attorney's fees.",
    steps: [
      writtenRequest("765 ILCS 160/1-30 (or 765 ILCS 605/19 for condominiums)", "No answer within 30 days counts as a denial (for a condominium, 10 business days)."),
      { title: "File in court", text: "Ask the court to order the records produced. If you win, you can recover attorney's fees and costs." },
    ],
  },
  Nevada: {
    headline: "For financial statements, budgets, and reserve studies, your HOA owes $25 for every day it is late after 21 days.",
    steps: [
      writtenRequest("NRS §116.31175", "The HOA has 21 days for financial statements, budgets, and reserve studies."),
      { title: "Claim the penalty", text: "Claim $25 per day of delay in justice court small claims, and subpoena the records for trial." },
    ],
  },
};

// 核对过原文的非营利公司法"法院强制查阅令"条文（示范法 16.04 式）。
const verifiedCourtOrder: Partial<Record<(typeof STATES)[number], string>> = {
  "North Carolina": "N.C. Gen. Stat. §55A-16-04",
  Iowa: "Iowa Code §504.1604",
  Vermont: "11B V.S.A. §16.04",
  Washington: "RCW 24.03A.230",
};

function courtOrderRoute(state: (typeof STATES)[number]): CourtRoute {
  const cite = verifiedCourtOrder[state];
  return {
    headline: "If your HOA is a nonprofit corporation, a court can order it to open its records, and it usually pays your attorney's fees if it refused without a good reason.",
    steps: [
      writtenRequest("your state's HOA or condominium law and its nonprofit corporation law", "Give at least the written notice your state requires, often 5 business days."),
      {
        title: "Ask a court to order inspection",
        text: `${cite ? `Under ${cite}, the court can` : "Most states' nonprofit corporation laws let the court"} order inspection quickly, at the HOA's expense, and make the HOA pay your costs and attorney's fees unless it refused in good faith. This is filed in regular court, not small claims.`,
      },
      {
        title: "Use the fee risk as leverage",
        text: "Before filing, tell the HOA in writing which law you will rely on. Paying your attorney's fees is often what makes a board hand records over.",
      },
    ],
  };
}

export function courtRoute(state: string): CourtRoute | null {
  if (!(STATES as readonly string[]).includes(state)) return null;
  const s = state as (typeof STATES)[number];
  return tier1[s] ?? courtOrderRoute(s);
}

// 2026-12-11：不填也能发，信里不留空的「标签:」行；填了才写（格式仍是收信程序认的「标签: 值」）。
export function courtEmailBody(state: string, route: CourtRoute, v: Record<string, string> = {}) {
  const steps = route.steps.map((step, i) => `${i + 1}. ${step.title}: ${step.text}`).join("\n");
  const records = (v.records || "").split("\n").map((l) => l.replace(/^\s*[-*•]\s*/, "").trim()).filter(Boolean);
  const ask = [
    ...(records.length ? [state === "California" ? "Records I want (one per line):" : "Records I want:", ...records.map((r) => `- ${r}`)] : []),
    ...(v.hoa?.trim() ? [`HOA name: ${v.hoa.trim()}`] : []),
    ...(v.asked?.trim() ? [`Date I first asked the HOA in writing (if I already did): ${v.asked.trim()}`] : []),
  ].join("\n");
  return `Hello FretGone,\n\nI want my HOA to hand over its records. Please help me use the ${state} process below.${ask ? `\n\n${ask}` : ""}\n\n${state} process:\n${route.headline}\n${steps}`;
}
