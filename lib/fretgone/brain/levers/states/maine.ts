// 缅因：逐条对过法条库原文（2026-12-27）。公寓法 33 M.R.S. ch.31（1983 年后的公寓，部分条文追到更早的），老公寓走 ch.10，非营利协会走 13-B。
// 库里没有、所以没列：33 §1423（太阳能）、5 §4653（保护令）、1 §408-A（公开记录）、32 §4173（水务操作员）、卫生部门页面、民事诉讼规则 65。
import type { Read, StateRead } from "./index";

const fha: Read = {
  cite: "42 U.S.C. §3604(f)(3), §3613(a)(1)(A)",
  url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3613.htm",
};
const fhaSale: Read = {
  cite: "42 U.S.C. §3604",
  url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3604.htm",
  note: "Refusing to sell or rent because of race, color, religion, sex, familial status, national origin or disability is unlawful.",
};
const interest: Read = {
  cite: "33 M.R.S. §1603-115(b)",
  url: "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
  note: "Condominiums: interest on a past-due assessment may not be more than 18 percent a year. It does not set a late-fee amount.",
};
const cert: Read = {
  cite: "33 M.R.S. §1604-108(b), (c)",
  url: "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
  note: "Condominiums: the association furnishes the certificate within ten days of an owner's request (a reasonable fee may be charged), and a purchaser is not liable for any unpaid assessment or fee greater than the amount in it.",
};
const amend: Read = {
  cite: "33 M.R.S. §1602-117(b), (c)",
  url: "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
  note: "Condominiums: an amendment to the declaration takes effect only when recorded; a challenge must be brought within one year after recording. Failing to send notice does not undo it.",
};
const fine: Read = {
  cite: "33 M.R.S. §1603-102(a)(11)",
  url: "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
  note: "Condominiums: subject to the declaration, the association may levy a reasonable fine only after notice and an opportunity to be heard.",
};
const lockout: Read = {
  cite: "33 M.R.S. §1603-102(a)(18)",
  url: "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
  note: "Condominiums: rights may be suspended for unpaid assessments, but never access to the unit, and no service may be withheld if that would endanger health, safety or property.",
};
const call: Read = {
  cite: "13-B M.R.S. §706(2)",
  url: "https://www.hopb.co/maine-nonprofit-corporation-act-title-13b",
  note: "For nonprofit corporations: a board meeting may be called by the chair, the president, any two directors or others the bylaws name.",
};
const election: Read = {
  cite: "33 M.R.S. §1603-103(b); 13-B M.R.S. §602(2)",
  url: "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
  note: "The board may not elect its own members except to fill a vacancy, or set their terms. In a nonprofit corporation, if the annual meeting is missed, those who can call a special meeting may call a substitute annual meeting.",
};
const members: Read = {
  cite: "13-B M.R.S. §602(2), (3)",
  url: "https://legislature.maine.gov/statutes/13-b/title13-Bsec602.html",
  note: "For nonprofit corporations: if the annual meeting is not held within 30 days after its set date (or 13 months), a substitute meeting may be called by those who can call a special meeting; absent a bylaw rule, members with one twentieth of the votes.",
};
const dev: Read = {
  cite: "33 M.R.S. §1603-103(d), (e)",
  url: "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
  note: "Condominiums: developer control ends no later than 60 days after 75% of units are sold, and lasts at most five or seven years from the first sale; owners then elect the board.",
};
const devk: Read = {
  cite: "33 M.R.S. §1603-105",
  url: "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
  note: "Condominiums: the owner-elected board may end covered developer-era contracts without penalty on 90 days' notice.",
};
const budget: Read = {
  cite: "33 M.R.S. §1603-103(c)",
  url: "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
  note: "Condominiums: the budget is ratified unless a majority of all unit owners (or a larger vote the declaration sets) reject it at the meeting, with or without a quorum.",
};
const master: Read = {
  cite: "33 M.R.S. §1603-113(c)",
  url: "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
  note: "Condominiums: if the required insurance is not reasonably available, the association must promptly notify all unit owners.",
};
const coi: Read = {
  cite: "33 M.R.S. §1603-113(g)",
  url: "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
  note: "Condominiums: the insurer must issue a certificate or memorandum of insurance to a unit owner on request.",
};
const insured: Read = {
  cite: "33 M.R.S. §1603-113(h)",
  url: "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
  note: "Condominiums: damaged property the association must insure has to be repaired or replaced promptly, with stated exceptions such as an 80 percent owner vote not to rebuild.",
};
const entry: Read = {
  cite: "33 M.R.S. §1603-107(a)",
  url: "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
  note: "Condominiums: each owner must give the association and other owners reasonably necessary access; whoever is responsible for damage caused during access must repair it promptly.",
};
const repair: Read = {
  cite: "33 M.R.S. §1603-107(a)",
  url: "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
  note: "Condominiums: the association maintains and repairs common elements and each owner their unit, unless the declaration says otherwise. The section sets no deadline.",
};
const ev: Read = {
  cite: "33 M.R.S. §576-A",
  url: "https://www.hopb.co/maine-unit-ownership-act-title-33-chapter-10",
  note: "Electric vehicle charger applications only: the board acknowledges within 30 days and must approve or deny in writing within 60; without a written denial or a reasonable request for more information by then, it is deemed approved.",
};
const reinstate: Read = {
  cite: "13-B M.R.S. §1112, §1114",
  url: "https://www.hopb.co/maine-nonprofit-corporation-act-title-13b",
  note: "For nonprofit corporations: an administratively dissolved corporation may apply for reinstatement within six years.",
};
const bid: Read = {
  cite: "33 M.R.S. §581",
  url: "https://www.hopb.co/maine-unit-ownership-act-title-33-chapter-10",
  note: "Older unit ownership condominiums: unless the declaration prohibits it, the manager or board may bid at the foreclosure sale.",
};
const records: Read = {
  cite: "13-B M.R.S. §715(1), (2)",
  url: "https://www.hopb.co/maine-nonprofit-corporation-act-title-13b",
  note: "For nonprofit corporations: with five business days' written notice a voting member may inspect records for the purpose of carrying out member duties; if refused, the Superior Court may order it and then must order the corporation to pay costs and attorney's fees unless it refused in good faith.",
};
const dirbooks: Read = {
  cite: "13-B M.R.S. §715(1), (2)",
  url: "https://www.hopb.co/maine-nonprofit-corporation-act-title-13b",
  note: "A director may inspect books and records on five business days' written notice; the Superior Court may order it at the corporation's expense, with attorney's fees unless the refusal was in good faith.",
};
const lien6: Read = {
  cite: "33 M.R.S. §1603-116(e), (f)",
  url: "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
  note: "Condominiums: a lien for unpaid assessments is extinguished unless enforcement proceedings start within six years after the full amount becomes due. A separate suit for the money is not ended by this.",
};
const enforce: Read = {
  cite: "33 M.R.S. §1604-116",
  url: "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
  note: "Condominiums: anyone adversely affected by a violation of the act, declaration or bylaws has a claim for appropriate relief. The section says nothing about attorney fees.",
};
const vacancy: Read = {
  cite: "13-B M.R.S. §703(1)",
  url: "https://www.hopb.co/maine-nonprofit-corporation-act-title-13b",
  note: "Unless the articles or bylaws say otherwise, a majority of the remaining directors may fill a vacancy, even if less than a quorum.",
};
const written: Read = {
  cite: "13-B M.R.S. §707",
  url: "https://www.hopb.co/maine-nonprofit-corporation-act-title-13b",
  note: "For nonprofit corporations: unless the articles or bylaws say otherwise, the board acts without a meeting only if all directors sign written consents.",
};
const remove: Read = {
  cite: "13-B M.R.S. §704",
  url: "https://www.hopb.co/maine-nonprofit-corporation-act-title-13b",
  note: "For nonprofit corporations: at a special meeting called for it, members may remove directors with or without cause, by two thirds of those entitled to vote for directors unless the articles lower it (not below a majority of those voting).",
};
const conflict: Read = {
  cite: "13-B M.R.S. §718",
  url: "https://www.hopb.co/maine-nonprofit-corporation-act-title-13b",
  note: "A transaction in which a director or officer has a financial interest is protected from being voided only if it was fair when made or was approved as the section requires.",
};

