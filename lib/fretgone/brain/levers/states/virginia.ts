// Virginia 的招：只有这张表里的才算“对着原文看过”（2026-12-27 对着法条库 fretgone.law_passage 里的条文看的）。
// null = 原文不支持这一招。note 写原文到底说到哪一步。
// 没读到原文所以不在表里（库里没有）：§55.1-2313（过户证明的约束力）、§13.1-840（法院令开会）、§13.1-862/868/916（库里只有目录）、
// §19.2-152.10、§8.01-4.3、§8.01-624 起（禁令）、§2.2-3704、§54.1-2302、§58.1-3915（滞纳金数额）、行政法规、卫生部门网站。
// §54.1-2354.4 只要求协会有书面投诉程序，没有书面质询的答复期限，相关几招也不进表。
import type { Read, StateRead } from "./index";

const LIS = "https://law.lis.virginia.gov";
const HOA = `${LIS}/vacodefull/title55.1/chapter18/`;
const CONDO = `${LIS}/vacodefull/title55.1/chapter19/`;
const RECORDS = `${LIS}/vacodefull/title13.1/chapter10/article15/`;
const OMBUDS = `${LIS}/vacode/title54.1/chapter23.3/section54.1-2354.4/`;

const at = (cite: string, url: string, note: string): Read => ({ cite: `Va. Code ${cite}`, url, note });

const hearing = at("§55.1-1819(B)-(C); §55.1-1959(B)-(C)", HOA, "Property owners' associations and condominiums: before charging for a violation or suspending services there must be written notice and a chance to correct it; if not corrected, a hearing with the right to counsel, noticed by hand delivery or registered or certified mail at least 14 days ahead, and the result sent within 7 days. These sections do not themselves say that a charge made without it is void.");
const cure = at("§55.1-1819(C); §55.1-1959(C)", HOA, "Before any charge or suspension the owner must get written notice and a reasonable opportunity to correct the violation; a hearing follows only if it remains uncorrected.");
const cap = at("§55.1-1819(D); §55.1-1959(D)", HOA, "Violation charges may not exceed $50 for a single offense or $10 a day for a continuing one, and not for more than 90 days.");
const mayCharge = at("§55.1-1819(B); §55.1-1959(B)", HOA, "Charges for violations are allowed only to the extent the declaration or condominium instruments, or rules duly adopted under them, expressly provide.");
const access = at("§55.1-1819(B); §55.1-1959(B); §55.1-1825(C)", HOA, "Suspending association-provided services for assessments more than 60 days past due, only if expressly provided, may not preclude access to the lot or unit or endanger health, safety or property.");
const lateFee = at("§55.1-1824; §55.1-1964(H)", HOA, "Unless the documents or rules provide otherwise, a late fee may be imposed only after an assessment is 60 days unpaid, at most the penalty in §58.1-3915 (that amount was not read).");
const reverse = at("§55.1-1819(A); §55.1-1959(A)", HOA, "At a special meeting convened under the bylaws or instruments, a majority of the votes cast may repeal or amend a rule the board adopted. No ban on readopting it is stated.");
const amend = at("§55.1-1934(D); §55.1-1829(F)", CONDO, "An amendment approved by owners becomes effective when it is recorded with the officer's certification (condominium and property owners' association).");
const fidelity = at("§55.1-1827(B); §55.1-1963(B)", `${LIS}/vacodefull/title55.1/chapter18/article3/`, "An association collecting assessments must keep a fidelity bond or employee dishonesty policy against theft by officers, directors, employees and managing agents (the lesser of $1 million or reserves plus a quarter of yearly assessments, at least $10,000). The sections say nothing about who may notify the insurer.");
const records = at("§55.1-1815, §55.1-1915(A), §55.1-1828(A)", HOA, "A member in good standing may examine and copy association books and records for a proper purpose on written notice (5 business days with a manager, 10 if self-managed; condominium records under §55.1-1945), with listed exceptions. Failure to comply with the law is grounds for a lawsuit, and the prevailing party recovers attorney fees and costs.");
const enforce = at("§55.1-1828(A); §55.1-1915(A)", CONDO, "In a proper case aggrieved owners may sue to enforce the declaration or condominium instruments; the prevailing party recovers reasonable attorney fees and costs, so losing can mean paying the other side's.");
const entry = at("§55.1-1955(A)", CONDO, "Condominiums, except as the instruments provide: each owner must give other owners and the association reasonably necessary access through the unit for their upkeep duties; whoever causes damage is liable for prompt repair.");
const repair = at("§55.1-1955(A)", CONDO, "Condominiums, except as the instruments provide: the association repairs common elements, the owner the unit, but repairs needed because of a condition originating in or through the common elements are the association's. No start date is set.");
const ombuds = at("§54.1-2354.4", OMBUDS, "Each association must have written complaint procedures. Within 30 days of a final adverse decision the complainant may give notice to the Common Interest Community Ombudsman, on the prescribed form with a $25 fee; the director reviews whether the decision may conflict with the law.");
const protect = at("§19.2-152.9", `${LIS}/vacode/19.2-152.9/`, "A person subjected to an act of violence, force or threat may petition for a preliminary protective order, which can be issued without the other side present on good cause. Following or annoying someone without violence, force or threat is not covered by this text.");

