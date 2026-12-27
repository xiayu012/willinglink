// Georgia 的招：只有这张表里的才算“对着原文看过”（2026-12-27 对着法条库 fretgone.law_passage 里的条文看的）。
// null = 原文不支持这一招。note 写原文到底说到哪一步。
// 没读到原文所以不在表里（库里没有）：§9-3-29（起诉时效）、§16-5-94（保护令）、§50-18-71（政府记录）、§9-11-65（紧急禁令）、§43-51-6、州环保局网站。
// 同样不在表里：rows 没有为它读到对应条文的其它项。
import type { Read, StateRead } from "./index";

const POA = "https://www.hopb.co/georgia-property-owners-association-act-title-44-chapter-3-article-6";
const CONDO = "https://www.hopb.co/georgia-condominium-act-title-44-chapter-3-title-3";
const CORP = "https://www.hopb.co/georgia-nonprofit-corporation-code-title-14-chapter-3";
const SB406 = "https://gov.georgia.gov/document/2026-signed-legislation/sb-406/download";

const at = (cite: string, url: string, note: string): Read => ({ cite: `O.C.G.A. ${cite}`, url, note });

const feeNotice = at("§44-3-235(d)", POA, "Communities under the Georgia Property Owners' Association Act only. Before collecting or being awarded attorney fees the association must send notice by certified mail or statutory overnight delivery naming the fines or delinquent fees, give 30 days to pay, and itemize the fees claimed (except emergencies). It does not require a hearing, and it covers attorney fees only.");
const lateCap = at("§44-3-232(b); §44-3-109(b)", POA, "Property owners' association act and condominium act: a late charge, interest or collection costs only if the instrument provides. Late charge at most the greater of $10 or 10% of the installment; interest at most 10% a year. No grace period is stated.");
const finesLien = at("§44-3-232(a), (c), as amended by SB 406 (2026)", SB406, "Property owners' association act only. The lien still covers fines. From January 1, 2027 no fine or fee may be counted toward the minimum needed to foreclose (the lesser of $4,000 or 12 months of regular assessments, not less than $2,000). Until then the minimum is $2,000.");
const floor = at("§44-3-232(c); §44-3-109(c)", POA, "No foreclosure action unless the lien is at least $2,000, after 30 days' notice by certified mail; property owners' associations from January 1, 2027: the lesser of $4,000 or 12 months of assessments, not less than $2,000, without fines or fees, after 60 days' notice (SB 406). Neither section requires a board vote.");
const statement = at("§44-3-225(c), §44-3-232(d); §44-3-109(d)", POA, "When a buyer, owner or lender requests the statement in writing: a property owners' lot buyer is not liable for the seller's unpaid assessments beyond the amount it states, and it binds the association; a condominium statement binds the association too. No statement within five business days ends the lien as to the buyer or lender.");
const ruleGiven = at("§44-3-223; §44-3-76", POA, "Owners must comply with reasonable association rules that have been provided to them. These sections set no recording or filing requirement for rules.");
const mayFine = at("§44-3-223; §44-3-76", POA, "Property owners' association act and condominium act: the association may fine only if and to the extent the instrument provides.");
const amendRec = at("§44-3-93; §44-3-226", CONDO, "An amendment to the condominium instruments or to a property owners' association instrument takes effect only when recorded, or at a later date it specifies.");
const access = at("§44-3-76; §44-3-223", CONDO, "Condominium and property owners' association act: no suspension may deny an owner or occupant access to the unit or lot.");
const vote = at("§44-3-223", POA, "Property owners' association act only. Voting may be suspended for unpaid regular and special assessments if the instrument provides; fines do not affect voting rights, and unpaid fines cannot bar voting in board elections. It says nothing about running for the board.");
const courtMeeting = at("§14-3-703", CORP, "Nonprofit corporations. A member entitled to take part may ask the superior court to order the meeting if no annual meeting within six months after fiscal year end or 15 months after the last one (whichever is earlier), a regular meeting is 30 days overdue, or a valid special meeting demand gets no notice within 30 days. The court may set time, place and quorum. The text read does not make the association pay the member's costs.");
const conflict = at("§14-3-862", CORP, "Nonprofit corporations: a director's conflicting transaction is protected if, after disclosure, a majority (at least two) of the qualified directors who vote approve it.");
const dissent = at("§14-3-824(d)", CORP, "Nonprofit corporations: a director present when the board acts is deemed to assent unless they object at the start, have dissent or abstention entered in the minutes, or deliver written notice before adjournment or immediately after. The section does not itself say the director is personally liable.");
const fill = at("§14-3-811(a)", CORP, "Nonprofit corporations, unless articles or bylaws say otherwise: if the directors left are fewer than a quorum, a majority of them may fill the vacancy.");
const consent = at("§14-3-821", CORP, "Nonprofit corporations, unless articles or bylaws say otherwise: action without a meeting is taken by all members of the board.");
const inspectOrder = at("§14-3-1604, §14-3-1602", "https://georgiacommons.org/state/legislative/code/14-3-1604", "Nonprofit corporations. A member who gives written notice five business days ahead (some records need a proper purpose) and is refused may ask the superior court to order inspection; the court also orders the corporation to pay costs and attorney fees unless it refused in good faith.");
const entry = at("§44-3-105", CONDO, "Condominiums, except as the instruments provide: each owner must allow other owners, the association and their agents reasonably necessary access through the unit for their maintenance and repair duties.");
const repair = at("§44-3-105", CONDO, "Condominiums, except as the instruments provide: the association repairs common elements (not limited common elements); the owner repairs the unit and its limited common elements. No time limit is stated.");
const bid = at("§44-3-109(c); §44-3-232(c)", CONDO, "Unless the instrument prohibits it, the association may bid at the foreclosure sale and acquire the unit or lot.");
const enforce = at("§44-3-76; §44-3-223", CONDO, "Condominium and property owners' association act: aggrieved owners may, in a proper case, sue for damages or an injunction over violations. These sections give no fee award to the owner.");
const collection = at("§44-3-232(b)(3); §44-3-109(b)(3)", POA, "Only if the instrument provides: costs of collection, including court costs and reasonable attorney fees actually incurred, become part of the owner's debt and lien. Attorney fees in a property owners' association also need the §44-3-235(d) notice.");

