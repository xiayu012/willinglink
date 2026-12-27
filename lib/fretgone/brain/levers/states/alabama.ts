// Alabama 的招：只有这张表里的才算“对着原文看过”（2026-12-27 对着法条库 fretgone.law_passage 里的条文看的）。
// null = 原文不支持这一招。note 写原文到底说到哪一步。库里没有原文的招不进表，清单见 /mnt/project-files/levers/missing-law.md。
import type { Read, StateRead } from "./index";

const UCA = "https://www.hopb.co/alabama-uniform-condominium-act-of-1991-chapter-8a";
const HOA = "https://www.hopb.co/alabama-alabama-homeowners-association-act-chapter-20";
const OLD = "https://www.hopb.co/alabama-condominium-ownership-act-chapter-8";
const CORP = "https://www.hopb.co/alabama-nonprofit-corporation-law-title-10a-chapter-3";

const at = (cite: string, note: string, url = UCA): Read => ({ cite: `Ala. Code ${cite}`, url, note });
const SCOPE = "Homeowners associations under the 2015 Act (declarations recorded from January 1, 2016, and some older associations)";

const damage = at("§35-8A-315(e)", "Condominiums: a common expense caused by an owner's or their guest's misconduct may be charged to that unit only after notice and an opportunity to be heard.");
const fine = at("§35-20-11(a)(2); §35-8A-302(a)(11)", `${SCOPE} and condominiums: a fine only after an opportunity to be heard (in an HOA also to be represented by counsel).`, HOA);
const lockout = at("§35-20-11(a)(1)", `${SCOPE}: facilities and services may be suspended for unpaid assessments only if the documents allow and access to the member's lot is not denied.`, HOA);
const tenant = at("§35-20-11(b)(2)", `${SCOPE}: a penalty may be assessed directly against a tenant only after notice to the tenant and member and an opportunity to be heard.`, HOA);
const certificate = at("§35-8A-409(c)", "Condominiums: a purchaser who receives the association's certificate is not liable after closing for unpaid assessments or fees above the amount in it.");
const recorded = at("§35-8A-217(c)", "Condominiums only: an amendment to the declaration is effective only upon recordation.");
const interest = at("§35-8A-315(b)", "Condominiums: interest on a past-due common expense assessment may not exceed 18 percent a year. It does not cap flat late fees.");
const elections = at("§35-8A-303(b), (f)", "Condominiums: the board may not elect its own members or set their terms, only fill vacancies; owners elect the board when declarant control ends. No remedy for a missed election is stated there.");
const bar = at("§35-8A-307(a)", "Condominiums, except as the declaration provides: the association repairs common elements, owners their units; owners must give the association and other owners access through their units, and whoever takes access is liable for prompt repair of damage.");
const cancel = at("§35-8A-313(g)", "Condominiums: the insurer may not cancel or refuse to renew until 30 days after notice is mailed to the association, each unit owner and mortgagee holding a certificate.");
const rebuild = at("§35-8A-313(h)", "Condominiums: insured damage must be repaired or replaced promptly by the association unless the condominium is terminated, repair would be illegal, or owners vote not to rebuild; costs above insurance, including deductibles, are a common expense.");
const enforce = at("§35-8A-414", "Condominiums: anyone adversely affected by a failure to follow the act, declaration or bylaws may claim damages or equitable relief; the court may award attorney fees to either side, so losing can cost.");

