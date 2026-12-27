// 西弗吉尼亚：逐条对过法条库原文（2026-12-27）。36B 是统一法，主要管 1986 年以后设立的社区；12 户以下的小型规划社区大多不适用。
// 库里没有、所以没列：53-8-4（保护令）、29B-1-3（公开记录）、W. Va. C.S.R. 64-4-5（水务操作员）、州卫生部门页面、民事诉讼规则 65。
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
  cite: "W. Va. Code §36B-3-115(b)",
  url: "https://code.wvlegislature.gov/email/36B/",
  note: "Interest on a past-due assessment may not be more than 18 percent a year. This is a cap on interest; it does not set a late-fee amount.",
};
const cert: Read = {
  cite: "W. Va. Code §36B-4-109(b), (c)",
  url: "https://code.wvlegislature.gov/email/36B/",
  note: "The association must give the resale certificate within ten days of an owner's request, and a purchaser is not liable for any unpaid assessment or fee greater than the amount in it.",
};
const solar: Read = {
  cite: "W. Va. Code §36-4-19",
  url: "https://code.wvlegislature.gov/pdf/36/",
  note: "Covers solar only: a restriction in a governing document signed or recorded after the law took effect that effectively prohibits or restricts a solar system is void, unless members voted to set it. Reasonable restrictions and common-area limits are still allowed.",
};
const amend: Read = {
  cite: "W. Va. Code §36B-2-117(b), (c)",
  url: "https://code.wvlegislature.gov/email/36B/",
  note: "An amendment to the declaration takes effect only when recorded. A challenge to a recorded amendment must be brought within one year after recording.",
};
const fine: Read = {
  cite: "W. Va. Code §36B-3-102(a)(11)",
  url: "https://code.wvlegislature.gov/36B-3-102/",
  note: "The association may levy a reasonable fine only after notice and an opportunity to be heard. The section does not itself say what happens to a fine imposed without them.",
};
const conflict: Read = {
  cite: "W. Va. Code §31E-8-860",
  url: "https://code.wvlegislature.gov/email/31e/",
  note: "For nonprofit-corporation associations: a director's deal stands only if the facts were disclosed and disinterested directors or the members approved it in good faith, or the deal is fair to the corporation.",
};
const assent: Read = {
  cite: "W. Va. Code §31E-8-824(d)",
  url: "https://code.wvlegislature.gov/email/31e/",
  note: "For nonprofit-corporation associations: a director present when the board acts is deemed to have agreed unless they object, have a dissent or abstention entered in the minutes, or deliver written notice of it.",
};
const court: Read = {
  cite: "W. Va. Code §31E-7-703",
  url: "https://code.wvlegislature.gov/email/31e/",
  note: "For nonprofit-corporation associations: if no annual meeting was held within the earlier of six months after the fiscal year or fifteen months after the last one, a member can ask the circuit court to order it. The section says nothing about who pays.",
};
const members: Read = {
  cite: "W. Va. Code §31E-7-702(a), §31E-7-703",
  url: "https://code.wvlegislature.gov/email/31e/",
  note: "For nonprofit-corporation associations: members with five percent of the votes (or the bylaw figure) can demand a special meeting; if it is not called within fifteen days they may call it, and a court can order a meeting.",
};
const holdover: Read = {
  cite: "W. Va. Code §31E-8-806(e), §31E-7-703",
  url: "https://code.wvlegislature.gov/email/31e/",
  note: "For nonprofit-corporation associations: a director whose term expired keeps serving until a successor is elected, so they are not removed automatically. A member can ask the circuit court to order an overdue annual meeting.",
};
const dev: Read = {
  cite: "W. Va. Code §36B-3-103(d), (e), (f)",
  url: "https://code.wvlegislature.gov/email/36B-3/",
  note: "Within 60 days after 25% of units are sold, owners elect at least 25% of the board; after 50%, at least one third. Developer control ends no later than 60 days after 75% are sold (or two years after sales or expansion stop), and owners then elect a board that is mostly owners.",
};
const devk: Read = {
  cite: "W. Va. Code §36B-3-105",
  url: "https://code.wvlegislature.gov/email/36B-3/",
  note: "Management and other covered contracts made before the owner-elected board took office can be ended by that board without penalty on 90 days' notice. The section sets no deadline to return records or money.",
};
const budget: Read = {
  cite: "W. Va. Code §36B-3-103(c)",
  url: "https://code.wvlegislature.gov/email/36B-3/",
  note: "The budget is ratified unless a majority of all unit owners (or a larger vote the declaration sets) reject it at the meeting, with or without a quorum. This covers the budget; it is not a vote on each assessment.",
};
const master: Read = {
  cite: "W. Va. Code §36B-3-113(c)",
  url: "https://code.wvlegislature.gov/email/36B/",
  note: "If the required insurance is not reasonably available, the association must promptly notify all unit owners by hand delivery or prepaid mail.",
};
const coi: Read = {
  cite: "W. Va. Code §36B-3-113(g)",
  url: "https://code.wvlegislature.gov/email/36B/",
  note: "On written request the insurer must issue a certificate or memorandum of insurance to a unit owner or lender.",
};
const entry: Read = {
  cite: "W. Va. Code §36B-3-107(a)",
  url: "https://code.wvlegislature.gov/email/36B-3/",
  note: "Each owner must give the association and other owners reasonably necessary access through the unit for maintenance and repair; whoever is responsible for damage caused during access must repair it promptly.",
};
const repair: Read = {
  cite: "W. Va. Code §36B-3-107(a)",
  url: "https://code.wvlegislature.gov/email/36B-3/",
  note: "The association maintains and repairs common elements and each owner their unit, unless the declaration says otherwise. The section sets no deadline.",
};
const insured: Read = {
  cite: "W. Va. Code §36B-3-113(h)",
  url: "https://code.wvlegislature.gov/email/36B/",
  note: "Damaged property that the association must insure has to be repaired or replaced promptly, with stated exceptions such as an 80 percent owner vote not to rebuild.",
};
const reinstate: Read = {
  cite: "W. Va. Code §31E-13-1320, §31E-13-1322",
  url: "https://code.wvlegislature.gov/email/31e/",
  note: "For nonprofit-corporation associations: an administratively dissolved corporation may apply for reinstatement within two years, and reinstatement relates back to the dissolution date.",
};
const receiver: Read = {
  cite: "W. Va. Code §31E-13-1330, §31E-13-1331",
  url: "https://code.wvlegislature.gov/email/31e/",
  note: "A receiver or custodian is available only inside a court proceeding to dissolve the nonprofit corporation, for example by a member or director on deadlock or illegal or oppressive conduct.",
};
const lien3: Read = {
  cite: "W. Va. Code §36B-3-116(d), (e)",
  url: "https://code.wvlegislature.gov/36B-3-116/",
  note: "A lien for unpaid assessments is extinguished unless enforcement proceedings start within three years after the full amount becomes due. A separate lawsuit for the money is not ended by this subsection.",
};
const liennotice: Read = {
  cite: "W. Va. Code §36B-3-116(h)",
  url: "https://code.wvlegislature.gov/36B-3-116/",
  note: "To perfect and keep its lien the association must give the owner notice by service or by registered or certified mail, and record a notice to bind later buyers. It is not a general notice required before every collection step.",
};
const enforce: Read = {
  cite: "W. Va. Code §36B-4-117",
  url: "https://code.wvlegislature.gov/36B-4-117/",
  note: "Anyone adversely affected by a violation of the act, the declaration or bylaws has a claim for relief; the court may award reasonable attorney's fees.",
};
const vacancy: Read = {
  cite: "W. Va. Code §31E-8-811(a)",
  url: "https://code.wvlegislature.gov/email/31e/",
  note: "If fewer directors than a quorum remain, a majority of those remaining may fill the vacancy, unless the articles provide otherwise.",
};
const written: Read = {
  cite: "W. Va. Code §31E-8-821",
  url: "https://code.wvlegislature.gov/email/31e/",
  note: "For nonprofit-corporation associations: the board can act without a meeting only if every director signs a written consent, unless the articles or bylaws provide otherwise.",
};
const remove: Read = {
  cite: "W. Va. Code §36B-3-103(g)",
  url: "https://code.wvlegislature.gov/email/36B-3/",
  note: "Unit owners, by two thirds of those present and entitled to vote at a meeting with a quorum, may remove a board member with or without cause, except one appointed by the developer.",
};
const dirbooks: Read = {
  cite: "W. Va. Code §31E-15-1505",
  url: "https://code.wvlegislature.gov/email/31e/",
  note: "A director may inspect and copy the books and records for director duties; if refused, the circuit court may order it at the corporation's expense.",
};
const applies: Read = {
  cite: "W. Va. Code §36B-1-201, §36B-1-203",
  url: "https://code.wvlegislature.gov/email/36B/",
  note: "The act applies to communities created after it took effect; a planned community of 12 or fewer units with no development rights, or with a very low capped assessment, is subject to only a few sections.",
};

