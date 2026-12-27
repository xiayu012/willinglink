// Arizona 的招：只有这张表里的才算“对着原文看过”（2026-12-27 对着法条库 fretgone.law_passage 里的条文看的）。
// null = 原文不支持这一招。note 写原文到底说到哪一步。
// 没读到原文所以不在表里（库里没有或没读全）：§12-1809（保护令）、§32-2199.02（州法官能下什么命令）、§39-121.01（政府记录）、
// 民事诉讼规则 65 和 80、州环保局网站、A.A.C. R18-4-202、§33-1806.01（独栋出租费）、董事会书面同意与公开会议法的关系。
import type { Read, StateRead } from "./index";

const HOA = "https://www.hopb.co/arizona-planned-communities-act-ars-section-33-1801";
const CONDO = "https://www.hopb.co/arizona-condominium-act-33-1201";
const CORP = "https://www.hopb.co/arizona-nonprofit-corporation-act-title-10-chapters-24-40";
const MEET = "https://www.azleg.gov/ars/10/03703.htm";
const AGENCY = "https://www.azleg.gov/ars/32/02199-01.htm";

const at = (cite: string, url: string, note: string): Read => ({ cite: `A.R.S. ${cite}`, url, note });

const collectNotice = at("§33-1807(L); §33-1256(L)", HOA, "Planned community and condominium: at least 30 days before turning a delinquent account over to an attorney or an outside collection agency, the association must send the statutory notice by certified mail, in bold or capitals, with a contact person. These subsections do not themselves say that fees charged without it are void.");
const order = at("§33-1807(K); §33-1256(K)", HOA, "Planned community and condominium, unless the owner directs otherwise: payments go first to unpaid assessments, then their late charges, collection fees and court-awarded attorney fees, and only then to other fees, fines and interest.");
const lateCap = at("§33-1803(A); §33-1242(A)(11)", HOA, "Planned community: late only 15 or more days after due (longer if the documents say), late charge at most the greater of $15 or 10%, only after notice. Condominium: a late charge needs prior notice; the section read states no dollar cap.");
const noFineLien = at("§33-1807(B), §33-1802; §33-1256(B)", HOA, "Planned community and condominium: fines, fees, late charges and interest are not enforceable as a common expense lien. A lien for them exists only after a court judgment is recorded, it may not be foreclosed, and it takes effect only on a conveyance.");
const floor = at("§33-1807(A); §33-1256(A)", HOA, "Foreclosure only if assessments have been delinquent: planned community 18 months or $10,000, condominium one year or $1,200, whichever comes first. The board must make reasonable efforts to contact the owner and offer a payment plan first. No board vote is mentioned.");
const statement = at("§33-1807(J); §33-1256(J)", HOA, "The association must give a written statement of unpaid amounts within ten days of a request. It binds the association when a licensed escrow agency asked; failing to give it to the escrow agent in time ends the lien for unpaid assessments then due.");
const recorded = at("§33-1227(C)", CONDO, "Condominiums only: an amendment to the declaration is effective only on recording.");
const heard = at("§33-1803(B), (C)-(E); §33-1242(A)(11), (B)-(D)", HOA, "Money penalties need notice and an opportunity to be heard first. An owner may answer a violation notice by certified mail within 21 days; the association must reply within 10 business days, and unless the notice told how to contest, it may not enforce (including collecting attorney fees) during that exchange. These sections do not say that a fine without a hearing is automatically void.");
const directorsAt = at("§10-3824(E)", CORP, "Nonprofit corporations: a director present when the board acts is deemed to assent unless they object at the start, have dissent or abstention entered in the minutes, or deliver written notice before adjournment or by 5 p.m. the next business day. The section does not itself say the director is personally liable.");
const meeting = at("§10-3703", MEET, "Nonprofit corporations: a member may ask the superior court to order a meeting if no annual meeting within 15 months, a regular meeting is 40 days overdue, or a valid special meeting demand gets no notice within 30 days. The court may set time and place, and may order the corporation to pay the member's costs and attorney fees.");
const noDirectors = at("§10-3811(F)", CORP, "Nonprofit corporations: if there are no directors in office, any officer or any member may call a special meeting of members.");
const fill = at("§10-3811(A)", CORP, "Nonprofit corporations, unless articles or bylaws say otherwise: if the directors left are fewer than a quorum, a majority of them may fill the vacancy.");
const recall = at("§33-1813", HOA, "Planned communities only, not directors appointed by the declarant: on a petition of 25% or 100 votes, whichever is less (10% or 1,000 above 1,000 members), the board must hold the removal meeting within 30 days; if it does not, the directors are deemed removed at midnight of the 31st day.");
const elect = at("§33-1243(B), (G)", CONDO, "Condominiums: the board may not elect directors or set their terms of office; it may only fill vacancies for the unexpired term. These subsections set no deadline for holding an election.");
const budget = at("§33-1803(A); §33-1243(D)", HOA, "Planned community: a regular assessment more than 20% above last year's needs approval of a majority of members (lower limits in the documents apply). Condominium, unless the declaration lets the board adopt budgets: the budget stands unless a majority of all unit owners rejects it at the ratification meeting.");
const insurerCert = at("§33-1253(H)", CONDO, "Condominiums: the association's insurer must issue a certificate of insurance to a unit owner on written request, and must give 30 days' mailed notice before cancelling or not renewing.");
const entry = at("§33-1247(A)", CONDO, "Condominiums: on reasonable notice each owner must allow the association and other owners reasonably necessary access through the unit for maintenance and repair; whoever is responsible for damage is liable for prompt repair.");
const repair = at("§33-1247(A), §33-1253(I)", CONDO, "Condominiums, except as the declaration provides: the association repairs common elements, the owner the unit; insured portions that are damaged must be repaired or replaced promptly by the association.");
const solar = at("§33-1816; §33-1809(A); §33-1819", HOA, "Planned communities only. Solar devices may not be prohibited. Parking protection covers only qualifying public utility and public safety emergency vehicles, not ordinary work vehicles. After declarant control, where natural grass is allowed, artificial turf may not be prohibited (reasonable rules allowed).");
const vehicle = at("§33-1809(A)", "https://www.azleg.gov/ars/33/01809.htm", "Planned communities only: protects a vehicle the resident must have at home for a public utility or public safety emergency job, within the weight and marking conditions. It does not cover other work vehicles.");
const road = at("§33-1818", "https://www.azleg.gov/ars/33/01818.htm", "Planned communities only, after declarant control: no authority over government-owned roads if the declaration was recorded after 2014; older communities keep existing rules only if members voted by June 30, 2025 to keep them.");
const conflict = at("§33-1811; §33-1243(C); §10-3862", HOA, "Planned community and condominium: a director must declare in an open board meeting a paid matter that benefits them or close family, may still vote, and a contract made in breach of this is void.");

