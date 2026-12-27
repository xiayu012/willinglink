// 科罗拉多的招：只有这张表里的才算“对着原文看过”（2026-12-27 对着法条库 fretgone.law_passage 里的条文看的）。
// rows/ 里标着科罗拉多 read: true、但不在表里的，一律当没读过。null = 原文不支持这一招，科罗拉多删掉。
// 小区法是 C.R.S. 38-33.3（1992-07-01 以前成立的和很小的小区只适用一部分，§116、§117）。
// 库里没读到原文所以不在表里：13-27-106、13-14-104.5、24-72、25-9、CR 65、州卫生部门网页、7-90 停权后果、
// 以及前物业交还记录的 45 天（HB26-1099，库里那份是坏的 .docx）。
import type { Read, StateRead } from "./index";

const ccioa = "https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3";
const nfp = "https://www.hopb.co/colorado-revised-nonprofit-corporation-act-title-7-articles-121-137";
const court127 = "https://colorado.public.law/statutes/crs_7-127-103";
const solarUrl = "https://olls.info/crs/crs2026-title-38.pdf";

const fine: Read = { cite: "C.R.S. §38-33.3-209.5(2)", url: ccioa, note: "No fine unless the association has adopted and follows a written fine policy with notice and an opportunity to be heard before an impartial decision maker. The statute sets no day limit to ask for the hearing." };
const cure: Read = { cite: "C.R.S. §38-33.3-209.5(1.7)(b)", url: ccioa, note: "Except for violations that threaten health or safety (72 hours to cure), written notice by certified mail gives 30 days to cure before any fine, fines total at most $500 per violation, and no daily fines. Legal action needs two 30-day cure periods. Curing and saying so with photos counts from the day the notice is sent." };
const finesLien: Read = { cite: "C.R.S. §38-33.3-209.5(8)(c)", url: ccioa, note: "The association may not foreclose an assessment lien if the debt is only fines, or collection costs and attorney fees tied only to fines. It does not say a lien cannot be recorded." };
const late: Read = { cite: "C.R.S. §38-33.3-209.5(1.7)(b)(I), (8)(a)", url: ccioa, note: "No daily late fees, and interest on unpaid assessments, fines or fees may not exceed 8% a year." };
const threshold: Read = { cite: "C.R.S. §38-33.3-316(11)(a)", url: ccioa, note: "The lien may be foreclosed only if the balance equals or exceeds 6 months of common expense assessments and the board authorized action against that specific unit by a recorded vote." };
const plan: Read = { cite: "C.R.S. §38-33.3-316.3(2), 38-33.3-209.5(7)", url: ccioa, note: "The association must make a good-faith effort to set up a payment plan of at least 18 months, and before judicial foreclosure must offer it in writing. Not for an owner who already had one, or a non-occupant who got the unit through foreclosure." };
const collectNotice: Read = { cite: "C.R.S. §38-33.3-209.5(1.7)(a), (5)(a)(V)", url: ccioa, note: "Before a collection agency or lawyer: a certified-mail notice with the total and how it was figured, payment plan information, a ledger contact and 30 days, plus another contact, and a recorded majority vote of the board." };
const statement: Read = { cite: "C.R.S. §38-33.3-316(8)", url: ccioa, note: "On written request (hand delivery or certified mail to the registered agent) the association must give a statement of unpaid assessments within 14 days; it binds the association. If none is given, it cannot assert a lien for assessments due at the request date. Covers unpaid assessments only." };
const recorded: Read = { cite: "C.R.S. §38-33.3-217(3)", url: ccioa, note: "An amendment to the declaration takes effect only when recorded." };
const tooLate: Read = { cite: "C.R.S. §38-33.3-123(2)", url: ccioa, note: "A suit to enforce a building restriction, or to force removal of a building or improvement, must start within 1 year after the one suing knew or should have known of the violation." };
const conflict: Read = { cite: "C.R.S. §7-128-501, 38-33.3-310.5", url: ccioa, note: "A deal with a director is protected from challenge on that ground only if disclosed and approved by disinterested directors or members, or shown to be fair. The association must have a conflict-of-interest policy (209.5(4))." };
const dissent: Read = { cite: "C.R.S. §7-128-205(5)", url: nfp, note: "Incorporated associations: a director present is deemed to agree unless they object at the start, ask at the time that the dissent be minuted, or get written dissent to the presiding officer before adjournment or to the corporation promptly after." };
const meeting: Read = { cite: "C.R.S. §7-127-103", url: court127, note: "Nonprofit associations: if no annual meeting was held within the earlier of 6 months after the fiscal year or 15 months after the last one, any voting member may ask the district court to order it (also when a proper special-meeting demand is ignored for 30 days). The section does not make the association pay the owner's costs." };
const elections: Read = { cite: "C.R.S. §38-33.3-303(3)(a), 38-33.3-308(1)", url: ccioa, note: "Owners meet at least once a year and the board may not elect its own members (except to fill a vacancy) or set their terms. Expired terms do not remove anyone automatically." };
const developer: Read = { cite: "C.R.S. §38-33.3-303(6)-(7)", url: ccioa, note: "Owners elect at least 25% of the board within 60 days after 25% of units are conveyed and one third after 50%; when developer control ends, a board with an owner majority." };
const budget: Read = { cite: "C.R.S. §38-33.3-303(4)(a)", url: ccioa, note: "The budget is approved unless a majority of all owners (or a larger share if the declaration says) vetoes it at the noticed meeting, quorum or not; if vetoed, the last budget not vetoed continues. Some communities formed before July 1, 1992 are excepted. This is about the budget." };
const records: Read = { cite: "C.R.S. §38-33.3-317(4.5)", url: ccioa, note: "Send the request by certified mail, return receipt, with any fees. If records are not allowed within 30 days, the association owes $50 a day from the 11th business day after receipt, up to $500 or actual damages, whichever is greater." };
const sun: Read = { cite: "C.R.S. §38-30-168(2)(a)", url: solarUrl, note: "A renewable energy device application (solar, wind, geothermal, heat pump) not denied or returned for changes within 60 days is deemed approved. Nothing here gives a right to put it on common elements or someone else's property." };
const energy: Read = { cite: "C.R.S. §38-30-168; 38-33.3-106.5", url: ccioa, note: "A covenant that effectively prohibits renewable energy devices is void; aesthetic rules may not raise cost or cut performance by more than 10%. Xeriscape and drought-tolerant landscaping on the owner's own ground may not be banned (design rules allowed). Emergency-service vehicles required at home for the job have separate protection." };
const vehicle: Read = { cite: "C.R.S. §38-33.3-106.5(1)(d)", url: ccioa, note: "Only an emergency-service vehicle that the occupant's job requires to be kept at home, meeting the statute's criteria; other work or utility vehicles are not covered." };
const street: Read = { cite: "C.R.S. §38-33.3-106.5(1)(d.5)", url: ccioa, note: "The association may not ban use of a public right-of-way that follows local rules, or require it to be used a certain way." };
const insurance: Read = { cite: "C.R.S. §38-33.3-313(8)", url: ccioa, note: "The insurer must issue a certificate to any unit owner who asks, and may not cancel or refuse renewal until 30 days after mailing notice (unless another statute provides otherwise)." };
const fidelity: Read = { cite: "C.R.S. §38-33.3-313(10)", url: ccioa, note: "If an owner or employee of an association with 30 or more units handles its money, it must carry fidelity insurance, as reasonably available, of at least 2 months' assessments plus reserves. The statute does not say a single director may file the loss; read the policy for who may give notice and by when." };
const access: Read = { cite: "C.R.S. §38-33.3-307(1)", url: ccioa, note: "Each owner must give the association and other owners access through their unit reasonably necessary for maintenance and repair; whoever is responsible for damage, or a strong likelihood of it, pays for prompt repair." };
const duty: Read = { cite: "C.R.S. §38-33.3-307(1)", url: ccioa, note: "Unless the declaration or insurance rules say otherwise, the association maintains and repairs common elements and each owner their unit. No statutory start date." };