const table: Record<string, Read | null> = {
  // 账务、罚款、留置权
  "late-notice-before-fees": feeNotice,
  "sweep:no-fees-before-hearing": feeNotice,
  "sweep:notice-before-collection": feeNotice,
  "late-fee-cap": lateCap,
  "c-18": lateCap,
  "sweep:board-late-fees": lateCap,
  "fines-only-lien": finesLien,
  "b-lien-for-fines-only": finesLien,
  "c-06": finesLien,
  "sweep:fines-cannot-foreclose": finesLien,
  "foreclosure-threshold": floor,
  "sweep:foreclosure-preconditions": floor,
  "certificate-blocks-old-debt": statement,
  "sweep:resale-certificate-binds": statement,
  "sweep:old-dues-lien-expired": at("§44-3-232(c); §44-3-109(c)", POA, "The assessment lien lapses four years after the installment came due (property owners' associations: six years from January 1, 2027, SB 406). This ends the lien; the sections do not say the debt itself is gone."),
  "b-bid-at-foreclosure": bid,
  "sweep:board-collection-costs": collection,
  "owners-vote-down-assessment": at("§44-3-80(g)", CONDO, "Condominium instruments recorded on or after July 1, 2015 only: a special assessment above one-sixth of the yearly assessment per fiscal year needs a majority of owners' approval (with statutory exceptions); a monthly fee increase above CPI inflation may be disapproved by a majority of the association vote."),
  "deductible-needs-basis": at("§44-3-94", CONDO, "Condominiums: the association may split a reasonable insurance deductible with affected owners only to the extent the instruments provide, at most $5,000 per owner per loss."),
  // 规矩、表决权、出入
  "rule-never-filed": ruleGiven,
  "sweep:unrecorded-rule": ruleGiven,
  "c-11": null, // 原文只要求规则“发给业主”，没有备案或登记要求
  "b-no-power-to-fine": mayFine,
  "sweep:no-fining-power": mayFine,
  "c-10": mayFine,
  "amendment-not-recorded": amendRec,
  "c-12": amendRec,
  "sweep:unrecorded-amendment": amendRec,
  "no-lockout-for-dues": access,
  "sweep:cannot-block-home-access": access,
  "sweep:board-suspend-amenities": at("§44-3-76; §44-3-223", CONDO, "If the instrument provides, the association may suspend voting and use of certain common areas; never access to the home. A property owners' association may suspend voting only for unpaid assessments."),
  "voting-right-kept": vote,
  "sweep:keep-right-to-run": vote,
  // 董事会、开会、记录
  "developer-must-hand-over": at("§44-3-101(a)", CONDO, "Condominiums: the declarant's right to appoint the board ends at the earliest of the time limit in the instruments, four-fifths of the interests conveyed (with no unexpired option to add property), seven years (expandable) or three years after recording, or surrender."),
  "director-conflict": conflict,
  "silence-counts-as-assent": dissent,
  "sweep:record-your-dissent": dissent,
  "director-calls-board-meeting": at("§14-3-820(b)", CORP, "Nonprofit corporations, unless articles or bylaws say otherwise: the board chair, the chief executive officer or at least 20% of directors in office may call a special board meeting."),
  "court-orders-meeting": courtMeeting,
  "b-court-orders-meeting": courtMeeting,
  "tell-owners-what-failure-costs": courtMeeting,
  "c-26": courtMeeting,
  "sweep:court-or-members-call-meeting": courtMeeting,
  "sweep:remaining-directors-fill-seats": fill,
  "c-35": consent,
  "sweep:directors-written-consent": consent,
  "sweep:remove-directors-by-vote": at("§14-3-808", CORP, "Nonprofit corporations, unless articles or bylaws say otherwise: members may remove directors they elected, with or without cause, only at a meeting called for that purpose with removal stated in the notice, and with enough votes to elect them."),
  "sweep:director-inspects-books": at("§14-3-1606", CORP, "Nonprofit corporations: a director may inspect books and records at any reasonable time as far as reasonably related to director duties; a refused director may get a court order."),
  "c-02": inspectOrder,
  "sweep:records-court-order": inspectOrder,
  "sweep:records-daily-penalty": null, // §14-3-1604 只给法院命令后的费用，没有按天或按次的罚款
  "b-suspended-association": at("§14-3-1421(c), §14-3-1422", CORP, "Nonprofit corporations: an administratively dissolved corporation continues to exist but may not carry on business except winding up; it may apply for reinstatement within five years."),
  "sweep:court-receiver": at("§14-3-1430, §14-3-1432", "https://georgiacommons.org/state/legislative/code/14-3-1432.md", "Only inside a court case to dissolve the corporation, which members bring (50 members or 5% of votes) on grounds such as illegal conduct, waste, harmful deadlock or two missed director elections: the court may then appoint a custodian or receiver."),
  "sweep:old-manager-must-hand-over": null, // §44-3-101(d) 说的是开发商期内的合同可以解除，没说旧物业要限期交回款项和记录
  // 漏水、维修、邻居
  "b-access-to-fix-leak": entry,
  "c-44": entry,
  "sweep:right-of-entry-for-leak": entry,
  "c-43": repair,
  "sweep:who-must-repair": repair,
  "sweep:restore-after-entry": at("§44-3-105", CONDO, "Condominiums: whoever takes access and damages the common elements or a unit (association or owner) is liable for prompt repair."),
  "sweep:insured-damage-repair": at("§44-3-94, §44-3-107", CONDO, "Condominiums, unless the instruments say otherwise: after covered casualty damage to a unit the association shall cause it to be restored (unless the owners vote not to). No deadline is stated."),
  "c-45": enforce,
  "sweep:enforce-it-yourself": enforce,
  // 联邦公平住房
  "sweep:disability-accommodation": { cite: "42 U.S.C. §3613(a)(1)(A)", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3613.htm", note: "An aggrieved person may sue in federal or state court within 2 years after the discriminatory housing practice occurs or ends." },
  "sweep:tenant-buyer-discrimination": { cite: "42 U.S.C. §3604", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3604.htm", note: "Unlawful to refuse to sell or rent, or otherwise make a dwelling unavailable, because of race, color, religion, sex, familial status or national origin." },
};

export default { state: "Georgia", table } satisfies StateRead;
