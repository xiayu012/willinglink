// 华盛顿州的招：只有这张表里的才算“对着原文看过”（2026-12-27 对着法条库 fretgone.law_passage 里的条文看的）。
// rows/ 里标着华盛顿 read: true、但不在表里的，一律当没读过。null = 原文不支持这一招，华盛顿删掉。
// 最要紧的是哪部法管这个小区：64.90 管 2018-07-01 以后成立的（或自己选进来的）；更早的独栋类看 64.38、公寓看 64.34，
// 2028-01-01 起全部归 64.90。但 64.90.365 让开会(.445)、充电桩(.513)、预算(.525)这几条现在就管老小区。
// 库里没读到原文所以不在表里：5.50、7.105、23.95、42.56、70A.120、州卫生部门网页、CR 65。
import type { Read, StateRead } from "./index";

const uci = "https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true";
const condo = "https://app.leg.wa.gov/RCW/default.aspx?cite=64.34&full=true";
const hoa = "https://app.leg.wa.gov/RCW/default.aspx?cite=64.38&full=true";
const nfp = "https://app.leg.wa.gov/RCW/default.aspx?cite=24.03A&full=true";

const NEW = "Communities under RCW 64.90 (created from July 1, 2018, or opted in; all communities from 2028)";

const fine: Read = { cite: "RCW 64.90.405(2)(l); 64.38.020(11); 64.34.304(1)(k)", url: uci, note: "A fine needs notice and an opportunity to be heard first, and must follow a fine schedule adopted and given to owners (for older homeowners associations, unless the governing documents provide otherwise). The statutes set no day limit to ask for the hearing." };
const lateFee: Read = { cite: "RCW 64.90.485(21); 64.38.100(1); 64.34.364(17)", url: hoa, note: "Until the 15th day after a proper notice of delinquency, the only collection charges allowed are actual printing and mailing, an administrative fee up to $10, and one late fee up to $50 or 5% of the unpaid assessment, whichever is less. The limit is for that window only." };
const foreclosure: Read = { cite: "RCW 64.90.485(22); 64.38.100(2); 64.34.364(18)", url: uci, note: "No foreclosure unless the owner owes at least the greater of 3 months of assessments or $2,000 of assessments. Fines, late charges, interest, attorney fees and collection costs do not count toward it." };
const noticeFirst: Read = { cite: "RCW 64.90.485(21)-(22); 64.38.100(1)-(2); 64.34.364(17)-(18)", url: uci, note: "A first-class notice of delinquency in the statutory form is due within 30 days of the assessment going past due; a second notice and the other statutory conditions must be met before foreclosure." };
const certificate: Read = { cite: "RCW 64.90.640(3); 64.34.425(3)", url: uci, note: "A buyer is not liable for unpaid assessments or fees greater than the amount stated in the association's resale certificate (condominiums and communities under RCW 64.90; older condominiums only if the buyer had no actual knowledge). Older homeowners associations under RCW 64.38 have no such rule." };
const recorded: Read = { cite: "RCW 64.90.285(3); 64.34.264(3)", url: uci, note: "An amendment to the declaration takes effect only when recorded (communities under RCW 64.90 and condominiums under RCW 64.34). The older homeowners act, RCW 64.38, does not say this." };
const records: Read = { cite: "RCW 64.90.495; 64.38.045; 64.34.372", url: uci, note: NEW + ": records must be available on 10 days' notice, no later than 21 days without a court order. Older communities: records are the association's and must be reasonably available, with no day count. No daily penalty and no automatic fees." };
const inquiry: Read = { cite: "RCW 64.90.715; 64.38.185", url: uci, note: "For a written inquiry sent by certified mail, a community under RCW 64.90 or an older homeowners association must answer in a record within 30 days (extensions allowed, with notice). The statute sets no attorney-fee penalty for silence." };
const conflict: Read = { cite: "RCW 24.03A.615", url: nfp, note: "Nonprofit associations: a deal with a director is safe from challenge on that ground only if disclosed and approved by disinterested directors or the members, or shown to be fair." };
const dissent: Read = { cite: "RCW 64.90.445(2)(j); 24.03A.565(6)", url: uci, note: "A director present when the board acts is presumed to agree unless the dissent or abstention is lodged with the secretary before adjournment or sent in writing right after." };
const petition: Read = { cite: "RCW 64.90.445(1)(b)", url: uci, note: "Owners with 20% of the votes (or less if the documents say) may require a special owners' meeting; if the association does not send notice within 30 days, they may notify all owners themselves. Applies to older communities too." };
const court: Read = { cite: "RCW 24.03A.400", url: nfp, note: "Nonprofit associations: a court may order a meeting if no annual meeting was held within 18 months, or a proper member demand for a special meeting was ignored for 30 days, and may set the quorum. The section says nothing about who pays." };
const elections: Read = { cite: "RCW 64.90.445(1)(a); 64.38.025(2); 64.34.308(2)", url: uci, note: "An owners' meeting is required every year, and the board of an older community may not elect its own members (except to fill a vacancy) or set their terms. Expired terms do not remove anyone automatically." };
const developer: Read = { cite: "RCW 64.90.415", url: uci, note: NEW + ": owners elect at least 25% of the board within 60 days after 25% of units are sold, and developer control ends no later than 60 days after 75% are sold." };
const vote: Read = { cite: "RCW 64.90.525(1)", url: uci, note: "A budget the board adopts stands unless a majority of all votes (or more if the declaration says) rejects it at the ratification meeting, quorum or not; if rejected, the last ratified budget continues. Applies to older communities too." };
const assessment: Read = { cite: "RCW 64.90.525(1), (3)", url: uci, note: "Budgets and special assessments go to an owners' meeting and fail only if a majority of all votes rejects them (or more if the declaration says). Without proper notice they are not ratified. Applies to older communities too." };
const fidelity: Read = { cite: "RCW 64.90.470(1)(c)", url: uci, note: NEW + " must carry fidelity insurance to the extent reasonably available. The statute does not say a director may report a loss alone; read the policy for who may give notice and by when." };
const proof: Read = { cite: "RCW 64.90.470(7); 64.34.352(6)", url: uci, note: "The insurer must issue a certificate or memorandum of insurance to any unit owner who asks in writing (condominiums and communities under RCW 64.90)." };
const access: Read = { cite: "RCW 64.90.440(3); 64.34.328(1)", url: uci, note: "Condominiums and communities under RCW 64.90: after notice (none needed in an emergency under RCW 64.90), an owner must give the association and other owners access reasonably necessary for maintenance and repair, and whoever is responsible for damage from the entry must repair it." };
const solar: Read = { cite: "RCW 64.38.055; 64.38.057; 64.90.510(3); 64.90.512", url: uci, note: "Homeowners associations may not ban solar panels that meet the statutory standards, nor drought-resistant landscaping (reasonable placement and appearance rules allowed). The landscaping rule does not cover condominiums. Nothing here covers work vehicles." };
const charger: Read = { cite: "RCW 64.90.513", url: uci, note: "An EV charging station application not denied in writing within 60 days of receipt is deemed approved, unless the delay comes from a reasonable request for more information. Applies to older communities too." };
const duty: Read = { cite: "RCW 64.90.440(1); 64.34.328(1)", url: uci, note: "Unless the declaration says otherwise, the association maintains and repairs common elements and each owner their unit (condominiums and communities under RCW 64.90). No statutory start date." };
const voting: Read = { cite: "RCW 64.90.405(2)(x)", url: uci, note: NEW + ": the association may suspend rights or privileges for unpaid assessments but may not suspend the right to vote. The section does not speak about running for the board." };
const selective: Read = { cite: "RCW 64.90.405(7)-(9)", url: uci, note: NEW + ": the board may decide not to pursue a violation, but may not be arbitrary or capricious in taking enforcement action." };
const tenant: Read = { cite: "RCW 64.90.405(5)(b)", url: uci, note: NEW + ": a tenant may be fined only after notice to the tenant and the owner and an opportunity to be heard." };

