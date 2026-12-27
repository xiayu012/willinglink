// 罗德岛：逐条对过法条库原文（2026-12-27）。公寓 34-36.1 库里只有 3.02、3.08、3.16、3.21 四条；34-36 是老公寓法。S3094 是议案不是法律，不引。
// 库里没有、所以没列：34-36.1-3.03、3.05、3.07、3.13、3.15、4.09，7-6-24 和 7-6-104 正文，11-37.2、38-2、45-24.3，卫生部门和水务规章页面，Superior Court 规则 65。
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
const latenotice: Read = {
  cite: "R.I. Gen. Laws §34-36.1-3.16(b)(4)",
  url: "https://webserver.rilegislature.gov/Statutes/TITLE34/34-36.1/34-36.1-3.16.htm",
  note: "Condominiums: once any part is 60 days late the association must first send the owner a notice of the amount by certified and first class mail. The section does not say that fees charged without the owner notice must be removed.",
};
const amend: Read = {
  cite: "R.I. Gen. Laws §34-36-12(a)",
  url: "https://www.allcondolaw.com/wp-content/uploads/2026/07/The-Rhode-Island-Condominium-Ownership-Act.pdf",
  note: "Older condominium act: neither the declaration nor an amendment is valid unless recorded.",
};
const fine: Read = {
  cite: "R.I. Gen. Laws §34-36.1-3.02(a)(11)",
  url: "https://webserver.rilegislature.gov/statutes/title34/34-36.1/34-iii/34-36.1-3.02.htm",
  note: "Condominiums: the association may levy a reasonable fine only after notice and an opportunity to be heard.",
};
const election: Read = {
  cite: "R.I. Gen. Laws §34-36.1-3.08(a); §7-6-23(c)",
  url: "https://webserver.rilegislature.gov/Statutes/TITLE34/34-36.1/34-III/34-36.1-3.08.htm",
  note: "Condominiums: a meeting must be held at least once a year and board members are elected at the annual meeting. In a nonprofit corporation a director serves until a successor is elected, so is not removed automatically.",
};
const members: Read = {
  cite: "R.I. Gen. Laws §7-6-18; §34-36.1-3.08(a)",
  url: "https://webserver.rilegislature.gov/Statutes/TITLE7/7-6/7-6-1.htm",
  note: "For nonprofit corporations: unless the articles or bylaws say otherwise, members with one twentieth of the votes may call a special meeting. Condominium owners with 20% (or less if the bylaws say) can require the board to call one. Neither gives a court order for an overdue annual meeting.",
};
const lien6: Read = {
  cite: "R.I. Gen. Laws §34-36.1-3.16(e), (f)",
  url: "https://webserver.rilegislature.gov/Statutes/TITLE34/34-36.1/34-36.1-3.16.htm",
  note: "Condominiums: a lien for unpaid assessments is extinguished unless enforcement proceedings start within six years after the full amount becomes due. A separate suit for the money is not ended by this.",
};
const bid: Read = {
  cite: "R.I. Gen. Laws §34-36-20",
  url: "https://www.allcondolaw.com/wp-content/uploads/2026/07/The-Rhode-Island-Condominium-Ownership-Act.pdf",
  note: "Older condominium act: unless the declaration says otherwise, the manager or management committee may bid for the unit at a foreclosure sale.",
};
const insured: Read = {
  cite: "R.I. Gen. Laws §34-36-31",
  url: "https://www.allcondolaw.com/wp-content/uploads/2026/07/The-Rhode-Island-Condominium-Ownership-Act.pdf",
  note: "Older condominium act: unless the documents say otherwise, insured damage must be promptly repaired; if three fourths or more is destroyed the owners' vote decides.",
};
const revoke: Read = {
  cite: "R.I. Gen. Laws §7-6-58",
  url: "https://webserver.rilegislature.gov/Statutes/TITLE7/7-6/7-6-1.htm",
  note: "For nonprofit corporations: a revoked corporation can be reinstated within twenty years by filing the missing documents and paying a $25 penalty per year.",
};
const foreclose: Read = {
  cite: "R.I. Gen. Laws §34-36.1-3.21(a)",
  url: "https://webserver.rilegislature.gov/Statutes/TITLE34/34-36.1/34-36.1-3.21.htm",
  note: "Condominiums: before selling, the association must mail written notice of the sale by certified mail to the owner and first mortgage holder at least 20 days before publishing it, then publish it. The section sets no minimum debt or number of months.",
};
const towing: Read = {
  cite: "R.I. Gen. Laws §39-12.1-12",
  url: "https://webserver.rilegislature.gov/Statutes/TITLE39/39-12.1/39-12.1-12.htm",
  note: "A private trespass tow needs the property controller's written direction to a certificated tower; an owner who proves in court the vehicle was not trespassing gets the charges put on whoever ordered it, after paying them first.",
};
const collect: Read = {
  cite: "R.I. Gen. Laws §34-36.1-3.16(i)",
  url: "https://webserver.rilegislature.gov/Statutes/TITLE34/34-36.1/34-36.1-3.16.htm",
  note: "Condominiums: the delinquent owner must pay the collection expenses, including reasonable attorney's fees, and they are a lien on the unit.",
};
const remove: Read = {
  cite: "R.I. Gen. Laws §7-6-23(d)",
  url: "https://webserver.rilegislature.gov/Statutes/TITLE7/7-6/7-6-1.htm",
  note: "For nonprofit corporations: a director may be removed under a procedure in the articles or bylaws that the members approved.",
};

const table: Record<string, Read | null> = {
  "late-notice-before-fees": latenotice,
  "sweep:notice-before-collection": latenotice,
  "amendment-not-recorded": amend,
  "c-12": amend,
  "sweep:unrecorded-amendment": amend,
  "fine-needs-hearing": fine,
  "b-fine-without-hearing": fine,
  "c-09": fine,
  "sweep:demand-fine-hearing": fine,
  "expired-seats-election": election,
  "sweep:overdue-election": election,
  "sweep:court-or-members-call-meeting": members,
  "c-26": null, // 7-1.2-701 是营利公司法，非营利法没有法院下令开会
  "c-27": null, // 3.08 只要求董事会召集，没说签名人可以自己开
  "b-bid-at-foreclosure": bid,
  "sweep:insured-damage-repair": insured,
  "sweep:old-dues-lien-expired": lien6,
  "b-suspended-association": revoke,
  "sweep:foreclosure-preconditions": foreclose,
  "sweep:towing-rules-check": towing,
  "sweep:board-collection-costs": collect,
  "sweep:remove-directors-by-vote": remove,
  "sweep:records-court-order": null, // 31-44-14 只管移动房屋园区
  "sweep:director-conflict": null, // 库里的 7-6 章没有董事利益冲突条文
  "sweep:disability-accommodation": fha,
  "sweep:tenant-buyer-discrimination": fhaSale,
};

export default { state: "Rhode Island", table } satisfies StateRead;