const table: Record<string, Read | null> = {
  "damage-charge-needs-hearing": damage,
  "sweep:no-charge-without-hearing": damage,
  "late-fee-cap": interest,
  "c-18": interest,
  "sweep:board-late-fees": interest,
  "certificate-blocks-old-debt": certificate,
  "sweep:resale-certificate-binds": certificate,
  "amendment-not-recorded": recorded,
  "c-12": recorded,
  "sweep:unrecorded-amendment": recorded,
  "fine-needs-hearing": fine,
  "b-fine-without-hearing": fine,
  "c-09": fine,
  "sweep:demand-fine-hearing": fine,
  "no-lockout-for-dues": lockout,
  "sweep:cannot-block-home-access": lockout,
  "sweep:board-suspend-amenities": lockout,
  "c-42": tenant,
  "sweep:tenant-must-be-heard": tenant,
  "expired-seats-election": elections,
  "sweep:overdue-election": elections,
  "developer-must-hand-over": at("§35-8A-303(d), (e)", "Condominiums: owners other than the declarant elect at least 25% of the board within 90 days after 25% of units are conveyed and at least one third within 90 days after 50%; declarant control ends at the latest 60 days after 75% are conveyed."),
  "end-developer-contract": at("§35-8A-305", "Condominiums: management and other declarant-era contracts may be ended without penalty, during the current term, after the owner-elected board takes office, on at least 90 days' notice."),
  "sweep:old-manager-must-hand-over": null, // §35-8A-305 只讲终止开发商时期的合同，不讲交还钱和记录
  "owners-vote-down-assessment": at("§35-8A-303(c)", "Condominiums: the budget is ratified unless a majority of all unit owners present in person or by proxy (or a larger vote in the declaration) reject it at the meeting."),
  "sweep:vote-down-budget": at("§35-8A-303(c)", "Condominiums: the budget is ratified unless a majority of all unit owners present in person or by proxy (or a larger vote in the declaration) reject it at the meeting."),
  "deductible-needs-basis": rebuild,
  "sweep:insured-damage-repair": rebuild,
  "b-master-insurance-lapsed": at("§35-8A-313(c)", "Condominiums: if the required insurance is not reasonably available, the association must promptly notify all unit owners by hand or mail."),
  "b-certificate-from-insurer": cancel,
  "sweep:certificate-from-insurer": cancel,
  "b-access-to-fix-leak": bar,
  "c-43": bar,
  "c-44": bar,
  "sweep:right-of-entry-for-leak": bar,
  "sweep:restore-after-entry": bar,
  "sweep:who-must-repair": bar,
  "b-bid-at-foreclosure": at("§35-8-17(4)", "Older Condominium Ownership Act only: unless the declaration or bylaws prohibit it, the association may bid on the unit at foreclosure sale and hold and convey it.", OLD),
  "c-45": enforce,
  "sweep:enforce-it-yourself": enforce,
  "c-35": at("§10A-3-2.14", "Nonprofit corporations: action without a meeting needs written consent signed by all directors (or all members entitled to vote).", CORP),
  "sweep:directors-written-consent": at("§10A-3-2.14", "Nonprofit corporations: action without a meeting needs written consent signed by all directors (or all members entitled to vote).", CORP),
  "sweep:old-dues-lien-expired": at("§35-8A-316(e)", "Condominiums: the lien is extinguished unless enforcement proceedings start within three years after the full amount becomes due. This ends the lien, not necessarily the debt."),
  "sweep:remaining-directors-fill-seats": at("§10A-3-2.10(a)", "Nonprofit corporations, unless the governing documents say otherwise: a majority of the remaining directors, though less than a quorum, may fill a vacancy.", CORP),
  "sweep:director-inspects-books": at("§10A-3-2.32", "Nonprofit corporations: any member, director or officer may inspect all books and records for any proper purpose at any reasonable time.", CORP),
  "sweep:court-receiver": at("§10A-3-7.11", "Only inside a court proceeding to liquidate the corporation: the court may appoint a receiver to carry on its affairs until a full hearing.", CORP),
  "sweep:remove-directors-by-vote": at("§35-8A-303(g)", "Condominiums: owners may remove a board member (other than a declarant appointee) with or without cause by two thirds of those present in person at a meeting with an in-person quorum."),
  "sweep:director-conflict": null, // §35-8A-303(a) 只讲注意义务，没有利益冲突的规定
  "sweep:notice-before-collection": at("§35-20-12(d)", `${SCOPE}: at least 30 days before recording a lien statement, written notice by certified mail to the owner.`, HOA),
  // 联邦公平住房
  "sweep:disability-accommodation": { cite: "42 U.S.C. §3613(a)(1)(A)", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3613.htm", note: "An aggrieved person may sue in federal or state court within 2 years after the discriminatory housing practice occurs or ends." },
  "sweep:tenant-buyer-discrimination": { cite: "42 U.S.C. §3604", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3604.htm", note: "Unlawful to refuse to sell or rent, or otherwise make a dwelling unavailable, because of race, color, religion, sex, familial status or national origin." },
};

export default { state: "Alabama", table } satisfies StateRead;