const table: Record<string, Read | null> = {
  // 罚款、费用、留置权、预算
  "fine-needs-hearing": fine, "b-fine-without-hearing": fine, "c-09": fine, "sweep:demand-fine-hearing": fine,
  "c-42": tenant, "sweep:tenant-must-be-heard": tenant,
  "b-selective-enforcement": selective, "c-14": selective, "sweep:equal-enforcement": selective,
  "late-fee-cap": lateFee, "c-18": lateFee, "sweep:board-late-fees": lateFee,
  "fines-only-lien": foreclosure, "foreclosure-threshold": foreclosure, "b-lien-for-fines-only": foreclosure, "c-06": foreclosure, "sweep:fines-cannot-foreclose": foreclosure,
  "sweep:notice-before-collection": noticeFirst, "sweep:foreclosure-preconditions": noticeFirst,
  "sweep:old-dues-lien-expired": { cite: "RCW 64.90.485(9); 64.34.364(8)", url: uci, note: "The lien and the personal debt end unless collection is started within 6 years of coming due (communities under RCW 64.90) or 3 years (condominiums under RCW 64.34). RCW 64.38 has no such rule for older homeowners associations." },
  "sweep:board-collection-costs": { cite: "RCW 64.90.485(19); 64.34.364(14)", url: uci, note: "Condominiums and communities under RCW 64.90: the association may recover costs and reasonable attorney fees of collecting delinquent assessments, suit or not (not during the 15 days after the first notice)." },
  "damage-charge-needs-hearing": { cite: "RCW 64.90.480(6)-(7)", url: uci, note: NEW + ": before charging one owner for damage they caused, the association must give notice and an opportunity for a hearing." },
  "sweep:no-charge-without-hearing": { cite: "RCW 64.90.480(6)-(7)", url: uci, note: NEW + ": before charging one owner for damage they caused, the association must give notice and an opportunity for a hearing." },
  "deductible-needs-basis": { cite: "RCW 64.90.480(6)-(7)", url: uci, note: NEW + ": one unit can be charged the uninsured cost, including a deductible, for willful misconduct or gross negligence, breach of a stated maintenance standard, or ordinary negligence if the declaration says so, after notice and a hearing." },
  "owners-vote-down-assessment": assessment, "c-29": assessment, "sweep:vote-down-budget": vote,
  // 文件、记录、过户
  "certificate-blocks-old-debt": certificate, "sweep:resale-certificate-binds": certificate,
  "amendment-not-recorded": recorded, "c-12": recorded, "sweep:unrecorded-amendment": recorded,
  "b-records-deadline": records,
  "sweep:records-court-order": { cite: "RCW 64.90.495, 64.90.685; 64.34.455", url: uci, note: "An owner may sue to enforce the records rules; under RCW 64.90 or for condominiums the court may award reasonable attorney fees to the prevailing party, which can be either side." },
  "sweep:director-inspects-books": { cite: "RCW 24.03A.235", url: nfp, note: "A director of a nonprofit may inspect books and records for director duties; if refused, a court may order it at the corporation's expense." },
  "certified-inquiry": inquiry, "c-04": inquiry, "sweep:certified-questions": inquiry,
  "sweep:old-manager-must-hand-over": { cite: "RCW 64.90.495(9); 64.38.045(1)", url: uci, note: NEW + ": the former manager must deliver all original records when the relationship ends (electronic within 5 business days, paper within 10). Older homeowners associations: immediately on termination." },
  "end-developer-contract": { cite: "RCW 64.90.430", url: uci, note: NEW + ": within 2 years after the transition meeting, the association may end, without penalty on 90 days' notice, management and similar contracts made before the owner-elected board. Sets no deadline to return records." },
  // 太阳能、园艺、充电桩、车
  "restriction-unenforceable": solar,
  "sweep:water-wise-yard-allowed": { cite: "RCW 64.38.057; 64.90.512", url: uci, note: "Homeowners associations may not ban drought-resistant landscaping, pollinator habitat or wildfire-resistant landscaping; reasonable placement and appearance rules are allowed. Does not cover condominiums." },
  "b-ev-deemed-approved": charger, "sweep:ev-charger-deadline": charger,
  "sweep:approval-by-silence": { ...charger, note: "Only for EV charging stations: not denied in writing within 60 days means approved. No general rule for other applications." },
  "sweep:towing-rules-check": null, // 46.55.070(2)：立牌子的要求不适用于住宅地产
  "c-41": null, // 64.90.510 没有限制协会收租房费或押金的规定
  "c-46": null, // 64.90.510 没有限制协会指定供应商或商品的规定
  "sweep:inside-your-home": { cite: "RCW 64.90.510(10)", url: uci, note: NEW + ": rules on behavior or occupancy inside homes are allowed only to carry out the declaration, to stop conduct that violates it or harms others, or for lender leasing standards. Nothing about which company you must use." },
  // 董事、开会、选举、开发商
  "director-conflict": conflict, "sweep:director-conflict": conflict,
  "silence-counts-as-assent": dissent, "sweep:record-your-dissent": dissent,
  "director-calls-board-meeting": { cite: "RCW 24.03A.555(3)", url: nfp, note: "Nonprofit associations: unless the articles or bylaws say otherwise, the president, secretary or 20% of directors may call a board meeting; special meetings need at least 48 hours' notice." },
  "owners-notice-own-meeting": petition, "c-27": petition, "sweep:call-meeting-yourselves": petition,
  "court-orders-meeting": court, "b-court-orders-meeting": court, "c-26": court,
  "sweep:court-or-members-call-meeting": { cite: "RCW 64.90.445(1)(b); 24.03A.400", url: nfp, note: "Owners with 20% may require a special meeting and send the notice themselves after 30 days; for nonprofit associations a court may order an overdue meeting. Neither makes the association pay." },
  "tell-owners-what-failure-costs": { ...court, note: court.note + " Whatever a court case costs the association comes out of dues." },
  "expired-seats-election": elections, "sweep:overdue-election": elections,
  "sweep:remaining-directors-fill-seats": { cite: "RCW 24.03A.535(1)", url: nfp, note: "Nonprofit associations: unless the articles or bylaws say otherwise, a majority of the remaining directors may fill a vacancy even if they are less than a quorum." },
  "sweep:remove-directors-by-vote": { cite: "RCW 64.90.520; 64.38.025(5); 64.34.308(8)", url: uci, note: "Owners may remove a director at a meeting with quorum: older homeowners associations by a majority of votes present; older condominiums by two-thirds of the voting power present; under RCW 64.90 by the lesser of a majority of all votes or two-thirds of votes cast, with removal named in the notice." },
  "c-35": { cite: "RCW 64.90.445(2)(i)", url: uci, note: "For directors: before the transition meeting a written decision needs all members; after it, unanimous written consent is allowed only for ministerial matters, matters owners must ratify, or to carry out what a meeting already decided. An unsigned form is not consent." },
  "sweep:directors-written-consent": { cite: "RCW 64.90.445(2)(i)", url: uci, note: "All directors must consent in a record. After the transition meeting this works only for ministerial matters, matters owners must ratify, or to carry out what a meeting already decided." },
  "sweep:void-improper-board-action": { cite: "RCW 64.90.445(2)(l)", url: uci, note: "A board action that breaks the meeting rules stays valid unless a court sets it aside, and the case must be brought within 90 days after the minutes are approved or the record is sent to owners." },
  "developer-must-hand-over": developer,
  "sweep:court-receiver": { cite: "RCW 24.03A.940", url: nfp, note: "Only inside a court case to dissolve a nonprofit association may the court appoint a receiver to manage or wind up its affairs." },
  // 投票、停权
  "no-lockout-for-dues": { cite: "RCW 64.90.405(2)(x)", url: uci, note: NEW + ": a suspension for unpaid assessments may not deny access to the unit or common areas needed to reach it, suspend voting, or cut services that would endanger health, safety or property." },
  "sweep:cannot-block-home-access": { cite: "RCW 64.90.405(2)(x)", url: uci, note: NEW + ": a suspension for unpaid assessments may not deny access to the unit or common areas needed to reach it." },
  "voting-right-kept": voting, "sweep:keep-right-to-run": voting,
  "sweep:board-suspend-amenities": { cite: "RCW 64.90.405(2)(x)", url: uci, note: NEW + ": rights or privileges may be suspended for unpaid assessments until one business day after full payment; never access to the home, voting, or essential services." },
  // 修理、保险
  "b-access-to-fix-leak": access, "c-44": access, "sweep:right-of-entry-for-leak": access, "sweep:restore-after-entry": access,
  "sweep:who-must-repair": duty, "c-43": duty,
  "sweep:insured-damage-repair": { cite: "RCW 64.90.470(8); 64.34.352(7)", url: uci, note: "Damaged property the association must insure has to be repaired or replaced promptly, unless the community is terminated, repair would be illegal, or 80% of owners (with those not rebuilding) vote not to." },
  "b-tell-fidelity-insurer": fidelity, "sweep:fidelity-bond-claim": fidelity,
  "b-master-insurance-lapsed": { cite: "RCW 64.90.470(3); 64.34.352(2)", url: uci, note: "If the required insurance is not reasonably available (older condominiums: also if modified, cancelled or not renewed), the association must promptly give notice to all unit owners." },
  "b-certificate-from-insurer": proof, "sweep:certificate-from-insurer": proof,
  "b-bid-at-foreclosure": { cite: "RCW 64.90.485", url: uci, note: NEW + ": the association may buy the unit at its foreclosure sale and hold, lease or convey it." },
  "c-45": { cite: "RCW 64.34.455; 64.90.685", url: condo, note: "Condominiums and communities under RCW 64.90: a person harmed by a violation of the act or governing documents may sue; the court may award reasonable attorney fees to the prevailing party, so losing can be costly." },
  "sweep:enforce-it-yourself": { cite: "RCW 64.34.455; 64.90.685", url: condo, note: "Condominiums and communities under RCW 64.90: a person harmed by a violation of the act or governing documents may sue; the court may award reasonable attorney fees to the prevailing party, so losing can be costly." },
  // 联邦
  "sweep:disability-accommodation": { cite: "42 U.S.C. §3604(f)(3), §3613(a)(1)(A)", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3613.htm" },
  "sweep:tenant-buyer-discrimination": { cite: "42 U.S.C. §3604", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3604.htm", note: "Refusing to sell or rent because of race, color, religion, sex, familial status, national origin or disability is unlawful." },
};

export default { state: "Washington", table } satisfies StateRead;