const table: Record<string, Read | null> = {
  // 罚款、费用、催收、留置权
  "fine-needs-hearing": fine, "b-fine-without-hearing": fine, "c-09": fine, "sweep:demand-fine-hearing": fine,
  "b-fine-over-legal-cap": cure, "c-07": cure, "c-08": cure, "sweep:cured-so-no-fine": cure, "sweep:hearing-notice-too-short": cure,
  "fines-only-lien": finesLien, "b-lien-for-fines-only": finesLien, "c-06": finesLien, "sweep:fines-cannot-foreclose": finesLien,
  "late-fee-cap": late, "c-18": late, "sweep:board-late-fees": late,
  "foreclosure-threshold": threshold,
  "sweep:foreclosure-preconditions": { ...threshold, cite: "C.R.S. §38-33.3-316(11), 38-33.3-316.3(3.5)", note: threshold.note + " No foreclosure while the owner is keeping a required payment plan." },
  "payment-plan-first": plan,
  "late-notice-before-fees": collectNotice, "sweep:notice-before-collection": collectNotice,
  "sweep:board-vote-before-collection": { cite: "C.R.S. §38-33.3-209.5(1.7)(a)(II)", url: ccioa, note: "A delinquent account goes to a collection agency or lawyer only if a majority of the board votes for it in a recorded vote at a meeting; a manager may not refer it on its own." },
  "sweep:no-fees-before-hearing": { cite: "C.R.S. §38-33.3-209.5(3), 38-33.3-316(7)(b)", url: ccioa, note: "If fact-finding shows the owner is not responsible, none of the association's costs or attorney fees may be charged to them; fees in a lien suit may not include those incurred before the required delinquency notices. It does not ban every fee before a hearing." },
  "sweep:board-collection-costs": { cite: "C.R.S. §38-33.3-123(1)(a)", url: ccioa, note: "The association may require actual collection costs and reasonable attorney fees without suing; attorney fees are capped at the lesser of $5,000 or 50% of the amount owed." },
  "sweep:old-dues-lien-expired": { cite: "C.R.S. §38-33.3-316(5)", url: ccioa, note: "A lien for unpaid assessments is extinguished unless proceedings to enforce it start within 6 years after the full amount becomes due. It speaks of the lien, not the personal debt." },
  "certificate-blocks-old-debt": statement, "sweep:resale-certificate-binds": statement,
  "owners-vote-down-assessment": budget, "sweep:vote-down-budget": budget,
  "deductible-needs-basis": { cite: "C.R.S. §38-33.3-313(6)", url: ccioa, note: "An association that settles a property claim may charge the deductible to unit owners who negligently caused the loss or who benefit from the repair. Ask which ground it relies on." },
  // 记录、文件、过期时效
  "c-01": records, "sweep:records-daily-penalty": records,
  "sweep:records-court-order": { ...records, cite: "C.R.S. §38-33.3-317(4.5), 38-33.3-123(1)(b)", note: records.note + " An owner adversely affected by a violation may also claim collection costs and reasonable attorney fees." },
  "amendment-not-recorded": recorded, "c-12": recorded, "sweep:unrecorded-amendment": recorded,
  "too-late-to-force-removal": tooLate, "b-too-late-to-enforce": tooLate, "c-13": tooLate, "sweep:too-late-to-force-removal": tooLate,
  "c-21": { cite: "C.R.S. §38-33.3-116", url: ccioa, note: "Newer (since July 1, 1992) planned communities and cooperatives of 20 units or fewer with no development rights, and certain low-expense ones, are subject only to a few sections unless the declaration opts in." },
  "sweep:internal-dispute-process": { cite: "C.R.S. §38-33.3-124", url: ccioa, note: "Every association must have a written policy for disputes with owners and give a copy on request; mediation or arbitration happens by agreement." },
  // 太阳能、园艺、车、街道、公共区域
  "solar-no-answer": sun, "sweep:solar-approval-by-silence": sun,
  "sweep:approval-by-silence": { ...sun, note: "Only for renewable energy devices: not denied or returned within 60 days means approved. No general rule for other applications." },
  "restriction-unenforceable": energy,
  "sweep:water-wise-yard-allowed": { cite: "C.R.S. §38-33.3-106.5(1)(i), (i.5)", url: ccioa, note: "The association may not prohibit xeriscape, nonvegetative turf or drought-tolerant ground cover on property the owner is responsible for; design rules are allowed, and artificial turf may be limited to back yards. Scope differs for attached and detached homes." },
  "c-15": vehicle, "sweep:work-vehicle-allowed": vehicle,
  "c-16": street, "sweep:public-street-not-theirs": street,
  "c-47": { cite: "C.R.S. §38-33.3-302.5", url: ccioa, note: "The association may not unreasonably restrict owners' access to or enjoyment of common elements; reasonable rules and safety limits during work are allowed." },
  // 董事、开会、选举、开发商
  "director-conflict": conflict, "sweep:director-conflict": conflict,
  "silence-counts-as-assent": dissent, "sweep:record-your-dissent": dissent,
  "court-orders-meeting": meeting, "b-court-orders-meeting": meeting, "c-26": meeting,
  "sweep:court-or-members-call-meeting": { cite: "C.R.S. §38-33.3-308(1), 7-127-103", url: ccioa, note: "Owners with 20% of the votes (or less if the bylaws say) may call a special owners' meeting; a court may order an overdue meeting of a nonprofit association. Neither makes the association pay." },
  "tell-owners-what-failure-costs": { ...meeting, note: meeting.note + " Whatever a court case costs the association comes out of dues." },
  "expired-seats-election": elections, "sweep:overdue-election": elections,
  "sweep:remove-directors-by-vote": { cite: "C.R.S. §38-33.3-303(8)", url: ccioa, note: "Owners may remove any director (not one appointed by the developer or elected by a class) by 67% of those present and voting at a meeting with a quorum." },
  "sweep:remaining-directors-fill-seats": { cite: "C.R.S. §7-128-110(1)", url: nfp, note: "Nonprofit associations: unless the bylaws say otherwise, the board may fill a vacancy, and directors fewer than a quorum may do it by a majority of those remaining." },
  "c-35": { cite: "C.R.S. §7-128-202", url: nfp, note: "For directors: a director who does not answer a written consent notice counts as abstaining, not yes, but the action can still pass on enough written votes. To stop it, demand in writing that action not be taken without a meeting." },
  "sweep:directors-written-consent": { cite: "C.R.S. §7-128-202", url: nfp, note: "Unless the bylaws say otherwise, directors may act without a meeting after written notice to all: enough written yes votes pass it if no director demands in writing that it wait for a meeting." },
  "developer-must-hand-over": developer,
  "end-developer-contract": { cite: "C.R.S. §38-33.3-305", url: ccioa, note: "Once the owner-elected board takes office, the association may end, without penalty on 90 days' notice, management contracts made before then and contracts with the developer." },
  // 保险、修理、接管
  "b-tell-fidelity-insurer": fidelity, "sweep:fidelity-bond-claim": fidelity,
  "b-master-insurance-lapsed": { cite: "C.R.S. §38-33.3-313(3)", url: ccioa, note: "If required insurance is not reasonably available, or is cancelled or not renewed without replacement, the association must promptly give notice to all unit owners." },
  "b-certificate-from-insurer": insurance, "sweep:certificate-from-insurer": insurance,
  "b-access-to-fix-leak": access, "c-44": access, "sweep:right-of-entry-for-leak": access, "sweep:restore-after-entry": access,
  "sweep:who-must-repair": duty, "c-43": duty,
  "sweep:insured-damage-repair": { cite: "C.R.S. §38-33.3-313(9)", url: ccioa, note: "Damaged property the association must insure has to be repaired or replaced promptly, unless the community is terminated, repair would be illegal, 67% of owners vote not to rebuild, or a lender rightfully takes the proceeds before any unit is sold." },
  "sweep:court-receiver": { cite: "C.R.S. §7-134-303", url: nfp, note: "Only inside a court case to dissolve a nonprofit association may the court appoint a receiver or custodian to manage it." },
  "sweep:towing-rules-check": { cite: "C.R.S. §40-10.1-405(3)", url: "https://colorado.public.law/statutes/crs_40-10.1-405", note: "A nonconsensual tow from private property needs authorization; from a parking space or common lot it generally needs 24 hours' written notice first, with exceptions (repeat notices, blocked access and others listed). The tower must photograph the reason." },
  // 联邦
  "sweep:disability-accommodation": { cite: "42 U.S.C. §3604(f)(3), §3613(a)(1)(A)", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3613.htm" },
  "sweep:tenant-buyer-discrimination": { cite: "42 U.S.C. §3604", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3604.htm", note: "Refusing to sell or rent because of race, color, religion, sex, familial status, national origin or disability is unlawful." },
};

export default { state: "Colorado", table } satisfies StateRead;
