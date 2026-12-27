// 伊利诺伊的招：只有这张表里的才算“对着原文看过”（2026-12-27 对着法条库 fretgone.law_passage 里的条文看的）。
// rows/ 里标着伊利诺伊 read: true、但不在表里的，一律当没读过。null = 原文不支持这一招，伊利诺伊删掉。
// 公寓看 765 ILCS 605，独栋类小区看 765 ILCS 160；160/1-75 把一部分小社团整个免掉，note 里要带着。
// 库里没读到原文所以不在表里：735 ILCS 5（1-109、9-104.1、11-101）、740 ILCS 21、5 ILCS 140、415 ILCS 45、
// 68 Ill. Adm. Code 1445、州环保局网站；165/20、/35、/40 库里也没有，太阳能只认 165/30。
import type { Read, StateRead } from "./index";

const condo = "https://ilga.gov/Legislation/ILCS/Articles?ActID=2200&ChapterID=62";
const cicaa = "https://www.ilga.gov/legislation/ILCS/details?ActID=3273&ActName=Common+Interest+Community+Association+Act";
const nfp = "https://www.hopb.co/illinois-general-not-for-profit-corporation-act-of-1986-805-ilcs-105";
const ombuds = "https://www.hopb.co/illinois-condominium-and-common-interest-community-ombudsperson-act-765-ilcs-615";
const solar = "https://www.ilga.gov/legislation/ilcs/fulltext?DocName=076501650K30";
const ev = "https://www.ilga.gov/documents/legislation/ilcs/documents/076510850K30.htm";

// 160 的小社团豁免
const SMALL = " An incorporated homeowners association with 10 units or fewer, or annual budgeted assessments of $100,000 or less, is exempt from 765 ILCS 160 unless it elected to be covered (160/1-75).";

const fine: Read = { cite: "765 ILCS 160/1-30(g); 765 ILCS 605/18.4(l)", url: condo, note: "The board may fine only after notice and an opportunity to be heard. The statutes set no day limit to ask for the hearing and do not say collection stops or fees come off." + SMALL };
const records: Read = { cite: "765 ILCS 605/19(b); 765 ILCS 160/1-30(i)", url: condo, note: "Ask in writing and name the records. Condominium: not produced in 10 business days counts as denied, and a member who wins in court recovers attorney fees and costs. Homeowners association: no answer in 30 days counts as denied; fees if the failure was the board's." + SMALL };
const meeting: Read = { cite: "805 ILCS 105/107.05(b)", url: nfp, note: "Associations incorporated as Illinois not-for-profits: no annual meeting within the earlier of 6 months after the fiscal year or 15 months after the last one, and none noticed within 60 days of a written request to the president, lets any voting member ask the circuit court to order it. The section says nothing about quorum or who pays." };
const assessment: Read = { cite: "765 ILCS 160/1-45; 765 ILCS 605/18(a)(8)", url: condo, note: "If this year's regular and separate assessments exceed 115% of last year's, owners with 20% of the votes may petition within 14 days of the board's action (condominium: 21 days); a meeting follows within 30 days and the increase fails only if a majority of all votes rejects it. Emergencies and legally required spending are exempt." + SMALL };
const amendment: Read = { cite: "765 ILCS 605/17(a); 765 ILCS 160/1-20(a)", url: condo, note: "An amendment to the declaration or bylaws is not valid until it is recorded. Ask for the recording number." + SMALL };
const dissent: Read = { cite: "805 ILCS 105/108.65(b)", url: nfp, note: "Incorporated associations: a director present when the board acts is conclusively presumed to agree unless the dissent is in the minutes, filed with the meeting's secretary before adjournment, or sent to the secretary by registered or certified mail right after." };
const conflict: Read = { cite: "765 ILCS 605/18(a)(16); 765 ILCS 160/1-30(b); 805 ILCS 105/108.60", url: condo, note: "A contract with a board member, or a firm where they or close family hold 25% or more, needs notice to owners within 20 days of the decision; owners with 20% may petition for a vote on it (condominium: within 30 days; homeowners association: within 20). An undisclosed conflict also puts the burden of proving fairness on whoever defends the deal." };
const complaint: Read = { cite: "765 ILCS 615/35", url: ombuds, note: "Covered associations must have a written complaint policy and give a final written answer, marked \"final\", within 180 days of the complaint. Small associations exempt from 765 ILCS 160 need not. The Act does not require certified mail and costs the association no fees; it expires January 1, 2029." };
const vehicles: Read = { cite: "765 ILCS 160/1-73; 765 ILCS 605/18.14", url: cicaa, note: "Only from January 1, 2027, and only a marked law enforcement or firefighter vehicle assigned to that officer or firefighter, up to 12,000 pounds: it may not be banned as a commercial vehicle. Other work or utility vehicles are not covered." + SMALL };
const sun: Read = { cite: "765 ILCS 165/30", url: solar, note: "A solar application must be processed within 30 days (120 if no energy policy statement was adopted before it was filed). If not, give written notice and 10 business days to cure, then you may install and may not be fined for it." };
const charger: Read = { cite: "765 ILCS 1085/30", url: ev, note: "An EV charging application not denied in writing within 60 days of receipt is deemed approved, unless the delay comes from a reasonable request for more information. Installation still has to meet the Act's conditions." };
const entry: Read = { cite: "765 ILCS 605/18.4(j)", url: condo, note: "Condominiums: the association may enter a unit for maintenance or repair of common elements, or emergency repairs that prevent damage to them or other units. The right is the association's, not a neighbor's." };
const fidelity: Read = { cite: "765 ILCS 605/12(a)(3); 765 ILCS 160/1-55", url: condo, note: "Fidelity coverage is required for condominiums with 6 or more units and homeowners associations with 30 or more. Ask the board for the policy; the statute does not say a single director may file the loss, so read the policy for who may give notice and by when." };
const elections: Read = { cite: "765 ILCS 605/18(a); 765 ILCS 160/1-25(a), (d), (g)", url: condo, note: "Condominium: at least one third of board terms expire each year and no term exceeds 2 years. Homeowners association: elections at least every 24 months, terms up to 4 years; if none is held within 90 days after it was due, 20% of members may sue to compel it, with attorney fees if the board acted in bad faith (not where only a quorum was missing)." + SMALL };
const developer: Read = { cite: "765 ILCS 605/18.2(b); 765 ILCS 160/1-50(b)", url: condo, note: "The first owner-elected board must be elected within 60 days after the developer conveys 75% of the units, or 3 years after the declaration is recorded, whichever is earlier." + SMALL };
const resale: Read = { cite: "765 ILCS 605/22.1(b); 765 ILCS 160/1-35(d)", url: condo, note: "Ask in writing. Condominium: the resale information is due within 10 business days; homeowners association: within 30 days. A fee may be charged; neither section says a late certificate cannot be charged for." };