const table: Record<string, Read | null> = {
  "late-fee-cap": interest,
  "c-18": interest,
  "sweep:board-late-fees": interest,
  "certificate-blocks-old-debt": cert,
  "sweep:resale-certificate-binds": cert,
  "restriction-unenforceable": solar,
  "amendment-not-recorded": amend,
  "c-12": amend,
  "sweep:unrecorded-amendment": amend,
  "fine-needs-hearing": fine,
  "b-fine-without-hearing": fine,
  "c-09": fine,
  "sweep:demand-fine-hearing": fine,
  "director-conflict": conflict,
  "sweep:director-conflict": conflict,
  "silence-counts-as-assent": assent,
  "sweep:record-your-dissent": assent,
  "court-orders-meeting": court,
  "b-court-orders-meeting": court,
  "c-26": court,
  "tell-owners-what-failure-costs": court,
  "sweep:court-or-members-call-meeting": members,
  "expired-seats-election": holdover,
  "sweep:overdue-election": holdover,
  "developer-must-hand-over": dev,
  "end-developer-contract": devk,
  "sweep:old-manager-must-hand-over": null, // 3-105 只让解约，没有交还钱和记录的期限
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
  "sweep:court-receiver": receiver,
  "sweep:old-dues-lien-expired": lien3,
  "sweep:notice-before-collection": liennotice,
  "c-45": enforce,
  "sweep:enforce-it-yourself": enforce,
  "sweep:remaining-directors-fill-seats": vacancy,
  "c-35": written,
  "sweep:directors-written-consent": written,
  "sweep:remove-directors-by-vote": remove,
  "sweep:director-inspects-books": dirbooks,
  "c-21": applies,
  "sweep:disability-accommodation": fha,
  "sweep:tenant-buyer-discrimination": fhaSale,
};

export default { state: "West Virginia", table } satisfies StateRead;
