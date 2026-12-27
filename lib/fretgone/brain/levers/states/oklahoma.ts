// 俄克拉何马：逐条对过法条库原文（2026-12-27）。非营利协会归 18 O.S. 普通公司法（§1004.1 把股东读成会员）；公寓 60 O.S. §§501-530；独栋小区协会 §§851-858。
// 库里没有、所以没列：受害人保护令、51 §24A.5（公开记录）、59 §1106（水务操作员）、环保部门页面、12 §426（声明）和 §1384.1、§1392（紧急禁令）。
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
const cert: Read = {
  cite: "60 O.S. §525",
  url: "https://www.hopb.co/oklahoma-unit-ownership-estate-act-title-60-sections-501-through-530",
  note: "Condominiums only: a buyer is entitled to a statement of the seller's unpaid assessments and is not liable for, nor is the unit liened for, more than the amount in it.",
};
const conflict: Read = {
  cite: "18 O.S. §1030, §1004.1",
  url: "https://www.hopb.co/oklahoma-general-corporation-act-title-18-chapter-22",
  note: "A director's deal is protected from being voided on that ground only if the facts were disclosed and disinterested directors or the members approved it in good faith, or it is fair to the corporation.",
};
const court: Read = {
  cite: "18 O.S. §1060(D)",
  url: "https://www.hopb.co/oklahoma-general-corporation-act-title-18-chapter-22",
  note: "For nonprofit nonstock corporations: if the board election is not held on the day the bylaws set, the district court may summarily order it on any member's application, and those present make the quorum. The section says nothing about who pays.",
};
const access: Read = {
  cite: "60 O.S. §507",
  url: "https://www.hopb.co/oklahoma-unit-ownership-estate-act-title-60-sections-501-through-530",
  note: "Condominiums only: each unit owner may use the common elements for their intended purpose without encroaching on other owners' rights. The section does not spell out a suspension process.",
};
const bid: Read = {
  cite: "60 O.S. §524",
  url: "https://www.hopb.co/oklahoma-unit-ownership-estate-act-title-60-sections-501-through-530",
  note: "Condominiums only: unless the declaration prohibits it, the council of unit owners or its agent may bid at the foreclosure sale and take the unit.",
};
const reinstate: Read = {
  cite: "18 O.S. §1120",
  url: "https://www.hopb.co/oklahoma-general-corporation-act-title-18-chapter-22",
  note: "A certificate forfeited for unpaid taxes may be revived at any time, including for nonstock corporations.",
};
const nodir: Read = {
  cite: "18 O.S. §1068(A)(2), §1004.1",
  url: "https://www.hopb.co/oklahoma-general-corporation-act-title-18-chapter-22",
  note: "If no directors are in office, any officer or member may call a special members' meeting as the governing documents provide, or ask the district court to order an election.",
};
const vacancy: Read = {
  cite: "18 O.S. §1068(A)(1), §1004.1",
  url: "https://www.hopb.co/oklahoma-general-corporation-act-title-18-chapter-22",
  note: "Unless the certificate of incorporation or bylaws say otherwise, vacancies may be filled by a majority of the directors in office, even if less than a quorum, or by a sole remaining director.",
};
const written: Read = {
  cite: "18 O.S. §1027(F)",
  url: "https://www.hopb.co/oklahoma-general-corporation-act-title-18-chapter-22",
  note: "The board can act without a meeting only if all members of the board consent in writing or electronically.",
};
const remove: Read = {
  cite: "18 O.S. §1027(H), §1004.1",
  url: "https://www.hopb.co/oklahoma-general-corporation-act-title-18-chapter-22",
  note: "A director or the whole board may be removed with or without cause by a majority of the votes entitled to elect directors; classified boards and cumulative voting have limits.",
};
const records: Read = {
  cite: "18 O.S. §1065(B), (C), §1004.1",
  url: "https://www.hopb.co/oklahoma-general-corporation-act-title-18-chapter-22",
  note: "A member may demand under oath, stating a proper purpose, to inspect books and records; if refused or unanswered for five business days the district court may order it. The section does not award fees.",
};
const dirbooks: Read = {
  cite: "18 O.S. §1065(D), §1004.1",
  url: "https://www.hopb.co/oklahoma-general-corporation-act-title-18-chapter-22",
  note: "A director may examine the books and records for a purpose related to the position, and the district court may summarily order it; the corporation must prove any improper purpose.",
};
const insured: Read = {
  cite: "60 O.S. §527",
  url: "https://www.hopb.co/oklahoma-unit-ownership-estate-act-title-60-sections-501-through-530",
  note: "Condominiums only: damage to the building is to be promptly repaired using insurance proceeds, unless the property is substantially totally destroyed or 75 percent of owners resolve not to.",
};
const enforce: Read = {
  cite: "60 O.S. §508",
  url: "https://www.hopb.co/oklahoma-unit-ownership-estate-act-title-60-sections-501-through-530",
  note: "Condominiums only: an aggrieved unit owner may, in a proper case, sue for damages or an injunction over another owner's failure to follow the bylaws, rules or declaration. The section does not award fees.",
};
const foreclose: Read = {
  cite: "60 O.S. §852",
  url: "https://www.hopb.co/oklahoma-real-estate-development-act",
  note: "Owners associations under the development act: no lien or foreclosure unless the owner was informed in writing on joining of the restrictions, rules and potential financial liability. No minimum amount or number of months is stated.",
};

const table: Record<string, Read | null> = {
  "certificate-blocks-old-debt": cert,
  "sweep:resale-certificate-binds": cert,
  "director-conflict": conflict,
  "court-orders-meeting": court,
  "b-court-orders-meeting": court,
  "c-26": court,
  "tell-owners-what-failure-costs": court,
  "sweep:court-or-members-call-meeting": court,
  "b-access-to-fix-leak": null, // 501-530 没有进单元维修的条文，527 是灾后修复
  "c-44": null, // 501-530 没有进单元维修的条文，527 是灾后修复
  "sweep:right-of-entry-for-leak": null, // 501-530 没有进单元维修的条文，527 是灾后修复
  "c-43": null, // 509 只说按章程维修，没有划分谁修
  "sweep:who-must-repair": null, // 509 只说按章程维修，没有划分谁修
  "b-suspended-association": reinstate,
  "b-bid-at-foreclosure": bid,
  "b-no-director-left": nodir,
  "sweep:elect-when-no-directors": nodir,
  "c-35": written,
  "sweep:directors-written-consent": written,
  "c-45": enforce,
  "sweep:enforce-it-yourself": enforce,
  "c-47": access,
  "sweep:records-court-order": records,
  "sweep:record-your-dissent": null, // 1053 只管违法分红和回购
  "sweep:remaining-directors-fill-seats": vacancy,
  "sweep:foreclosure-preconditions": foreclose,
  "sweep:insured-damage-repair": insured,
  "sweep:remove-directors-by-vote": remove,
  "sweep:director-inspects-books": dirbooks,
  "sweep:disability-accommodation": fha,
  "sweep:tenant-buyer-discrimination": fhaSale,
};

export default { state: "Oklahoma", table } satisfies StateRead;