const table: Record<string, Read | null> = {
  // 太阳能、充电桩、车、沉默即批准
  "solar-no-answer": sun,
  "sweep:solar-approval-by-silence": sun,
  "b-ev-deemed-approved": charger,
  "sweep:ev-charger-deadline": charger,
  "sweep:approval-by-silence": { cite: "765 ILCS 1085/30; 765 ILCS 165/30", url: ev, note: "Only for EV chargers (not denied in writing within 60 days = approved) and solar (not processed in 30 days: after written notice and 10 business days, you may install). No general rule for other applications." },
  "restriction-unenforceable": vehicles,
  "c-15": vehicles,
  "sweep:work-vehicle-allowed": vehicles,
  // 文件、记录、过户
  "amendment-not-recorded": amendment,
  "c-12": amendment,
  "sweep:unrecorded-amendment": amendment,
  "b-records-deadline": records,
  "c-02": records,
  "sweep:records-court-order": records,
  "sweep:records-daily-penalty": null, // 605/19 和 160/1-30(i) 只给律师费，没有按天罚款
  "c-50": resale,
  "sweep:resale-certificate-binds": null, // 160/1-35(d)、605/22.1 只要求披露，没说证明书限制买家欠多少
  // 罚款、费用、预算
  "b-fine-without-hearing": fine,
  "c-09": fine,
  "sweep:demand-fine-hearing": fine,
  "owners-vote-down-assessment": assessment,
  "c-29": assessment,
  "deductible-needs-basis": { cite: "765 ILCS 605/12(c)", url: condo, note: "Condominiums: the board may pay the deductible as a common expense, assess it against owners who caused the damage or from whose unit it started (only after notice and a hearing), or require the affected owners to pay. Ask which it chose." },
  "sweep:board-collection-costs": { cite: "765 ILCS 605/9(g)(1)", url: condo, note: "Condominiums: unpaid assessments with interest, late charges, reasonable attorney fees and costs of collection are a lien on the unit." },
  "b-bid-at-foreclosure": { cite: "765 ILCS 605/9(i)", url: condo, note: "Condominiums: unless the declaration says otherwise, the board may bid at the foreclosure of its lien and acquire and hold the unit." },
  // 问话、投诉
  "certified-inquiry": complaint,
  "c-04": complaint,
  "sweep:certified-questions": complaint,
  "sweep:complain-to-state-office": { cite: "765 ILCS 615/35, 615/40", url: ombuds, note: "An owner who owes nothing outside the dispute, complained in writing under the association's policy and got an adverse \"final\" answer (or none in a reasonable time) may ask the state Ombudsperson for help, within 30 days of a final answer. Subject to appropriation; no managers, no pending court case; expires January 1, 2029." },
  // 董事、开会、选举、开发商
  "director-conflict": conflict,
  "sweep:director-conflict": conflict,
  "silence-counts-as-assent": dissent,
  "sweep:record-your-dissent": dissent,
  "director-calls-board-meeting": { cite: "765 ILCS 605/18(a)(19); 765 ILCS 160/1-40(b)(3)", url: condo, note: "A special board meeting may be called by the president or 25% of the board members." + SMALL },
  "c-35": { cite: "805 ILCS 105/108.45", url: nfp, note: "For directors of an incorporated association: acting without a meeting needs the written approval of all directors, so one director who does not sign blocks it." },
  "sweep:directors-written-consent": { cite: "805 ILCS 105/108.45", url: nfp, note: "Incorporated associations: unless the articles or bylaws forbid it, the board may act without a meeting only with written approval of all directors. Condominium and homeowners association board meetings must be open to owners (605/18(a)(9); 160/1-40(b)(5)), so check before relying on it." },
  "court-orders-meeting": meeting,
  "b-court-orders-meeting": meeting,
  "c-26": meeting,
  "sweep:court-or-members-call-meeting": { cite: "805 ILCS 105/107.05(b); 765 ILCS 160/1-40(b)(3)", url: nfp, note: "A court can order an overdue annual meeting of an incorporated association. In a homeowners association covered by 765 ILCS 160, 20% of the members may call a special members' meeting. Neither makes the association pay." },
  "tell-owners-what-failure-costs": { ...meeting, note: meeting.note + " Whatever a court case costs the association comes out of dues." },
  "expired-seats-election": elections,
  "sweep:overdue-election": elections,
  "sweep:remaining-directors-fill-seats": { cite: "765 ILCS 605/18(a)(13); 765 ILCS 160/1-25(e); 805 ILCS 105/108.30", url: condo, note: "Condominium and homeowners association: the remaining board members may fill a vacancy by a two-thirds vote, until the next annual meeting or until owners with 20% petition for a members' election. Other incorporated associations: the board may fill it unless the articles or bylaws say otherwise. None of these says a quorum is unnecessary." },
  "sweep:remove-directors-by-vote": { cite: "765 ILCS 160/1-35(c); 805 ILCS 105/108.35(c)", url: cicaa, note: "Members remove a director by two-thirds: in a homeowners association covered by 765 ILCS 160, two-thirds of the membership at a special meeting; in other incorporated associations with voting members, two-thirds of votes cast after notice naming the director." },
  "developer-must-hand-over": developer,
  "end-developer-contract": { cite: "765 ILCS 605/18.2(e)", url: condo, note: "Condominiums: a contract made before the first owner-elected board that runs more than 2 years past that election can be cancelled by a majority of votes cast by owners other than the developer, at a special meeting within 180 days of the election. It is an owners' vote, not a board decision, and sets no deadline to return records." },
  // 修理、保险、公司状态
  "b-access-to-fix-leak": entry,
  "c-44": entry,
  "sweep:right-of-entry-for-leak": entry,
  "sweep:who-must-repair": { cite: "765 ILCS 605/18.4(a)", url: condo, note: "Condominiums: the board must provide for the maintenance, repair and replacement of the common elements. What is a unit and what is common comes from the declaration and plat." },
  "sweep:insured-damage-repair": { cite: "765 ILCS 605/13", url: condo, note: "Condominiums: if the insurance proceeds are enough to rebuild, they must be applied to reconstruction. No deadline is set." },
  "b-tell-fidelity-insurer": fidelity,
  "sweep:fidelity-bond-claim": fidelity,
  "b-suspended-association": { cite: "805 ILCS 105/112.40(c), 112.45(d)", url: nfp, note: "An administratively dissolved corporation may not carry on affairs except to wind up. Reinstatement relates back and ratifies acts in between, so ask the board to reinstate now rather than treat past acts as void." },
  "sweep:court-receiver": null, // 库里的 605/14.5 只让市政府申请，不是业主因为协会瘫痪去要接管人
  // 联邦
  "sweep:disability-accommodation": { cite: "42 U.S.C. §3604(f)(3), §3613(a)(1)(A)", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3613.htm" },
  "sweep:tenant-buyer-discrimination": { cite: "42 U.S.C. §3604", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3604.htm", note: "Refusing to sell or rent because of race, color, religion, sex, familial status, national origin or disability is unlawful." },
};

export default { state: "Illinois", table } satisfies StateRead;
