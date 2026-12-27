// Missouri 的招：只有这张表里的才算“对着原文看过”（2026-12-27 对着法条库 fretgone.law_passage 里的条文看的）。
// null = 原文不支持这一招。note 写原文到底说到哪一步。库里没有原文的招不进表，清单见 /mnt/project-files/levers/missing-law.md。
import type { Read, StateRead } from "./index";

const CONDO = "https://revisor.mo.gov/main/ViewChapter.aspx?chapter=448";
const HOA = "https://revisor.mo.gov/main/ViewChapter.aspx?chapter=442";
const CORP = "https://www.hopb.co/missouri-nonprofit-corporation-act-title-xxiii-chapter-355";
const UCA = "https://www.hopb.co/missouri-uniform-condominium-act-title-xxix-section-448";

const at = (cite: string, note: string, url = CONDO): Read => ({ cite: `Mo. Rev. Stat. ${cite}`, url, note });

const late = at("§448.3-115(2)", "Condominiums: interest on a past-due common expense assessment may not exceed 18 percent a year. It does not cap flat late fees.");
const certificate = at("§448.4-109(3)", "Condominiums: a purchaser is not liable for an unpaid assessment or fee greater than the amount in the certificate the association prepared.");
const recorded = at("§448.2-117(3)", "Condominiums only: an amendment to the declaration is effective only upon recordation; a challenge to an adopted amendment must be brought within one year after recording.");
const hearing = at("§448.3-102(1)(11)", "Condominiums: reasonable fines only after notice and an opportunity to be heard.");
const meeting = at("§355.241", "Nonprofit corporations: a member may ask the circuit court to order a meeting if no annual meeting within the earlier of six months after fiscal year end or 15 months after the last one, a regular meeting is 40 days overdue, or a valid special meeting demand got no notice within 30 days.", CORP);
const calls = at("§355.386(3)", "Nonprofit corporations, unless articles or bylaws say otherwise: the presiding officer, the president or 20% of directors in office may call a board meeting; special meetings need two days' notice.", CORP);
const consent = at("§355.381", "Nonprofit corporations, unless articles or bylaws say otherwise: action without a meeting needs written consent signed by every director.", CORP);
const conflict = at("§355.416", "Nonprofit corporations: an interested director's transaction is not voidable if it was not unfair to the corporation or was approved after disclosure as the section provides.", CORP);
const elections = at("§448.3-103(2)", "Condominiums: the board may not elect its own members or set their terms; it may only fill vacancies for the unexpired term. The section read sets no remedy for an election that is not held.");
const remove = at("§448.3-103(7); §355.346", "Condominiums: owners may remove a board member by two thirds of those present and voting at a meeting with a quorum. Nonprofit corporations: members may remove a director they elected without cause.");
const developer = at("§448.3-103", "Condominiums: declarant control ends at the latest 60 days after 75% of units are conveyed (or two years after sales or development stop); by then owners elect a board of at least three, mostly unit owners. No 25% or 50% turnover step was found in the text read.", UCA);
const contract = at("§448.3-105", "Condominiums: management and other contracts made before the owner-elected board took office may be ended without penalty on at least 90 days' notice.");
const budget = at("§448.3-103(3)", "Condominiums: the budget is ratified unless a majority of all unit owners (or a larger vote in the declaration) reject it at the meeting, with or without a quorum.");
const repair = at("§448.3-107", "Condominiums, except as the declaration provides: the association repairs common elements, owners their units; owners must give the association and other owners access through their units, and whoever takes access is liable for prompt repair of damage.");
const enforce = at("§448.4-117", "Condominiums: anyone adversely affected by another's failure to follow the act, declaration or bylaws has a claim; the court may award attorney fees in an appropriate case.");
const cancel = at("§448.3-113(7)", "Condominiums: the insurer may not cancel or refuse to renew until 30 days after notice is mailed to the association, each unit owner and mortgagee holding a certificate.");

