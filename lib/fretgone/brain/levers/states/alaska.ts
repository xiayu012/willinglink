// 阿拉斯加：逐条对过法条库原文（2026-12-27）。AS 34.08 是统一法，主要管 1986 年以后设立的社区，部分条文追到更早的社区；AS 10.06 是营利公司法，不用在非营利协会上。
// 库里没有、所以没列：18.65.850（保护令）、40.25.110（公开记录）、18 AAC 74.010（水务操作员）、环保局页面、民事诉讼规则 65。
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
  cite: "Alaska Stat. §34.08.460(b)",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995",
  note: "Interest on a past-due assessment may not be more than 18 percent a year. This is a cap on interest; it does not set a late-fee amount.",
};
const cert: Read = {
  cite: "Alaska Stat. §34.08.590",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995",
  note: "The association must give the resale certificate on an owner's request, and a purchaser is not liable for any unpaid assessment or fee greater than the amount in it.",
};
const amend: Read = {
  cite: "Alaska Stat. §34.08.250(b), (c)",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995",
  note: "An amendment to the declaration takes effect only when recorded. A challenge to an adopted amendment must be brought within one year after recording.",
};
const fine: Read = {
  cite: "Alaska Stat. §34.08.320(a)(11)",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995",
  note: "The association may levy a reasonable fine only after notice and an opportunity to be heard. The section does not itself say what happens to a fine imposed without them.",
};
const holdover: Read = {
  cite: "Alaska Stat. §10.20.096, §10.20.061(c)",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=10.20.005&secEnd=10.20.995",
  note: "For nonprofit-corporation associations: a director serves until a successor is elected, so they are not removed automatically. Unless the articles or bylaws say otherwise, members with 5% of the votes may call a special meeting.",
};
const members: Read = {
  cite: "Alaska Stat. §10.20.061",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=10.20.005&secEnd=10.20.995",
  note: "For nonprofit-corporation associations: missing the annual meeting does not dissolve the corporation; unless the articles or bylaws say otherwise, members with 5% of the votes may call a special meeting. The nonprofit act gives no court order for a meeting.",
};
const dev: Read = {
  cite: "Alaska Stat. §34.08.330(d), (e), (f)",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995",
  note: "Within 60 days after 25% of units are sold, owners elect at least 25% of the board; after 50%, at least one third. Developer control ends no later than 60 days after 75% are sold (or two years after sales or expansion stop), and owners then elect a board that is mostly owners.",
};
const devk: Read = {
  cite: "Alaska Stat. §34.08.360, §34.08.490(b)",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995",
  note: "The owner-elected board can end covered developer-era contracts without penalty on 90 days' notice. A manager must return all association records within five days after the contract ends, or the association may sue for them and damages.",
};
const handback: Read = {
  cite: "Alaska Stat. §34.08.490(b)",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995",
  note: "A manager or other contractor must return all association records within five days after the contract ends, or the association may sue for them and damages. It speaks of records, not money.",
};
const budget: Read = {
  cite: "Alaska Stat. §34.08.330(c)",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995",
  note: "The budget is ratified unless a majority of all unit owners (or a larger vote the declaration sets) reject it at the meeting, with or without a quorum. This covers the budget; it is not a vote on each assessment.",
};
const master: Read = {
  cite: "Alaska Stat. §34.08.440(c)",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995",
  note: "If the required insurance is not reasonably available, the association must promptly notify each unit owner by hand delivery or prepaid mail.",
};
const coi: Read = {
  cite: "Alaska Stat. §34.08.440(g)",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995",
  note: "On written request the insurer must issue a certificate or memorandum of insurance to a unit owner or lender.",
};
const entry: Read = {
  cite: "Alaska Stat. §34.08.380(a)",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995",
  note: "Each owner must give the association and other owners reasonably necessary access through the unit; whoever is responsible for damage caused during access must repair it promptly.",
};
const repair: Read = {
  cite: "Alaska Stat. §34.08.380(a)",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995",
  note: "The association maintains and repairs common elements and each owner their unit, unless the declaration says otherwise. The section sets no deadline.",
};
const insured: Read = {
  cite: "Alaska Stat. §34.08.440(h)",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995",
  note: "Damaged property that the association must insure has to be repaired or replaced promptly, with stated exceptions such as an 80 percent owner vote not to rebuild.",
};
const reinstate: Read = {
  cite: "Alaska Stat. §10.20.325, §10.20.345",
  url: "https://www.hopb.co/alaska-nonprofit-corporation-act-title-10-chapter-20",
  note: "A nonprofit can be involuntarily dissolved for things like a missed biennial report or no registered agent; the ground can be removed by filing within the time the act allows.",
};
const bid: Read = {
  cite: "Alaska Stat. §34.07.240",
  url: "https://www.hopb.co/alaska-horizontal-property-regimes-act-title-34-chapter-34-07",
  note: "Older horizontal property regimes only: the association may bid at the foreclosure sale unless the declaration prohibits it.",
};
const lien3: Read = {
  cite: "Alaska Stat. §34.08.470(e), (f)",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.470&secEnd=34.08.470",
  note: "A lien for an unpaid assessment is extinguished unless enforcement proceedings start within three years after the full amount becomes due. A separate lawsuit for the money is not ended by this.",
};
const enforce: Read = {
  cite: "Alaska Stat. §34.08.670",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995",
  note: "Anyone adversely affected by a violation of the act, the declaration or bylaws has a claim for relief. The section says nothing about attorney fees.",
};
const vacancy: Read = {
  cite: "Alaska Stat. §10.20.101",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=10.20.005&secEnd=10.20.995",
  note: "Unless the articles or bylaws say otherwise, a majority of the remaining directors may fill a vacancy, even if less than a quorum.",
};
const written: Read = {
  cite: "Alaska Stat. §10.20.695",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=10.20.005&secEnd=10.20.995",
  note: "For nonprofit-corporation associations: the board can act without a meeting only by a written consent signed by all directors.",
};
const remove: Read = {
  cite: "Alaska Stat. §34.08.330(g)",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995",
  note: "After notice, unit owners may remove a board member with or without cause by two thirds of those present and entitled to vote at a meeting with a quorum, except one appointed by the developer.",
};
const applies: Read = {
  cite: "Alaska Stat. §34.08.030, §34.08.040",
  url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995",
  note: "Planned communities with a very low capped assessment are subject to only a few sections; only listed sections reach communities created before 1986.",
};
const sale: Read = {
  cite: "Alaska Stat. §18.80.240; 42 U.S.C. §3604",
  url: "https://humanrights.alaska.gov/wp-content/uploads/2017/09/AS-18.80-for-web.pdf",
  note: "Refusing to sell or rent real property because of sex, marital status, pregnancy, race, religion, disability, color or national origin is unlawful.",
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
  "b-fine-without-hearing": fine,
  "sweep:demand-fine-hearing": fine,
  "expired-seats-election": holdover,
  "sweep:overdue-election": holdover,
  "sweep:court-or-members-call-meeting": members,
  "c-26": null, // 非营利法没有法院下令开会这一条，10.06.405 是营利公司法
  "sweep:records-court-order": null, // 10.20.131 只给查阅权，没有法院令和费用；10.06.430 是营利公司法
  "sweep:director-inspects-books": null, // 10.06.450 是营利公司法
  "sweep:director-conflict": null, // 10.06.478 是营利公司法，34.08.330(a) 只写董事的受信义务
  "developer-must-hand-over": dev,
  "end-developer-contract": devk,
  "sweep:old-manager-must-hand-over": handback,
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
  "sweep:old-dues-lien-expired": lien3,
  "sweep:notice-before-collection": null, // 库里只有老公寓法的断水电前通知，不是催收前通知
  "c-45": enforce,
  "sweep:enforce-it-yourself": enforce,
  "sweep:remaining-directors-fill-seats": vacancy,
  "c-35": written,
  "sweep:directors-written-consent": written,
  "sweep:remove-directors-by-vote": remove,
  "c-21": applies,
  "sweep:disability-accommodation": fha,
  "sweep:tenant-buyer-discrimination": sale,
};

export default { state: "Alaska", table } satisfies StateRead;
