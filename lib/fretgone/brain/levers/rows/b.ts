// 招：功能 e 到 n 里摘的（2026-12-27）。法条和网址直接取功能写信模块与全美扫描里的数据，不在这里另抄一份。
// read: true 只给模块注释或扫描记录写明读过原文的；没写明的一律 false。
import { CA_IDR } from "@/workers/gmail/fine-dispute.mjs";
import { FINE_RULES } from "@/workers/gmail/fine-dispute-states.mjs";
import { CAP_STATES } from "@/workers/gmail/fine-cap.mjs";
import { FINE_LIEN_STATES } from "@/workers/gmail/fine-lien.mjs";
import { LIMIT_STATES } from "@/workers/gmail/too-late.mjs";
import { ENFORCEMENT_STATES } from "@/workers/gmail/enforcement-standard.mjs";
import { POWER_STATES as FINING_POWER_STATES } from "@/workers/gmail/fining-power.mjs";
import { FIDELITY } from "@/workers/gmail/missing-money.mjs";
import { COVER_NOTICE } from "@/workers/gmail/insurance-lapse.mjs";
import { CERT_LAW } from "@/workers/gmail/insurance-certificate.mjs";
import { BID_LAW } from "@/workers/gmail/foreclosure-sale.mjs";
import { ACCESS_STATES, accessRule } from "@/workers/gmail/unit-access.mjs";
import { STANDING } from "@/workers/gmail/good-standing.mjs";
import { HARASSMENT_ORDERS } from "@/workers/gmail/harassment-order-states.mjs";
import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import fineHearing from "@/workers/gmail/law-sweeps/fine-hearing.mjs";
import hearingDays from "@/workers/gmail/law-sweeps/hearing-notice-days.mjs";
import fineCaps from "@/workers/gmail/law-sweeps/fine-caps.mjs";
import fineOnlyLien from "@/workers/gmail/law-sweeps/fine-only-lien.mjs";
import tooLate from "@/workers/gmail/law-sweeps/too-late-to-sue.mjs";
import arbitrary from "@/workers/gmail/law-sweeps/enforcement-standard.mjs";
import finingPower from "@/workers/gmail/law-sweeps/fining-power.mjs";
import evDeadline from "@/workers/gmail/law-sweeps/ev-charger-deadline.mjs";
import agenda from "@/workers/gmail/law-sweeps/agenda-petition.mjs";
import fidelity from "@/workers/gmail/law-sweeps/fidelity-cover.mjs";
import lapse from "@/workers/gmail/law-sweeps/insurance-lapse-notice.mjs";
import certificate from "@/workers/gmail/law-sweeps/insurance-certificate.mjs";
import bidAtSale from "@/workers/gmail/law-sweeps/association-bid-at-sale.mjs";
import goodStanding from "@/workers/gmail/law-sweeps/good-standing.mjs";
import harassment from "@/workers/gmail/law-sweeps/harassment-orders.mjs";
import meetingCourt from "@/workers/gmail/law-sweeps/meeting-court.mjs";
import noDirectors from "@/workers/gmail/law-sweeps/no-directors-left.mjs";
import { STATES, type Lever, type State } from "../types";

type Where = Record<string, { has?: string; url?: string }>;
type Holds = Extract<Lever["holds"], object>;
type Spot = NonNullable<Holds[State]>;

const where = (sweep: { where: unknown }) => sweep.where as Where;
const name = (s: string): State | null => {
  const full = s === "US Virgin Islands" ? "U.S. Virgin Islands" : s;
  return (STATES as readonly string[]).includes(full) ? (full as State) : null;
};
const holds = (states: Iterable<string>, spot: (s: string) => Spot | null): Holds => {
  const out: Holds = {};
  for (const s of states) {
    const key = name(s);
    const v = key && spot(s);
    if (key && v && v.cite) out[key] = v;
  }
  return out;
};