const table: Record<string, Read | null> = {
  // 违规收费、听证
  "damage-charge-needs-hearing": hearing,
  "fine-needs-hearing": hearing,
  "b-fine-without-hearing": hearing,
  "c-09": hearing,
  "sweep:demand-fine-hearing": hearing,
  "sweep:no-charge-without-hearing": hearing,
  "sweep:hearing-notice-too-short": hearing,
  "c-08": cure,
  "sweep:cured-so-no-fine": cure,
  "b-fine-over-legal-cap": cap,
  "c-07": cap,
  "b-no-power-to-fine": mayCharge,
  "c-10": mayCharge,
  "sweep:no-fining-power": mayCharge,
  // 账务、留置权
  "late-fee-cap": lateFee,
  "c-18": lateFee,
  "sweep:board-late-fees": lateFee,
  "no-lockout-for-dues": access,
  "sweep:cannot-block-home-access": access,
  "sweep:board-suspend-amenities": access,
  "sweep:old-dues-lien-expired": at("§55.1-1833(B), (E); §55.1-1966(C)-(D)", HOA, "A lien is perfected only if filed within 12 months (property owners' association) or 90 days (condominium) after the assessment became due, and no foreclosure may start more than 120 months after filing. The debt may still be sued for."),
  "sweep:notice-before-collection": at("§55.1-1833(C)", HOA, "Property owners' associations: at least 10 days before filing a lien memorandum the owner must be sent written notice by certified mail. It is not a notice required before other collection."),
  "sweep:foreclosure-preconditions": at("§55.1-1833(I)-(J)", HOA, "Property owners' associations: foreclosure sale only if the perfected liens exceed $5,000 before fees and costs; a nonjudicial sale needs notice giving at least 60 days to pay. No board vote is mentioned in the text read."),
  "b-bid-at-foreclosure": at("§55.1-1833, §55.1-1966", HOA, "Unless the declaration or instruments provide otherwise, the association may bid to buy the lot or unit at a foreclosure sale."),
  "owners-vote-down-assessment": null, // §55.1-1825、§55.1-1964 的原文没有业主否决追加会费的规定
  "c-41": at("§55.1-1973(A); §55.1-1805", CONDO, "Condominiums, unless the instruments or law expressly authorize: no rental, application or processing fee above $50 during a lease, no other unauthorized rental fee and no deposit. Property owners' associations may not charge individual owners except for services, common area use or charges the declaration or law authorizes."),
  // 规矩、停车、记录
  "restriction-unenforceable": at("§55.1-1820.1", HOA, "Solar only: no association may prohibit solar collection devices unless the recorded declaration does; reasonable placement restrictions are allowed, but not ones that add 5% to cost or cut output by 10%. It says nothing about yards or work vehicles."),
  "owners-reverse-rule": reverse,
  "c-28": reverse,
  "amendment-not-recorded": amend,
  "c-12": amend,
  "sweep:unrecorded-amendment": amend,
  "b-ev-may-not-prohibit": at("§55.1-1823.1; §55.1-1962.1", `${LIS}/vacode/55.1-1823.1/`, "Unless the recorded documents provide otherwise, the association may not prohibit an owner's personal charger on the owner's property (condominium: unit or appurtenant parking space, unless not feasible for safety or engineering reasons); reasonable conditions allowed. No approval deadline is stated in the text read."),
  "c-02": records,
  "sweep:records-court-order": records,
  "sweep:towing-rules-check": at("§46.2-1231", `${LIS}/vacode/title46.2/chapter12/section46.2-1231/`, "Removing a trespassing vehicle requires signs at all entrances saying so, with a contact number (localities with their own ordinance under §46.2-1232 differ); the tow must be reported to police at once."),
  "c-45": enforce,
  "sweep:enforce-it-yourself": enforce,
  // 董事会、保险
  "developer-must-hand-over": at("§55.1-1943(A)-(B)", CONDO, "Condominiums: declarant control ends at the time limit in the instruments (initially at most 2 to 5 years, extendable by owner vote up to 15) or when three-fourths of the common element interests are conveyed, whichever comes first."),
  "end-developer-contract": at("§55.1-1943(C)", CONDO, "Condominiums: management and similar contracts made under declarant control run at most two years and may be terminated without penalty on 90 days' notice given within 60 days after declarant control ends. It does not address handing over records or money."),
  "sweep:director-conflict": null, // §55.1-2134 是住房合作社的规定，不管业主协会和公寓
  "sweep:court-receiver": null, // §54.1-2353 是给物业管理公司指定接管人，不是给协会
  "c-35": at("§13.1-865", `${LIS}/vacode/13.1-865/`, "Nonstock corporations: action without a meeting needs a consent signed and delivered by each director, unless the articles expressly allow fewer."),
  "sweep:director-inspects-books": at("§13.1-935.1", RECORDS, "Nonstock corporations: a director may inspect books and records at any reasonable time as far as reasonably related to director duties; the circuit court may order it after a refusal."),
  "b-tell-fidelity-insurer": fidelity,
  "sweep:fidelity-bond-claim": fidelity,
  "b-master-insurance-lapsed": at("§55.1-1963(C)", CONDO, "Condominiums: each unit owner must be promptly sent written notice when an insurance policy is obtained, changed or terminated."),
  // 漏水、维修、邻居、申诉
  "b-access-to-fix-leak": entry,
  "c-44": entry,
  "sweep:right-of-entry-for-leak": entry,
  "sweep:restore-after-entry": entry,
  "c-43": repair,
  "sweep:who-must-repair": repair,
  "b-protective-order": protect,
  "sweep:harassment-order": protect,
  "c-03": ombuds,
  "sweep:internal-dispute-process": ombuds,
  "sweep:complain-to-state-office": ombuds,
  // 联邦公平住房
  "sweep:disability-accommodation": { cite: "42 U.S.C. §3613(a)(1)(A)", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3613.htm", note: "An aggrieved person may sue in federal or state court within 2 years after the discriminatory housing practice occurs or ends." },
  "sweep:tenant-buyer-discrimination": { cite: "42 U.S.C. §3604", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3604.htm", note: "Unlawful to refuse to sell or rent, or otherwise make a dwelling unavailable, because of race, color, religion, sex, familial status or national origin." },
};

export default { state: "Virginia", table } satisfies StateRead;
