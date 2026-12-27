// Wisconsin 的招：只有这张表里的才算“对着原文看过”（2026-12-27 对着法条库 fretgone.law_passage 里的条文看的）。
// null = 原文不支持这一招。note 写原文到底说到哪一步。库里没有原文的招不进表，清单见 /mnt/project-files/levers/missing-law.md。
import type { Read, StateRead } from "./index";

const CONDO = "https://docs.legis.wisconsin.gov/statutes/statutes/703.pdf";
const CONDO_OLD = "https://docs.legis.wisconsin.gov/document/statutes/1997/703.pdf";
const CORP = "https://docs.legis.wisconsin.gov/statutes/statutes/181.pdf";
const s = (path: string) => `https://docs.legis.wisconsin.gov/statutes/statutes/${path}`;

const at = (cite: string, note: string, url = CONDO): Read => ({ cite: `Wis. Stat. ${cite}`, url, note });

const interest = at("§703.165(6)", "Condominiums: unpaid assessments may bear interest at the association's option, at a rate not above the highest rate permitted by law as stated in the bylaws. It does not cap flat late fees.");
const statement = at("§703.165(4)", "Condominiums: a buyer is entitled to a statement of the seller's unpaid assessments and is not liable above it for amounts not already filed as a lien; if it is not provided within 10 business days of the request, unfiled claims are barred.", s("703/165"));
const inspect = at("§181.1604(3)", "Nonstock corporations: if the court orders inspection, it also orders the corporation to pay the member's costs and attorney fees unless it refused in good faith on a reasonable doubt. There is no daily penalty.", s("181/xvi/1602"));
const consent = at("§181.0821", "Nonstock corporations: action without a board meeting needs written consent signed by all directors (the articles or bylaws may allow two thirds).", CORP);
const presuit = at("§703.245", "Condominiums: neither the association nor an owner may sue the other in circuit court without first delivering a written notice of claim; either may then ask for direct negotiation within 10 business days.", s("703/22"));
const access = at("§703.32(4)", "Condominiums: the association has an irrevocable right to enter units to repair common elements when reasonably necessary for public safety or to prevent damage to other portions. It gives other owners no such right.", CONDO_OLD);
const repair = at("§703.18(2)(a)", "Condominiums, unless the declaration says otherwise: after damage to common elements the association must promptly undertake repair or reconstruction.", s("703/22"));
const enforce = at("§703.10(1)", "Condominiums: failure to comply with bylaws, rules or the declaration is grounds for an action for sums due, damages or injunction by the association or, in a proper case, an aggrieved unit owner. It awards no fees.");
const elections = at("§703.10(2)", "Condominiums: the bylaws must make the terms of at least one third of the directors expire annually. No remedy for a missed election is stated there.");

const table: Record<string, Read | null> = {
  "late-fee-cap": interest,
  "c-18": interest,
  "sweep:board-late-fees": interest,
  "certificate-blocks-old-debt": statement,
  "sweep:resale-certificate-binds": statement,
  "director-calls-board-meeting": at("§181.0822", "Nonstock corporations, unless articles or bylaws say otherwise: the presiding officer, the president or 20% of directors then in office may call a board meeting.", CORP),
  "expired-seats-election": elections,
  "sweep:overdue-election": elections,
  "end-developer-contract": at("§703.35", "Condominiums: management and other contracts made before the owner-elected officers took office may be ended by the association or board at any time, on notice as the section provides.", CONDO_OLD),
  "sweep:old-manager-must-hand-over": null, // §703.35 只讲终止开发商时期的合同，不讲交还钱和记录
  "b-access-to-fix-leak": access,
  "c-44": access,
  "sweep:right-of-entry-for-leak": access,
  "b-suspended-association": at("§181.1422", "Nonstock corporations: one that was administratively dissolved may apply for reinstatement. The text read says nothing about contracts signed meanwhile.", CORP),
  "b-bid-at-foreclosure": at("§703.165(7)", "Condominiums: unless the declaration prohibits it, the association may bid on the unit at the foreclosure sale and hold and convey it.", s("703/165")),
  "c-02": inspect,
  "sweep:records-court-order": inspect,
  "sweep:records-daily-penalty": null, // 只有法院命令后的费用，没有按天罚款
  "c-24": presuit,
  "sweep:presuit-offer": presuit,
  "c-35": consent,
  "sweep:directors-written-consent": consent,
  "c-43": repair,
  "sweep:insured-damage-repair": repair,
  "sweep:who-must-repair": repair,
  "sweep:tenant-must-be-heard": at("§703.24(4)", "Condominiums: a fine or charge for a tenant's violation requires written notice to the tenant and the owner with the amount. The text read gives no hearing.", s("703/24/4")),
  "sweep:old-dues-lien-expired": at("§703.165(3), (7)", "Condominiums: the lien needs a statement filed within 2 years after the assessment is due, and foreclosure must start within 3 years after filing. This ends the lien, not necessarily the debt.", s("703/165")),
  "sweep:board-collection-costs": at("§703.165(3)", "Condominiums: assessments with interest and actual costs of collection are a lien on the unit once a statement of lien is filed.", s("703/165")),
  "sweep:foreclosure-preconditions": at("§703.165(7)", "Condominiums: no foreclosure except after 10 days' written notice to the owner by registered mail, return receipt requested, and within 3 years after the lien statement is filed.", s("703/165")),
  "sweep:notice-before-collection": at("§703.165(7)", "Condominiums: before foreclosing the lien, 10 days' written notice to the owner by registered mail, return receipt requested.", s("703/165")),
  "sweep:remaining-directors-fill-seats": at("§181.0811(1)", "Nonstock corporations, unless articles or bylaws say otherwise: a vacancy may be filled until the next annual election by a majority of directors then in office, even if less than a quorum.", CORP),
  "sweep:remove-directors-by-vote": at("§181.0808", "Nonstock corporations, unless articles or bylaws say otherwise: members may remove a director they elected, with or without cause, at a meeting called for that purpose, with enough votes to elect them.", CORP),
  "sweep:towing-rules-check": at("§349.13(3m)(c)", "On properly posted private property an unauthorized vehicle may be removed immediately at the owner's expense.", s("349/ii/13/3m")),
  // 联邦公平住房
  "sweep:disability-accommodation": { cite: "42 U.S.C. §3613(a)(1)(A)", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3613.htm", note: "An aggrieved person may sue in federal or state court within 2 years after the discriminatory housing practice occurs or ends." },
  "sweep:tenant-buyer-discrimination": { cite: "42 U.S.C. §3604", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3604.htm", note: "Unlawful to refuse to sell or rent, or otherwise make a dwelling unavailable, because of race, color, religion, sex, familial status or national origin." },
};

export default { state: "Wisconsin", table } satisfies StateRead;