const table: Record<string, Read | null> = {
  "late-fee-cap": late,
  "c-18": late,
  "sweep:board-late-fees": late,
  "certificate-blocks-old-debt": certificate,
  "sweep:resale-certificate-binds": certificate,
  "restriction-unenforceable": at("§442.404(3)", "Solar only, homeowners associations (not condominiums): no covenant may prohibit solar panels on a rooftop the owner owns, controls and maintains; placement rules may not prevent, impair or restrict them or add cost or cut efficiency.", HOA),
  "amendment-not-recorded": recorded,
  "c-12": recorded,
  "sweep:unrecorded-amendment": recorded,
  "fine-needs-hearing": hearing,
  "b-fine-without-hearing": hearing,
  "c-09": hearing,
  "sweep:demand-fine-hearing": hearing,
  "director-conflict": conflict,
  "sweep:director-conflict": conflict,
  "director-calls-board-meeting": calls,
  "court-orders-meeting": meeting,
  "b-court-orders-meeting": meeting,
  "tell-owners-what-failure-costs": meeting,
  "c-26": meeting,
  "sweep:court-or-members-call-meeting": meeting,
  "c-35": consent,
  "sweep:directors-written-consent": consent,
  "expired-seats-election": elections,
  "sweep:overdue-election": elections,
  "sweep:remove-directors-by-vote": remove,
  "developer-must-hand-over": developer,
  "end-developer-contract": contract,
  "sweep:old-manager-must-hand-over": null, // §448.3-105 只讲终止开发商时期的合同，不讲交还钱和记录
  "owners-vote-down-assessment": budget,
  "sweep:vote-down-budget": budget,
  "b-master-insurance-lapsed": at("§448.3-113(3)", "Condominiums: if the required insurance is not reasonably available, the association must promptly notify all unit owners by hand or mail."),
  "b-certificate-from-insurer": cancel,
  "sweep:certificate-from-insurer": cancel,
  "sweep:insured-damage-repair": at("§448.3-113(8)", "Condominiums: insured damage must be repaired or replaced promptly by the association unless the condominium is terminated, repair would be illegal, or owners vote not to rebuild."),
  "b-access-to-fix-leak": repair,
  "c-43": repair,
  "c-44": repair,
  "sweep:right-of-entry-for-leak": repair,
  "sweep:who-must-repair": repair,
  "sweep:restore-after-entry": repair,
  "b-suspended-association": at("§355.716", "Nonprofit corporations: one that was administratively dissolved may apply to the secretary of state for reinstatement. The section read says nothing about contracts signed meanwhile.", CORP),
  "b-bid-at-foreclosure": at("§448.080(3)", "Older Condominium Property Act only, unless the declaration says otherwise: the board of managers may bid at the foreclosure sale and hold and convey the unit."),
  "c-45": enforce,
  "sweep:enforce-it-yourself": enforce,
  "sweep:old-dues-lien-expired": at("§448.3-116(5)", "Condominiums: the lien is extinguished unless enforcement proceedings start within three years after the full amount becomes due. This ends the lien, not necessarily the debt."),
  "sweep:board-collection-costs": at("§448.3-116(7)", "Condominiums: the association may recover costs and reasonable attorney fees of collecting delinquent assessments; a judgment includes them for the prevailing party."),
  "sweep:remaining-directors-fill-seats": at("§355.361(1)", "Nonprofit corporations, unless articles or bylaws say otherwise: if the directors left are fewer than a quorum, a majority of them may fill the vacancy.", CORP),
  // 联邦公平住房
  "sweep:disability-accommodation": { cite: "42 U.S.C. §3613(a)(1)(A)", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3613.htm", note: "An aggrieved person may sue in federal or state court within 2 years after the discriminatory housing practice occurs or ends." },
  "sweep:tenant-buyer-discrimination": { cite: "42 U.S.C. §3604", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3604.htm", note: "Unlawful to refuse to sell or rent, or otherwise make a dwelling unavailable, because of race, color, religion, sex, familial status or national origin." },
};

export default { state: "Missouri", table } satisfies StateRead;
