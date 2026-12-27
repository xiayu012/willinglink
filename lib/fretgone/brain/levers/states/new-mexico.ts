// 新墨西哥：逐条对过法条库原文（2026-12-27）。HOA（47-16，不管公寓）和公寓（47-7A 到 7D）是两套法，note 里写明是哪一套。
// 库里没有、所以没列：40-13-2（保护令）、14-2（公开记录）、61-33-6（水务操作员）、环保部门页面、NMRA 1-011（声明）和 1-066（紧急禁令）。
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
  cite: "NMSA §47-7C-15(B)",
  url: "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d",
  note: "Condominiums only: interest on a past-due assessment may not be more than 18 percent a year. It does not set a late-fee amount.",
};
const cert: Read = {
  cite: "NMSA §47-16-12(B), (C); §47-7D-9",
  url: "https://www.hopb.co/new-mexico-homeowner-association-act-chapter-47-article-16",
  note: "In homeowner associations the certificate is due within ten business days of a written request, and a purchaser is not liable for any unpaid assessment or fee greater than the amount in it (prorated to closing). Condominiums have their own resale certificate rule.",
};
const amend: Read = {
  cite: "NMSA §47-7B-17(B), (C)",
  url: "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d",
  note: "Condominiums only: an amendment to the declaration takes effect only when recorded; a challenge to an adopted amendment must be brought within one year after recording.",
};
const fine: Read = {
  cite: "NMSA §47-16-18(E), (F), (G); §47-7C-2(A)(11)",
  url: "https://www.hopb.co/new-mexico-homeowner-association-act-chapter-47-article-16",
  note: "Homeowner associations: before a fine, written notice 14 days before a hearing or written statement; a fine the board or committee does not approve by majority cannot be imposed. If you do not ask to be heard it may be imposed. Condominiums: reasonable fines only after notice and an opportunity to be heard.",
};
const notice14: Read = {
  cite: "NMSA §47-16-18(F)",
  url: "https://www.hopb.co/new-mexico-homeowner-association-act-chapter-47-article-16",
  note: "Homeowner associations: written notice must be given fourteen days before the hearing. No notice or hearing is needed for imminent health or safety threats.",
};
const tenant: Read = {
  cite: "NMSA §47-16-18(F)",
  url: "https://www.hopb.co/new-mexico-homeowner-association-act-chapter-47-article-16",
  note: "Homeowner associations: the written notice and chance to be heard go to the person sought to be fined or suspended.",
};
const suspend: Read = {
  cite: "NMSA §47-16-18(E), (F)",
  url: "https://www.hopb.co/new-mexico-homeowner-association-act-chapter-47-article-16",
  note: "Unless the community documents say otherwise, after written notice and a chance to dispute, the association may suspend use of common areas for a reasonable time for violations other than unpaid assessments.",
};
const dispute: Read = {
  cite: "NMSA §47-16-18(H)",
  url: "https://www.hopb.co/new-mexico-homeowner-association-act-chapter-47-article-16",
  note: "Owners and the association may use mediation, arbitration or another process instead of suing; it is required only if the community documents require it.",
};
const court: Read = {
  cite: "NMSA §53-8-13(B)",
  url: "https://www.hopb.co/new-mexico-nonprofit-corporation-act-chapter-53-article-8",
  note: "For nonprofit-corporation associations: if the annual meeting is not held within any thirteen months, the district court may order it on any member's application. The section says nothing about who pays.",
};
const members: Read = {
  cite: "NMSA §53-8-13(B), (C)",
  url: "https://www.hopb.co/new-mexico-nonprofit-corporation-act-chapter-53-article-8",
  note: "For nonprofit-corporation associations: members with one twentieth of the votes may call a special meeting unless the articles or bylaws set another number, and a court may order an overdue annual meeting.",
};
const overdue: Read = {
  cite: "NMSA §53-8-13(B); §47-16-17(A)",
  url: "https://www.hopb.co/new-mexico-nonprofit-corporation-act-chapter-53-article-8",
  note: "A homeowner association must hold an annual meeting at least every thirteen months, and for a nonprofit association the district court may order an overdue one on a member's application. The law does not remove directors automatically.",
};
const dev: Read = {
  cite: "NMSA §47-16-8(B), (E), (F), (G); §47-7C-3",
  url: "https://www.hopb.co/new-mexico-homeowner-association-act-chapter-47-article-16",
  note: "Homeowner associations: within 60 days after 25% of lots are sold owners elect at least 25% of the board, after 50% at least 33%; developer control ends no later than 60 days after 75% are sold (or earlier listed events), and owners then elect a board that is mostly owners.",
};
const devk: Read = {
  cite: "NMSA §47-7C-5",
  url: "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d",
  note: "Condominiums only: the owner-elected board may end covered developer-era contracts without penalty on 90 days' notice.",
};
const budget: Read = {
  cite: "NMSA §47-7C-3(C)",
  url: "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d",
  note: "Condominiums only: the budget is ratified unless a majority of all unit owners (or a larger vote the declaration sets) reject it at the meeting, with or without a quorum.",
};
const master: Read = {
  cite: "NMSA §47-7C-13(C)",
  url: "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d",
  note: "Condominiums only: if the required insurance is not reasonably available, the association must promptly notify all unit owners.",
};
const coi: Read = {
  cite: "NMSA §47-7C-13(G)",
  url: "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d",
  note: "Condominiums only: the insurer must issue a certificate or memorandum of insurance to a unit owner on written request.",
};
const entry: Read = {
  cite: "NMSA §47-7C-7(A)",
  url: "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d",
  note: "Condominiums only: each owner must give the association and other owners reasonably necessary access; whoever is responsible for damage caused during access must repair it promptly.",
};
const repair: Read = {
  cite: "NMSA §47-7C-7(A)",
  url: "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d",
  note: "Condominiums only: the association maintains and repairs common elements and each owner their unit, unless the declaration says otherwise. The section sets no deadline.",
};
const insured: Read = {
  cite: "NMSA §47-7C-13(H)",
  url: "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d",
  note: "Condominiums only: damaged property the association must insure has to be repaired or replaced promptly, with stated exceptions such as an 80 percent owner vote not to rebuild.",
};
const reinstate: Read = {
  cite: "NMSA §53-8-53",
  url: "https://www.hopb.co/new-mexico-nonprofit-corporation-act-chapter-53-article-8",
  note: "For nonprofit-corporation associations: the certificate can be revoked for things like a missed annual report, after at least sixty days' notice, and the act provides for reinstatement within two years.",
};
const bid: Read = {
  cite: "NMSA §47-7-24(A)",
  url: "https://www.hopb.co/new-mexico-building-unit-ownership-act-chapter-47-article-7",
  note: "Older building unit ownership condominiums only: unless the declaration prohibits it, the manager or board may bid at the foreclosure sale.",
};
const records: Read = {
  cite: "NMSA §47-16-5(A), (D)",
  url: "https://www.hopb.co/new-mexico-homeowner-association-act-chapter-47-article-16",
  note: "Homeowner associations: records must be open to a lot owner within ten business days of a written request; otherwise the owner is entitled to the greater of actual damages or $50 a day from the eleventh business day.",
};
const lien3: Read = {
  cite: "NMSA §47-7C-16(D), (E)",
  url: "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d",
  note: "Condominiums only: a lien for unpaid assessments is extinguished unless enforcement proceedings start within three years after the full amount becomes due. A separate suit for the money is not ended by this.",
};
const enforce: Read = {
  cite: "NMSA §47-7D-17",
  url: "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d",
  note: "Condominiums only: anyone adversely affected by a violation of the act, declaration or bylaws has a claim for relief; the court may award reasonable attorney's fees.",
};
const vacancy: Read = {
  cite: "NMSA §53-8-19(A)",
  url: "https://www.hopb.co/new-mexico-nonprofit-corporation-act-chapter-53-article-8",
  note: "Unless the articles or bylaws say otherwise, a majority of the remaining directors may fill a vacancy, even if less than a quorum.",
};
const written: Read = {
  cite: "NMSA §53-8-97",
  url: "https://www.hopb.co/new-mexico-nonprofit-corporation-act-chapter-53-article-8",
  note: "For nonprofit-corporation associations: the board can act without a meeting only by a written consent signed by all directors.",
};
const remove: Read = {
  cite: "NMSA §47-16-8.1; §47-7C-3",
  url: "https://www.hopb.co/new-mexico-homeowner-association-act-chapter-47-article-16",
  note: "Homeowner associations: unless the community documents set another removal process, two thirds of lot owners present and entitled to vote at a meeting with a quorum may remove a board member. Condominium law has its own owner removal vote.",
};
const conflict: Read = {
  cite: "NMSA §47-16-7(A)",
  url: "https://www.hopb.co/new-mexico-homeowner-association-act-chapter-47-article-16",
  note: "Homeowner associations: elected directors must use ordinary and reasonable care free from any undisclosed conflict of interest. The section does not itself void a contract.",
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
  "sweep:hearing-notice-too-short": notice14,
  "c-42": tenant,
  "sweep:tenant-must-be-heard": tenant,
  "sweep:board-suspend-amenities": suspend,
  "sweep:internal-dispute-process": dispute,
  "court-orders-meeting": court,
  "b-court-orders-meeting": court,
  "c-26": court,
  "tell-owners-what-failure-costs": court,
  "sweep:court-or-members-call-meeting": members,
  "expired-seats-election": overdue,
  "sweep:overdue-election": overdue,
  "developer-must-hand-over": dev,
  "end-developer-contract": devk,
  "sweep:old-manager-must-hand-over": null, // 47-7C-5 只让解约，没有交还钱和记录的期限
  "owners-vote-down-assessment": budget,
  "sweep:vote-down-budget": budget,
  "b-master-insurance-lapsed": master,
  "b-certificate-from-insurer": coi,
  "sweep:certificate-from-insurer": coi,
  "b-access-to-fix-leak": entry,
  "c-44": entry,
  "sweep:right-of-entry-for-leak": entry,
  "sweep:restore-after-entry": entry,
  "c-43": repair,
  "sweep:who-must-repair": repair,
  "sweep:insured-damage-repair": insured,
  "b-suspended-association": reinstate,
  "b-bid-at-foreclosure": bid,
  "c-01": records,
  "sweep:records-daily-penalty": records,
  "sweep:records-court-order": null, // 47-16-5 是按天赔，没有法院令这一步
  "sweep:old-dues-lien-expired": lien3,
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

export default { state: "New Mexico", table } satisfies StateRead;