const table: Record<string, Read | null> = {
  "late-fee-cap": interest,
  "c-18": interest,
  "sweep:board-late-fees": interest,
  "certificate-blocks-old-debt": cert,
  "sweep:resale-certificate-binds": cert,
  "amendment-not-recorded": amend,
  "c-12": amend,
  "sweep:unrecorded-amendment": amend,
  "fine-needs-hearing": fine,
  "b-fine-without-hearing": fine,
  "c-09": fine,
  "sweep:demand-fine-hearing": fine,
  "no-lockout-for-dues": lockout,
  "sweep:cannot-block-home-access": lockout,
  "sweep:board-suspend-amenities": lockout,
  "director-calls-board-meeting": call,
  "expired-seats-election": election,
  "sweep:overdue-election": election,
  "developer-must-hand-over": dev,
  "end-developer-contract": devk,
  "sweep:old-manager-must-hand-over": null, // 1603-105 只让解约，没有交还钱和记录的期限
  "owners-vote-down-assessment": budget,
  "sweep:vote-down-budget": budget,
  "b-master-insurance-lapsed": master,
  "b-certificate-from-insurer": coi,
  "sweep:certificate-from-insurer": coi,
  "sweep:insured-damage-repair": insured,
  "b-access-to-fix-leak": entry,
  "c-44": entry,
  "sweep:right-of-entry-for-leak": entry,
  "sweep:restore-after-entry": entry,
  "c-43": repair,
  "sweep:who-must-repair": repair,
  "b-ev-deemed-approved": ev,
  "sweep:ev-charger-deadline": ev,
  "sweep:approval-by-silence": ev,
  "b-suspended-association": reinstate,
  "b-bid-at-foreclosure": bid,
  "c-02": records,
  "sweep:records-court-order": records,
  "sweep:records-daily-penalty": null, // 715 只有法院令和律师费，没有按天赔
  "sweep:director-inspects-books": dirbooks,
  "sweep:old-dues-lien-expired": lien6,
  "c-45": enforce,
  "sweep:enforce-it-yourself": enforce,
  "sweep:remaining-directors-fill-seats": vacancy,
  "c-35": written,
  "sweep:directors-written-consent": written,
  "sweep:remove-directors-by-vote": remove,
  "sweep:director-conflict": conflict,
  "sweep:disability-accommodation": fha,
  "sweep:tenant-buyer-discrimination": fhaSale,
};

export default { state: "Maine", table } satisfies StateRead;