const table: Record<string, Read | null> = {
  // 账务、罚款、留置权
  "late-notice-before-fees": collectNotice,
  "sweep:notice-before-collection": collectNotice,
  "payment-order": order,
  "late-fee-cap": lateCap,
  "c-18": lateCap,
  "sweep:board-late-fees": lateCap,
  "fines-only-lien": noFineLien,
  "b-lien-for-fines-only": noFineLien,
  "c-06": noFineLien,
  "sweep:fines-cannot-foreclose": noFineLien,
  "foreclosure-threshold": floor,
  "sweep:foreclosure-preconditions": floor,
  "certificate-blocks-old-debt": statement,
  "sweep:resale-certificate-binds": statement,
  "sweep:old-dues-lien-expired": at("§33-1807(G); §33-1256(G)", HOA, "The assessment lien is extinguished unless enforcement is started within six years after the assessment became due. Other actions to recover the amount are not ruled out."),
  "sweep:board-collection-costs": at("§33-1802(2), §33-1807(K)", "https://www.azleg.gov/ars/33/01802.htm", "Planned communities: the common expense lien includes late charges the declaration authorizes, reasonable collection fees and costs, and attorney fees only if a court awards them."),
  "owners-vote-down-assessment": budget,
  "sweep:vote-down-budget": budget,
  "deductible-needs-basis": at("§33-1253(K)", CONDO, "Condominiums: the association must tell each owner every year in writing what the owner is responsible for on insurance deductibles and each amount. It does not itself bar charging an owner."),
  "c-41": at("§33-1260.01(D)", CONDO, "Condominiums: a fee of at most $25 for each new tenancy, none for a lease renewal; otherwise rental units may not be charged or fined differently from owner-occupied ones (recreation fees aside)."),
  // 听证
  "fine-needs-hearing": heard,
  "b-fine-without-hearing": heard,
  "c-09": heard,
  "sweep:demand-fine-hearing": heard,
  "sweep:no-fees-before-hearing": heard,
  "sweep:internal-dispute-process": heard,
  "sweep:hearing-notice-too-short": null, // 原文的 21 天是业主书面答复的期限，没有听证通知最少几天的规定
  // 规矩、停车、院子、出入
  "restriction-unenforceable": solar,
  "sweep:water-wise-yard-allowed": at("§33-1819", HOA, "Planned communities that allow natural grass, after declarant control: artificial turf may not be prohibited; reasonable rules are allowed. It does not cover drought-tolerant plants."),
  "c-15": vehicle,
  "sweep:work-vehicle-allowed": vehicle,
  "c-16": road,
  "sweep:public-street-not-theirs": road,
  "amendment-not-recorded": recorded,
  "c-12": recorded,
  "sweep:unrecorded-amendment": recorded,
  // 保险、漏水、维修
  "b-master-insurance-lapsed": at("§33-1253(C)", CONDO, "Condominiums: if the required insurance is not reasonably available, the association must promptly send all unit owners notice by hand or prepaid mail."),
  "b-certificate-from-insurer": insurerCert,
  "sweep:certificate-from-insurer": insurerCert,
  "b-access-to-fix-leak": entry,
  "c-44": entry,
  "sweep:right-of-entry-for-leak": entry,
  "sweep:restore-after-entry": entry,
  "c-43": repair,
  "sweep:who-must-repair": repair,
  "sweep:insured-damage-repair": repair,
  "sweep:old-manager-must-hand-over": null, // §33-1245 是解除开发商期内的合同，没说旧物业要限期交回款项和记录
  // 董事会、开会、选举
  "director-conflict": conflict,
  "sweep:director-conflict": conflict,
  "silence-counts-as-assent": directorsAt,
  "sweep:record-your-dissent": directorsAt,
  "director-calls-board-meeting": at("§10-3822(D)", CORP, "Nonprofit corporations, unless articles or bylaws say otherwise: the presiding officer, the president or 20% of directors in office may call a board meeting; special meetings need two days' notice."),
  "c-35": at("§10-3821", CORP, "Nonprofit corporations, unless articles or bylaws say otherwise: action without a meeting needs written consent signed by all directors."),
  "removal-petition-ignored": recall,
  "c-33": recall,
  "sweep:recall-deemed-done": recall,
  "sweep:remove-directors-by-vote": at("§33-1813; §33-1243(H)", HOA, "Planned community and condominium, not directors appointed by the declarant: eligible members may remove a director, with or without cause, by a majority of those voting at a meeting with a quorum."),
  "court-orders-meeting": meeting,
  "b-court-orders-meeting": meeting,
  "tell-owners-what-failure-costs": meeting,
  "c-26": meeting,
  "sweep:court-or-members-call-meeting": meeting,
  "expired-seats-election": elect,
  "sweep:overdue-election": elect,
  "developer-must-hand-over": at("§33-1243(E), (G)", CONDO, "Condominiums: declarant control ends no later than 90 days after 75% of the units that may be created are conveyed, or four years after all declarants stop offering units; owners then elect the board."),
  "b-no-director-left": noDirectors,
  "sweep:elect-when-no-directors": noDirectors,
  "sweep:remaining-directors-fill-seats": fill,
  "b-suspended-association": at("§10-11421(C), §10-11422", CORP, "Nonprofit corporations: an administratively dissolved corporation continues to exist but may not carry on activities except winding up; it may apply for reinstatement within six years (different rule for water and wastewater utilities)."),
  "sweep:complain-to-state-office": at("§32-2199.01", AGENCY, "An owner may petition the state real estate department, with a filing fee, for a hearing on violations of community documents or the condominium or planned community statutes, only for disputes with the association."),
  // 联邦公平住房
  "sweep:disability-accommodation": { cite: "42 U.S.C. §3613(a)(1)(A)", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3613.htm", note: "An aggrieved person may sue in federal or state court within 2 years after the discriminatory housing practice occurs or ends." },
  "sweep:tenant-buyer-discrimination": { cite: "42 U.S.C. §3604", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3604.htm", note: "Unlawful to refuse to sell or rent, or otherwise make a dwelling unavailable, because of race, color, religion, sex, familial status or national origin." },
};

export default { state: "Arizona", table } satisfies StateRead;
