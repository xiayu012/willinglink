// 肯塔基：逐条对过法条库原文（2026-12-27）。独栋小区 KRS 381.785-.801（381.801 只是简称条）；非营利法人 KRS 273；1984 年前公寓 KRS 381.805-.910。
// 新公寓法 381.9101 起库里只有 381.9193，所以靠 .9167、.9169、.9175、.9187 的招没列；14A.7-030、61.872、224.73-110、381.803、CR 65、保护令、环保部门页面也没有正文。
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
const hearing: Read = {
  cite: "KRS §381.797(2)",
  url: "https://www.hopb.co/kentucky-planned-community-act",
  note: "Planned communities (not condominiums): before imposing a fine, damage charge or individual assessment the board must give the owner written notice and an opportunity to be heard. The section states no penalty.",
};
const late: Read = {
  cite: "KRS §381.796(4)",
  url: "https://www.hopb.co/kentucky-planned-community-act",
  note: "Planned communities: interest or a late fee on a past-due assessment is at the rate the board sets, not above any maximum allowed by law. The section states no number.",
};
const stmt: Read = {
  cite: "KRS §381.9193(8)",
  url: "https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=36861",
  note: "Condominiums under the 2010 Act: on a unit owner's written request the association must give a recordable statement of unpaid assessments within ten business days, and it binds the association, board and every unit owner.",
};
const special: Read = {
  cite: "KRS §381.797(4)",
  url: "https://www.hopb.co/kentucky-planned-community-act",
  note: "Planned communities, after developer control: a special assessment needs a majority of the full board, an owners' meeting within 30 days, and a majority of all lots to rescind or reduce it.",
};
const budget: Read = {
  cite: "KRS §381.797(7)",
  url: "https://www.hopb.co/kentucky-planned-community-act",
  note: "Planned communities: only when the budget rises more than 15% over last year is a ratification meeting required, and it stands unless a majority of all owners (or a larger vote in the declaration) rejects it.",
};
const lien5: Read = {
  cite: "KRS §381.9193(5), (6)",
  url: "https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=36861",
  note: "Condominiums under the 2010 Act: the lien is extinguished unless enforcement starts within five years after the full amount becomes due. Suits to collect the money itself are not barred by this subsection.",
};
const bid: Read = {
  cite: "KRS §381.883",
  url: "https://www.hopb.co/kentucky-horizontal-property-law",
  note: "Condominiums under the older Horizontal Property Law: unless the declaration prohibits it, the board or administrator may bid in the unit at the court sale.",
};
const entry: Read = {
  cite: "KRS §381.789",
  url: "https://www.hopb.co/kentucky-planned-community-act",
  note: "Planned communities only: on reasonable notice an owner must let the association's agents onto the lot to carry out association duties. It gives no right of entry to neighbors and does not reach condominium units.",
};
const restore: Read = {
  cite: "KRS §381.789",
  url: "https://www.hopb.co/kentucky-planned-community-act",
  note: "Planned communities only: damage due to the access is the association's or its agent's responsibility, and the association is liable for prompt repair.",
};
const vacancy: Read = {
  cite: "KRS §273.213(1)",
  url: "https://www.hopb.co/kentucky-nonprofit-corporation-act",
  note: "Nonprofit corporations: vacancies may be filled by a majority of the remaining directors, though less than a quorum, unless the articles or bylaws provide another way.",
};
const written: Read = {
  cite: "KRS §273.375(1)",
  url: "https://www.hopb.co/kentucky-nonprofit-corporation-act",
  note: "Nonprofit corporations: unless the articles or bylaws say otherwise, the board may act without a meeting only if all members of the board sign written consents.",
};
const conflict: Read = {
  cite: "KRS §273.219",
  url: "https://www.hopb.co/kentucky-nonprofit-corporation-act",
  note: "Nonprofit corporations: a director's deal escapes challenge on that ground only if the facts were disclosed or known and the board or committee approved it, or it was fair to the corporation.",
};
const remove: Read = {
  cite: "KRS §381.787(6)",
  url: "https://www.hopb.co/kentucky-planned-community-act",
  note: "Planned communities: owners may remove any director not appointed by the developer, with or without cause, by a majority of those present at a meeting with a quorum, unless the documents require more.",
};
const costs: Read = {
  cite: "KRS §381.797(1)(e), §381.799(1); KRS §381.9193(1)",
  url: "https://www.hopb.co/kentucky-planned-community-act",
  note: "Planned communities: enforcement costs including reasonable attorney fees are part of the lot's assessment. Condominiums: collection costs and attorney fees are lienable unless the declaration says otherwise.",
};

const table: Record<string, Read | null> = {
  "damage-charge-needs-hearing": hearing,
  "b-fine-without-hearing": hearing,
  "c-09": hearing,
  "sweep:demand-fine-hearing": hearing,
  "sweep:no-charge-without-hearing": hearing,
  "late-fee-cap": late,
  "c-18": late,
  "sweep:board-late-fees": late,
  "certificate-blocks-old-debt": stmt,
  "sweep:resale-certificate-binds": stmt,
  "owners-vote-down-assessment": special,
  "sweep:vote-down-budget": budget,
  "sweep:old-dues-lien-expired": lien5,
  "b-bid-at-foreclosure": bid,
  "b-access-to-fix-leak": entry,
  "c-44": entry,
  "sweep:right-of-entry-for-leak": entry,
  "sweep:restore-after-entry": restore,
  "sweep:remaining-directors-fill-seats": vacancy,
  "c-35": written,
  "sweep:directors-written-consent": written,
  "sweep:director-conflict": conflict,
  "sweep:remove-directors-by-vote": remove,
  "sweep:board-collection-costs": costs,
  "c-43": null, // 381.870 只讲分摊费用，没说谁修、多久修
  "sweep:who-must-repair": null, // 381.870 只讲分摊费用，没说谁修、多久修
  "sweep:disability-accommodation": fha,
  "sweep:tenant-buyer-discrimination": fhaSale,
};

export default { state: "Kentucky", table } satisfies StateRead;