/** 扫描记录里的条号带中文括注：条号留下，适用范围换成英文备注。 */
const fromSweep = (sweep: { where: unknown }, s: string, read = true, note?: string): Spot | null => {
  const e = where(sweep)[s];
  if (!e?.has) return null;
  const scope = /老公寓法|Unit Property Act/.test(e.has) ? "older condominium act: confirm it covers this community"
    : /只管独栋/.test(e.has) ? "HOA / planned community only"
      : /（[^）]*公寓[^）]*）/.test(e.has) ? "partly or wholly condominium law: check it covers this kind of home" : "";
  const cite = e.has.replace(/（[^）]*）/g, "").replace(/独栋小区 /g, "").replace(/；公寓 /g, "; ").split(/[：，]/)[0].replace(/[；;]§718\.111.*$/, "").replace(/、/g, ", ").replace(/ 起$/, "").trim();
  const said = [note, scope].filter(Boolean).join("; ");
  return { cite, url: e.url ?? "", read, ...(said ? { note: said } : {}) };
};
const sweepHolds = (sweep: { where: unknown }, states: Iterable<string>, note?: string) => holds(states, (s) => fromSweep(sweep, s, true, note));
const both = (hoa?: string, condo?: string) => [hoa, condo && condo !== hoa ? `${condo} (condominiums)` : ""].filter(Boolean).join("; ");

// 罚款听证：这些州模块或扫描写明读过原文；其余是按统一法的条文号写的，没逐个读。
const HEARING_READ = new Set([
  "Arizona", "California", "Colorado", "Connecticut", "District of Columbia", "Florida", "Guam", "Hawaii", "Idaho", "Illinois", "Indiana", "Kansas",
  "Kentucky", "Louisiana", "Maine", "Maryland", "Michigan", "Minnesota", "Missouri", "Nebraska", "New Jersey", "New Mexico", "North Carolina",
  "Northern Mariana Islands", "Ohio", "Puerto Rico", "Tennessee", "Texas", "Utah", "Virginia", "Wisconsin",
]);
type Rule = { law?: string; none?: boolean };
const rules = FINE_RULES as Record<string, { hoa?: Rule; condo?: Rule }>;
const hearingHolds = holds(Object.keys(rules), (s) => {
  const { hoa, condo } = rules[s];
  const cite = both(hoa?.none ? "" : hoa?.law, condo?.none ? "" : condo?.law);
  return { cite, url: where(hearingDays)[s]?.has ? where(hearingDays)[s].url ?? "" : where(fineHearing)[s]?.url ?? "", read: HEARING_READ.has(s) };
});

const fidelityRows = FIDELITY as Record<string, { hoa?: string[]; condo?: string[] }>;
const certRows = CERT_LAW as Record<string, { cite: string; days?: number; cert?: boolean; condo?: boolean }>;
const lapseRows = COVER_NOTICE as Record<string, { cite: string; kind: string }>;
const orders = HARASSMENT_ORDERS as Record<string, { order: string; law: string }>;
const meetingRows = POWERS["hold-meeting"].states as Record<string, { cite: string }>;
const electionRows = POWERS["hold-election"].states as Record<string, { cite: string }>;

const CA_URL = "https://www.hopb.co/california-davis-stirling-common-interest-development-act";
const ca = (cite: string, read: boolean, url = CA_URL): Holds => ({ California: { cite, url, read } });

