// 俄勒冈：照法条库里的原文逐条核对。没列出来的还是 read: false：
// b-protective-order, sweep:harassment-order: ORS §30.866
// c-05, sweep:ask-the-agency-for-records: ORS §192.314
// c-25, sweep:emergency-court-order: ORCP 79
// c-02, sweep:records-court-order: 没读到法院令条文
// sweep:report-water-sewage, sweep:report-unlicensed-operator: 机构/ORS 448
// c-43: 没读到限期开工的条文
// c-47: §100.540(1) 撑不起
// sweep:internal-dispute-process: §100.405 调解那段没读到
// sweep:foreclosure-preconditions: 没读到最低金额
// sweep:director-inspects-books: §65.771 只讲保存记录
import type { Read, StateRead } from "./index";

const table: Record<string, Read | null> = {
  "late-fee-cap": { cite: "ORS §94.630(1)(n); §100.405(4)(k)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "No dollar cap: late charges must follow a schedule in the declaration or bylaws, or a board resolution delivered to owners." },
  "c-18": { cite: "ORS §94.630(1)(n); §100.405(4)(k)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "No dollar cap: late charges must follow a schedule in the declaration or bylaws, or a board resolution delivered to owners." },
  "sweep:board-late-fees": { cite: "ORS §94.630(1)(n); §100.405(4)(k)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "No dollar cap: late charges must follow a schedule in the declaration or bylaws, or a board resolution delivered to owners." },
  "sweep:board-collection-costs": { cite: "ORS §94.630(1)(n); §100.405(4)(k)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "Attorney fees related to collecting assessments; nothing read about other collection fees." },
  "fine-needs-hearing": { cite: "ORS §94.630(1)(n); §100.405(4)(k)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "Written notice and an opportunity to be heard before a fine, on a delivered fine schedule." },
  "b-fine-without-hearing": { cite: "ORS §94.630(1)(n); §100.405(4)(k)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "Written notice and an opportunity to be heard before a fine, on a delivered fine schedule." },
  "c-09": { cite: "ORS §94.630(1)(n); §100.405(4)(k)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "Written notice and an opportunity to be heard before a fine, on a delivered fine schedule." },
  "sweep:demand-fine-hearing": { cite: "ORS §94.630(1)(n); §100.405(4)(k)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "Written notice and an opportunity to be heard before a fine, on a delivered fine schedule." },
  "certificate-blocks-old-debt": { cite: "ORS §94.712(2)(b); §100.475(3)(b)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html", note: "Voluntary sale: the buyer is not liable for the seller's unpaid assessments left out of the board's written statement." },
  "sweep:resale-certificate-binds": { cite: "ORS §94.712(2)(b); §100.475(3)(b)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html", note: "Voluntary sale: the buyer is not liable for the seller's unpaid assessments left out of the board's written statement." },
  "restriction-unenforceable": { cite: "ORS §§94.778, 94.779", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "Planned communities: solar bans are void (with exceptions); irrigation requirements are void during a declared drought." },
  "sweep:water-wise-yard-allowed": { cite: "ORS §94.779", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "Planned communities; applies while a drought declaration, finding or ordinance is in effect." },
  "amendment-not-recorded": { cite: "ORS §100.135(2)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html", note: "Condominium only." },
  "c-12": { cite: "ORS §100.135(2)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html", note: "Condominium only." },
  "sweep:unrecorded-amendment": { cite: "ORS §100.135(2)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html", note: "Condominium only." },
  "silence-counts-as-assent": { cite: "ORS §94.641; §100.419", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "A director present is presumed to assent unless they vote against, or abstain because of a claimed conflict." },
  "sweep:record-your-dissent": { cite: "ORS §94.641; §100.419", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "A director present is presumed to assent unless they vote against, or abstain because of a claimed conflict." },
  "director-calls-board-meeting": { cite: "ORS §65.344(3)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors065.html", note: "Unless the articles or bylaws say otherwise." },
  "court-orders-meeting": { cite: "ORS §65.207", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors065.html", note: "Nonprofit associations. No annual meeting within 15 months (or six months after the fiscal year ends); the court may summarily order one; the section covers attorney fees." },
  "b-court-orders-meeting": { cite: "ORS §65.207", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors065.html", note: "Nonprofit associations. No annual meeting within 15 months (or six months after the fiscal year ends); the court may summarily order one; the section covers attorney fees." },
  "c-26": { cite: "ORS §65.207", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors065.html", note: "Nonprofit associations. No annual meeting within 15 months (or six months after the fiscal year ends); the court may summarily order one; the section covers attorney fees." },
  "sweep:court-or-members-call-meeting": { cite: "ORS §65.207", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors065.html", note: "Nonprofit associations. No annual meeting within 15 months (or six months after the fiscal year ends); the court may summarily order one; the section covers attorney fees." },
  "tell-owners-what-failure-costs": { cite: "ORS §§65.207, 94.642", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors065.html" },
  "receiver-for-empty-board": { cite: "ORS §94.642; §100.418", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "Vacancies leaving no quorum; 45 days' certified-mail notice before asking the circuit court." },
  "c-34": { cite: "ORS §94.642; §100.418", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "Vacancies leaving no quorum; 45 days' certified-mail notice before asking the circuit court." },
  "sweep:court-receiver": { cite: "ORS §94.642; §100.418", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "Vacancies leaving no quorum; 45 days' certified-mail notice before asking the circuit court." },
  "developer-must-hand-over": { cite: "ORS §94.604; §§100.200(2), 100.210", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html", note: "Condo declarant control ends no later than 3 years or 75% sold (7 years if staged). Planned communities: a transitional advisory committee at 50%, which is not board seats." },
  "end-developer-contract": { cite: "ORS §94.700(3); §100.485(3)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "30 days' written notice, no penalty; condos must give it within 60 days after the turnover meeting. No deadline for returning records was read." },
  "sweep:old-manager-must-hand-over": { cite: "ORS §94.700(3); §100.485(3)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "30 days' written notice, no penalty; condos must give it within 60 days after the turnover meeting. No deadline for returning records was read." },
  "deductible-needs-basis": { cite: "ORS §100.435(6)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html", note: "Condominiums created before September 27, 2007 whose documents are silent: the board needs a resolution." },
  "b-ev-may-not-prohibit": { cite: "ORS §94.762", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "Planned communities: may not prohibit; a completed application must be approved within 60 days." },
  "sweep:ev-charger-deadline": { cite: "ORS §94.762", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "Planned communities: may not prohibit; a completed application must be approved within 60 days." },
  "b-tell-fidelity-insurer": null, // the statute requires a fidelity bond; no duty on a director to notify the insurer
  "sweep:fidelity-bond-claim": { cite: "ORS §94.675(7); §100.435(12)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "The association must maintain fidelity bond coverage for everyone with access to funds." },
  "b-access-to-fix-leak": { cite: "ORS §100.540(4)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html", note: "Condominium; entry by persons the association authorizes." },
  "c-44": { cite: "ORS §100.540(4)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html", note: "Condominium; entry by persons the association authorizes." },
  "sweep:right-of-entry-for-leak": { cite: "ORS §100.540(4)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html", note: "Condominium; entry by persons the association authorizes." },
  "sweep:who-must-repair": { cite: "ORS §100.540(2)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html", note: "Condominium, unless the declaration or bylaws say otherwise." },
  "sweep:insured-damage-repair": { cite: "ORS §100.605(2)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html", note: "Condominium: repair unless the documents say otherwise or 60% of owners agree not to." },
  "b-suspended-association": { cite: "ORS §65.654", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors065.html", note: "Reinstatement within five years of administrative dissolution." },
  "b-bid-at-foreclosure": { cite: "ORS §100.460", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html", note: "Condominium; unless the declaration prohibits it." },
  "c-45": { cite: "ORS §100.545", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html", note: "Condominium: an aggrieved owner may sue." },
  "sweep:enforce-it-yourself": { cite: "ORS §100.545", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html", note: "Condominium: an aggrieved owner may sue." },
  "c-35": { cite: "ORS §65.341(1)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors065.html", note: "Every director must sign a written consent." },
  "sweep:directors-written-consent": { cite: "ORS §65.341(1)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors065.html", note: "Every director must sign a written consent." },
  "sweep:remaining-directors-fill-seats": { cite: "ORS §65.334(1)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors065.html", note: "Unless the articles or bylaws say otherwise." },
  "sweep:remove-directors-by-vote": { cite: "ORS §94.640(6); §65.324", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "Planned community: majority of owners present at a meeting with a quorum, after the director is given a chance to be heard." },
  "sweep:director-conflict": { cite: "ORS §65.361", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors065.html", note: "A conflicted transaction is not voidable if the statutory conditions (disclosure and approval, or fairness) are met." },
  "sweep:presuit-offer": { cite: "ORS §94.630(4)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "Planned communities: offer the county dispute resolution program in writing before litigation." },
  "c-24": { cite: "ORS §94.630(4)", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html", note: "Planned communities: offer the county dispute resolution program in writing before litigation." },
  "sweep:old-dues-lien-expired": { cite: "ORS §100.450", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html", note: "Condominium: the lien lasts no more than six years from the due date." },
  "sweep:towing-rules-check": { cite: "ORS §98.812", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors098.html" },
  "sweep:disability-accommodation": { cite: "42 U.S.C. §3604(f)(3), §3613(a)(1)(A)", url: "https://www.law.cornell.edu/uscode/text/42/3613" },
  "sweep:tenant-buyer-discrimination": { cite: "42 U.S.C. §3604", url: "https://www.law.cornell.edu/uscode/text/42/3604", note: "Refusing to sell or rent because of race, color, religion, sex, familial status, national origin or disability is unlawful." },
  "c-36": null, // §100.410(5)(b) only needs 75% to adopt pet restrictions; nothing grandfathers a pet
  "sweep:keep-existing-pet": null, // §100.410(5)(b) only needs 75% to adopt pet restrictions; nothing grandfathers a pet
};

export default { state: "Oregon", table } satisfies StateRead;