const rows = [
  {
    id: "b-fine-without-hearing",
    text: "The HOA fined an owner without a proper hearing. Ask for the hearing in writing and demand that nothing is collected until it is held, and that any fine already charged, its lien and attorney fees come off. In many states a hearing must be asked for within days (10 in Ohio, 30 in Texas and Utah), and missing that window lets the board charge without one.",
    kind: "silence", needs: ["state", "condo or HOA", "date the notice arrived", "whether a hearing was offered, held or refused"],
    holds: hearingHolds, how: "send", from: ["fine-dispute", "fine-hearing", "hearing-notice-days"],
  },
  {
    id: "b-follow-up-silent-board",
    text: "The board got the dispute letter and is silent. Send a follow-up on a set date and remind the owner the day before a hearing. Nothing happens automatically; this keeps the record and lets the other owners see it.",
    kind: "above", needs: ["whether the first letter was copied to us", "date it was sent"],
    holds: "anywhere", how: "send", from: ["fine-dispute"],
  },
  {
    id: "b-ca-meet-and-confer",
    text: "In California an owner can require the association to meet and confer about a dispute. The association may not refuse and may not charge for it.",
    kind: "silence", needs: ["that the home is in California", "what is disputed"],
    holds: ca(`Civil Code §5915${CA_IDR.includes("§5915(b)(2)") ? "(b)(2), (d)" : ""}`, true), how: "send", from: ["idr", "fine-dispute"],
  },
  {
    id: "b-ca-pay-under-protest",
    text: "When the association will not answer, a California owner can pay the disputed amount under protest and ask small claims court to order it back. No cooperation from the other side is needed.",
    kind: "around", needs: ["that the home is in California", "amount within the small claims limit", "proof of payment"],
    holds: ca("Civil Code §5658(a)", true), risk: "The money is out until a court orders it returned.", how: "self", from: ["fine-dispute"],
  },
  {
    id: "b-fine-over-legal-cap",
    text: "The fine is larger than state law allows. Ask the board to show in writing how the amount fits within the limit, or to correct it.",
    kind: "above", needs: ["state", "condo or HOA", "amount of each single fine", "whether it accrues daily"],
    holds: holds(CAP_STATES, (s) => fromSweep(fineCaps, s, true, s === "Minnesota" ? "takes effect 2027-01-01" : undefined)),
    risk: "The caps have exceptions (governing documents, health and safety, continuing violations), so do not say the fine is void.", how: "send", from: ["fine-dispute", "fine-caps"],
  },
  {
    id: "b-lien-for-fines-only",
    text: "A lien was recorded, or foreclosure threatened, over fines alone. State law there blocks the lien or the foreclosure, or forces it through a court.",
    kind: "silence", needs: ["state", "condo or HOA", "whether any unpaid assessments are mixed in", "date of the lien or letter"],
    holds: sweepHolds(fineOnlyLien, FINE_LIEN_STATES), risk: "Challenging a lien can draw a lawsuit.", how: "send", from: ["fine-dispute", "fine-only-lien"],
  },
  {
    id: "b-too-late-to-enforce",
    text: "The fence, shed or change has been there for years and the association only now wants it gone. A time limit on suing may have run, which is a defense if they sue.",
    kind: "above", needs: ["state", "date the thing was put up", "when the association knew"],
    holds: sweepHolds(tooLate, LIMIT_STATES, "when the clock starts differs by state"), risk: "Do not promise it is time barred; raising the defense usually needs a lawyer.", how: "send", from: ["fine-dispute", "too-late-to-sue"],
  },
  {
    id: "b-selective-enforcement",
    text: "Other homes do the same thing and are left alone. Cite the rule that the board may not enforce arbitrarily and ask how it treated the others.",
    kind: "above", needs: ["state", "condo or HOA", "which other homes and what they did"],
    holds: sweepHolds(arbitrary, ENFORCEMENT_STATES), how: "send", from: ["equal-enforcement", "enforcement-standard"],
  },
  {
    id: "b-no-power-to-fine",
    text: "Many homes are being fined and the recorded documents may never have given that power. Neighbors ask the board together to name the section, and to stop and refund if there is none.",
    kind: "above", needs: ["state", "condo or HOA", "what the declaration and bylaws say about fines", "how many homes were fined"],
    holds: sweepHolds(finingPower, FINING_POWER_STATES), how: "ask_people", from: ["fines-for-all", "fining-power"],
  },
  {
    id: "b-ev-deemed-approved",
    text: "An application to install an EV charger is sitting unanswered. If there is no written denial within 60 days it counts as approved, and the owner sends a confirmation saying so.",
    kind: "silence", needs: ["state", "condo or HOA", "who owns or is assigned the parking space", "date the application was delivered", "whether anything was denied in writing"],
    holds: sweepHolds(evDeadline, ["California", "Connecticut", "Illinois", "Maine", "Maryland", "Massachusetts", "New Jersey", "New York", "Washington"]),
    risk: "The reasonable installation conditions still apply after deemed approval.", how: "send", from: ["ev-charger"],
  },
  {
    id: "b-ev-may-not-prohibit",
    text: "The board simply says no to an EV charger. In these states it may not forbid it, or has to approve it within a set time; silence does not approve it by itself.",
    kind: "above", needs: ["state", "condo or HOA", "date of the request"],
    holds: {
      Oregon: fromSweep(evDeadline, "Oregon", true, "must approve within 60 days")!,
      Virginia: { cite: "Va. Code §55.1-1823.1; §55.1-1962.1 (condominiums)", url: where(evDeadline).Virginia?.url ?? "", read: true },
      Florida: { cite: "Fla. Stat. §718.113(8)", url: where(evDeadline).Florida?.url ?? "", read: true, note: "condominiums" },
    },
    how: "send", from: ["ev-charger"],
  },
  {
    id: "b-ca-ev-willful",
    text: "A California association deliberately blocks a charger. It can be liable for actual damages, a civil penalty up to $1,000 and attorney fees.",
    kind: "above", needs: ["that the home is in California", "written denial or record of the delay"],
    holds: ca("Civil Code §4745(j), (k)", true), risk: "Cost of a court case.", how: "send", from: ["ev-charger"],
  },
  {
    id: "b-fl-force-onto-agenda",
    text: "In Florida, owners holding 20% of the voting interests can petition, and the board must put the item, for example a large spend, on a meeting agenda within 60 days. The board does not have to do what they ask.",
    kind: "above", needs: ["that the home is in Florida", "condo or HOA", "total voting interests and signatures"],
    holds: sweepHolds(agenda, ["Florida"]), how: "ask_people", from: ["expense-discussion", "agenda-petition"],
  },
  {
    id: "b-records-deadline",
    text: "The association will not show contracts, books or records. A certified-mail request starts a legal deadline; in Florida and Illinois condominiums missing it carries money or attorney fees.",
    kind: "silence", needs: ["state", "condo or HOA", "which records", "date the certified letter was received"],
    holds: {
      Florida: { cite: "Fla. Stat. §720.303(5); §718.111(12) (condominiums)", url: "https://www.flsenate.gov/Laws/Statutes/2025/Chapter720/All", read: true, note: "10 business days (condo 10 working days); presumed willful; actual damages or $50 a day for up to 10 days, plus fees" },
      Illinois: { cite: "765 ILCS 605/19", url: "https://www.hopb.co/illinois-condominium-property-act-765-ilcs-605", read: true, note: "condominiums; 10 business days, then deemed denied; prevailing owner recovers attorney fees" },
      Texas: { cite: "Tex. Prop. Code §209.005", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", read: true, note: "HOAs, not condominiums; 10 business days" },
      Washington: { cite: "RCW 64.90.495", url: "https://app.leg.wa.gov/RCW/default.aspx?cite=64.90.495", read: true, note: "chapter 64.90 communities; access on 10 days notice, at most 21 days" },
      California: { cite: "Civil Code §5200", url: CA_URL, read: true, note: "which records an owner may inspect" },
      Massachusetts: { cite: "M.G.L. c. 183A §10(c)", url: "https://malegislature.gov/Laws/GeneralLaws/PartII/TitleI/Chapter183A/Section10", read: true, note: "condominiums; reasonable inspection" },
    },
    how: "send", from: ["management-company"],
  },
  {
    id: "b-management-renewal-window",
    text: "Owners want a different management company. Find the contract's end date and notice window first; miss it and the contract renews.",
    kind: "around", needs: ["contract end date", "notice period in the contract"],
    holds: "anywhere", how: "send", from: ["management-company"],
  },
  {
    id: "b-tell-fidelity-insurer",
    text: "A director sees association money apparently paying personal bills and gets no explanation. That director can notify the association's fidelity or crime insurer directly; waiting can miss the policy's notice deadline.",
    kind: "around", needs: ["whether the person is a director", "state", "number of homes", "date it was discovered", "the policy's notice deadline"],
    holds: holds(Object.keys(fidelityRows), (s) => {
      const { hoa, condo } = fidelityRows[s];
      return { cite: both(hoa?.[0], condo?.[0]), url: where(fidelity)[s]?.url ?? "", read: true, note: [!hoa ? "condominiums only" : "", hoa?.[1] ?? condo?.[1] ?? "", s === "Tennessee" ? "from 2027-01-01" : ""].filter(Boolean).join("; ") || undefined };
    }),
    risk: "Do not threaten a police report to get repayment.", how: "send", from: ["missing-money", "fidelity-cover"],
  },
  {
    id: "b-master-insurance-lapsed",
    text: "The building's master insurance lapsed or cannot be obtained and owners were never told, although the law requires notice. Ask for the dates and proof in writing, and if there is no answer tell the other owners and call a meeting together.",
    kind: "above", needs: ["state", "condo or HOA", "when the policy lapsed", "whether a loan or sale is affected"],
    holds: holds(Object.keys(lapseRows), (s) => ({ cite: lapseRows[s].cite, url: where(lapse)[s]?.url ?? "", read: true })),
    how: "send", from: ["insurance-request", "insurance-lapse-notice"],
  },
  {
    id: "b-certificate-from-insurer",
    text: "The board will not send proof of insurance. Write to the association's insurance agent or insurer directly, who must issue a certificate to an owner. Put the lender's deadline in the letter, because a lender can buy costly insurance and charge the owner.",
    kind: "around", needs: ["state", "condo or HOA", "name of the agent or insurer", "lender's deadline"],
    holds: holds(Object.keys(certRows), (s) => {
      const r = certRows[s];
      return { cite: r.cite, url: where(certificate)[s]?.url ?? "", read: true, note: [r.condo ? "condominiums" : "", r.cert ? "" : "the law gives notice of cancellation, not a certificate on request", r.days ? `cancellation notice ${r.days} days` : ""].filter(Boolean).join("; ") || undefined };
    }),
    how: "send", from: ["insurance-request", "insurance-certificate"],
  },
  {
    id: "b-receiver-keeps-control",
    text: "A court-appointed receiver keeps running the association and hides the books. Ask for the records and a handover plan, and show the court a board that is ready to take over; only the court can end it.",
    kind: "above", needs: ["the appointment order and case number", "who was elected", "insurance, signers and budget in place"],
    holds: "anywhere", risk: "Contacting the judge alone to argue the case backfires; write to the clerk and copy every party.", how: "send", from: ["end-receivership"],
  },
  {
    id: "b-court-orders-meeting",
    text: "The board has not held the annual meeting or election for a long time. A member can ask a court to order it, and the court can set the time and count whoever shows up as a quorum; in many states the association can be made to pay the costs.",
    kind: "above", needs: ["state", "date of the last meeting or election", "what the bylaws set", "whether the HOA is a nonprofit corporation"],
    holds: holds(new Set([...Object.keys(meetingRows), ...Object.keys(electionRows)]), (s) => {
      if (s === "Texas") return null;
      const nevada = s === "Nevada";
      const cite = meetingRows[s]?.cite ?? electionRows[s]?.cite;
      return { cite, url: where(meetingCourt)[s]?.url ?? "", read: !nevada };
    }),
    risk: "Court costs; in Oregon fees go to whoever wins.", how: "fill_form", from: ["hold-meeting", "hold-election", "meeting-court"],
  },
  {
    id: "b-tx-owners-run-election",
    text: "A Texas HOA board does not call the annual meeting. Demand it by certified mail; after 30 days three or more owners can form a committee and hold the board election themselves, without a court.",
    kind: "around", needs: ["that the home is in Texas", "date the certified letter was mailed", "at least three owners willing to serve"],
    holds: { Texas: { cite: "Tex. Prop. Code §209.014", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", read: false } },
    how: "ask_people", from: ["hold-meeting", "hold-election"],
  },
  {
    id: "b-ca-void-election",
    text: "A California association election broke the rules. Within one year a member can ask a court to void it, with up to $500 per violation and attorney fees.",
    kind: "above", needs: ["that the home is in California", "election date", "which rule was broken"],
    holds: ca("Civil Code §5145", false), risk: "Cost of a court case.", how: "send", from: ["hold-election"],
  },
  {
    id: "b-ct-force-audit",
    text: "Money seems to be missing. In Connecticut owners with 20% of the votes, backed by an independent CPA's opinion, can ask a court to order an audit.",
    kind: "above", needs: ["that the home is in Connecticut", "20% of the votes", "a CPA's signed opinion"],
    holds: { Connecticut: { cite: "Public Act 26-31", url: "", read: false, note: "from 2026-10-01" } },
    risk: "The petitioning owners pay for the audit.", how: "ask_people", from: ["hoa-audit"],
  },
  {
    id: "b-court-order-after-adr",
    text: "Letters and mediation failed and the association still does not do what it must. Prepare the file and ask a court for an order; in California the owner first serves a written request for dispute resolution and may sue if it is not accepted in 30 days.",
    kind: "above", needs: ["state", "the duty and where it comes from", "requests already sent and their dates"],
    holds: ca("Civil Code §§5930, 5935, 5950", false), risk: "Court costs and possible fee liability.", how: "send", from: ["injunctive-relief", "financial-obligations"],
  },
  {
    id: "b-access-to-fix-leak",
    text: "Water is coming from a neighbor's unit and nobody lets the plumber in. Condominium law in many states requires owners to allow access for repairs, in some states to other owners and in others only to the association.",
    kind: "above", needs: ["state", "whether it is a condominium", "when the leak was first noticed"],
    holds: holds(ACCESS_STATES as string[], (s) => {
      const r = accessRule(s) as { cite: string; url: string; owners?: boolean } | undefined;
      return r ? { cite: r.cite, url: r.url, read: true, note: r.owners ? "condominiums; owners must also let other owners in" : "condominiums; access for the association only" } : null;
    }),
    risk: "Access is only for repair; do not open or remove the neighbor's pipes yourself, and it does not decide who pays.", how: "send", from: ["neighbor-leak", "unit-access"],
  },
  {
    id: "b-go-to-insurers",
    text: "Something of the association's or a neighbor's fell on an owner's property and they deny it. Claim on the association's insurer or the owner's own insurer, who then recovers it including the deductible, tell the other owners, or use small claims.",
    kind: "around", needs: ["what was damaged", "photos and date", "own insurance"],
    holds: "anywhere", how: "self", from: ["fell-on-mine"],
  },
  {
    id: "b-suspended-association",
    text: "State records show the association's corporation as suspended or dissolved. Contracts, insurance claims and court filings in its name can be questioned, so owners ask the board to reinstate it and sign nothing new meanwhile.",
    kind: "above", needs: ["state", "status shown by the state and the date"],
    holds: holds(Object.keys(STANDING as Record<string, unknown>), (s) => {
      const e = where(goodStanding)[s];
      return e?.has ? { cite: e.has.split(/[（：，]/)[0].trim(), url: e.url ?? "", read: true } : null;
    }),
    risk: "Do not say past dues or everything done meanwhile is void.", how: "send", from: ["good-standing"],
  },
  {
    id: "b-bid-at-foreclosure",
    text: "A badly delinquent home is going to auction and nobody may bid enough. The board can authorize the association to bid and take the home instead of losing the debt.",
    kind: "around", needs: ["state", "auction date", "other debts on the home", "board authorization"],
    holds: sweepHolds(bidAtSale, Object.keys(BID_LAW as Record<string, string>)),
    risk: "The home may carry other debts or damage.", how: "vote", from: ["foreclosure-sale", "association-bid-at-sale"],
  },
  {
    id: "b-protective-order",
    text: "A neighbor or director threatens, follows or harasses someone, which the HOA cannot fix. Apply to the court for a protective order; police enforce it.",
    kind: "above", needs: ["state", "what was done and when", "evidence", "police report if any"],
    holds: holds(Object.keys(orders), (s) => ({ cite: orders[s].law || orders[s].order, url: where(harassment)[s]?.url ?? "", read: Boolean(orders[s].law) })),
    risk: "It can escalate the conflict, and the statement is sworn.", how: "fill_form", from: ["harassment-order", "harassment-orders"],
  },
  {
    id: "b-no-director-left",
    text: "Every director is gone and nobody calls meetings. Any member can call a special members' meeting to elect a board, with nobody's permission.",
    kind: "around", needs: ["state", "that no director is in office", "that the person is a member"],
    holds: sweepHolds(noDirectors, ["Arizona", "Delaware", "Kansas", "Michigan", "Oklahoma", "Pennsylvania"]),
    how: "ask_people", from: ["no-board-meeting", "no-directors-left"],
  },
] satisfies Lever[];

export default rows;
