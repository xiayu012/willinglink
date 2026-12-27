// 内华达：照法条库里的原文逐条核对。没列出来的还是 read: false：
// late-fee-cap, c-18, sweep:board-late-fees: 滞纳金上限没找到原句
// neighbor-statements: NRS §53.045
// c-05, sweep:ask-the-agency-for-records: NRS §239.010
// b-protective-order, sweep:harassment-order: NRS §200.591
// c-25, sweep:emergency-court-order: Rule 65
// sweep:report-water-sewage, sweep:report-unlicensed-operator: 机构/行政规则
// c-41: §116.335 没读到费用上限
// c-43, sweep:court-receiver: 只看到酒店式公寓的 116B
// sweep:director-inspects-books: §82.181 是成员查阅
// sweep:towing-rules-check: 没读
import type { Read, StateRead } from "./index";

const table: Record<string, Read | null> = {
  "late-notice-before-fees": { cite: "NRS §116.31162(4)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "60 days past due, then the fee schedule, a repayment plan and notice of the right to a hearing, then 30 more days." },
  "sweep:notice-before-collection": { cite: "NRS §116.31162(4)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "60 days past due, then the fee schedule, a repayment plan and notice of the right to a hearing, then 30 more days." },
  "fines-only-lien": { cite: "NRS §116.31162(6)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "No foreclosure sale for a fine unless the violation is an imminent health or safety threat, or it is a construction-schedule penalty." },
  "b-lien-for-fines-only": { cite: "NRS §116.31162(6)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "No foreclosure sale for a fine unless the violation is an imminent health or safety threat, or it is a construction-schedule penalty." },
  "c-06": { cite: "NRS §116.31162(6)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "No foreclosure sale for a fine unless the violation is an imminent health or safety threat, or it is a construction-schedule penalty." },
  "sweep:fines-cannot-foreclose": { cite: "NRS §116.31162(6)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "No foreclosure sale for a fine unless the violation is an imminent health or safety threat, or it is a construction-schedule penalty." },
  "certificate-blocks-old-debt": { cite: "NRS §116.4109; §116.3116(13)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "If the resale documents are not furnished within 10 days the buyer is not liable for the delinquent assessment; the written statement of unpaid assessments binds the association." },
  "sweep:resale-certificate-binds": { cite: "NRS §116.4109; §116.3116(13)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "If the resale documents are not furnished within 10 days the buyer is not liable for the delinquent assessment; the written statement of unpaid assessments binds the association." },
  "restriction-unenforceable": { cite: "NRS §§116.330, 116.350", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Drought-tolerant landscaping and listed utility, police and emergency work vehicles." },
  "sweep:water-wise-yard-allowed": { cite: "NRS §116.330", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Plans must be submitted for review first." },
  "sweep:work-vehicle-allowed": { cite: "NRS §116.350", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Only the listed utility-service, law-enforcement and emergency vehicles." },
  "c-15": { cite: "NRS §116.350", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Only the listed utility-service, law-enforcement and emergency vehicles." },
  "c-16": { cite: "NRS §116.350(1)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Only communities that are not gated or access-controlled." },
  "sweep:public-street-not-theirs": { cite: "NRS §116.350(1)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Only communities that are not gated or access-controlled." },
  "rule-never-filed": { cite: "NRS §116.31031(4)(a)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "No fine unless the owner got written notice of the rule at least 30 days before the violation. Nothing read about recording rules." },
  "c-11": { cite: "NRS §116.31031(4)(a)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "No fine unless the owner got written notice of the rule at least 30 days before the violation. Nothing read about recording rules." },
  "sweep:unrecorded-rule": { cite: "NRS §116.31031(4)(a)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "No fine unless the owner got written notice of the rule at least 30 days before the violation. Nothing read about recording rules." },
  "amendment-not-recorded": { cite: "NRS §116.2117(3)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116" },
  "c-12": { cite: "NRS §116.2117(3)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116" },
  "sweep:unrecorded-amendment": { cite: "NRS §116.2117(3)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116" },
  "fine-needs-hearing": { cite: "NRS §116.31031(4)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Written notice with the amount, hearing date and a photo where possible, and a chance to cure or contest." },
  "b-fine-without-hearing": { cite: "NRS §116.31031(4)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Written notice with the amount, hearing date and a photo where possible, and a chance to cure or contest." },
  "c-09": { cite: "NRS §116.31031(4)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Written notice with the amount, hearing date and a photo where possible, and a chance to cure or contest." },
  "sweep:demand-fine-hearing": { cite: "NRS §116.31031(4)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Written notice with the amount, hearing date and a photo where possible, and a chance to cure or contest." },
  "sweep:cured-so-no-fine": { cite: "NRS §116.31031(4)(b)(2)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "The owner must get a reasonable opportunity to cure or to contest." },
  "c-08": { cite: "NRS §116.31031(4)(b)(2)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "The owner must get a reasonable opportunity to cure or to contest." },
  "c-42": { cite: "NRS §116.31031(4)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "The owner and, if different, the person to be fined both get the notice and the chance to contest." },
  "sweep:tenant-must-be-heard": { cite: "NRS §116.31031(4)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "The owner and, if different, the person to be fined both get the notice and the chance to contest." },
  "b-fine-over-legal-cap": { cite: "NRS §116.31031(1)(b)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Unless there is an imminent health or safety threat: at most $100 per violation and $1,000 per hearing." },
  "c-07": { cite: "NRS §116.31031(1)(b)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Unless there is an imminent health or safety threat: at most $100 per violation and $1,000 per hearing." },
  "no-lockout-for-dues": { cite: "NRS §116.31031(1)(a)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "A suspension cannot stop vehicle or pedestrian access to the unit, including parking." },
  "sweep:cannot-block-home-access": { cite: "NRS §116.31031(1)(a)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "A suspension cannot stop vehicle or pedestrian access to the unit, including parking." },
  "certified-inquiry": { cite: "NRS §116.31087", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "A written complaint of a violation: acknowledged within 10 business days and put on the next board agenda on written request." },
  "c-04": { cite: "NRS §116.31087", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "A written complaint of a violation: acknowledged within 10 business days and put on the next board agenda on written request." },
  "sweep:certified-questions": { cite: "NRS §116.31087", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "A written complaint of a violation: acknowledged within 10 business days and put on the next board agenda on written request." },
  "sweep:force-onto-agenda": { cite: "NRS §116.31087", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "A written complaint of a violation: acknowledged within 10 business days and put on the next board agenda on written request." },
  "no-retaliation": { cite: "NRS §116.31183", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116" },
  "sweep:no-retaliation": { cite: "NRS §116.31183", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116" },
  "director-conflict": { cite: "NRS §82.226", url: "https://www.hopb.co/nevada-nonprofit-corporations-chapter-82", note: "A contract is not void just because a director is interested if the statutory conditions (disclosure and approval, or fairness) are met." },
  "sweep:director-conflict": { cite: "NRS §82.226", url: "https://www.hopb.co/nevada-nonprofit-corporations-chapter-82", note: "A contract is not void just because a director is interested if the statutory conditions (disclosure and approval, or fairness) are met." },
  "removal-petition-ignored": { cite: "NRS §116.31036", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Petition by 10% of voting members; secret ballot within 15 to 60 days; removal needs 35% of all voting members and a majority of votes cast." },
  "c-33": { cite: "NRS §116.31036", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Petition by 10% of voting members; secret ballot within 15 to 60 days; removal needs 35% of all voting members and a majority of votes cast." },
  "sweep:remove-directors-by-vote": { cite: "NRS §116.31036", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Petition by 10% of voting members; secret ballot within 15 to 60 days; removal needs 35% of all voting members and a majority of votes cast." },
  "sweep:recall-deemed-done": null, // §116.31036 requires an election; nothing deems a director removed
  "expired-seats-election": { cite: "NRS §116.31034(2); §82.306", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Terms may not exceed 3 years. If no election for 18 months, 10% of voting members or 50 members can ask the district court to order one." },
  "sweep:overdue-election": { cite: "NRS §116.31034(2); §82.306", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Terms may not exceed 3 years. If no election for 18 months, 10% of voting members or 50 members can ask the district court to order one." },
  "b-court-orders-meeting": { cite: "NRS §82.306", url: "https://www.hopb.co/nevada-nonprofit-corporations-chapter-82", note: "Court-ordered election after 18 months without one; applicants need 10% of voting power or 50 members." },
  "developer-must-hand-over": { cite: "NRS §116.31032", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "One owner-elected member after 25% of units are sold, one third after 50%." },
  "end-developer-contract": { cite: "NRS §116.3105", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "90 days' notice. It says nothing about returning records or money." },
  "sweep:old-manager-must-hand-over": { cite: "NRS §116.3105", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Only ends declarant-era contracts. No deadline for handing over records was read." },
  "owners-vote-down-assessment": { cite: "NRS §116.31151(3)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "The proposed budget is ratified unless a majority of all owners (or the larger vote the declaration sets) rejects it; no quorum needed." },
  "sweep:vote-down-budget": { cite: "NRS §116.31151(3)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "The proposed budget is ratified unless a majority of all owners (or the larger vote the declaration sets) rejects it; no quorum needed." },
  "state-agency-order": { cite: "NRS §§116.625, 116.760, 116.785", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Ombudsman; sworn complaint to the Real Estate Division within 1 year of discovering the violation." },
  "c-32": { cite: "NRS §§116.625, 116.760, 116.785", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Ombudsman; sworn complaint to the Real Estate Division within 1 year of discovering the violation." },
  "sweep:complain-to-state-office": { cite: "NRS §§116.625, 116.760, 116.785", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Ombudsman; sworn complaint to the Real Estate Division within 1 year of discovering the violation." },
  "sweep:presuit-offer": { cite: "NRS §38.310", url: "https://www.leg.state.nv.us/NRS/NRS-038.html#NRS038Sec310", note: "CC&R disputes go to mediation or the Division's program before a court case." },
  "b-selective-enforcement": { cite: "NRS §116.3102(4)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "The board may choose not to enforce in one case but may not be arbitrary or capricious." },
  "c-14": { cite: "NRS §116.3102(4)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "The board may choose not to enforce in one case but may not be arbitrary or capricious." },
  "sweep:equal-enforcement": { cite: "NRS §116.3102(4)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "The board may choose not to enforce in one case but may not be arbitrary or capricious." },
  "b-tell-fidelity-insurer": null, // §116.3113 requires crime insurance; no duty on a director to notify the insurer
  "sweep:fidelity-bond-claim": { cite: "NRS §116.3113(1)(c)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "The association must carry crime insurance covering dishonest acts by board members, officers, employees and the manager." },
  "b-master-insurance-lapsed": { cite: "NRS §116.3113(4)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116" },
  "b-certificate-from-insurer": { cite: "NRS §116.31133", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116" },
  "sweep:certificate-from-insurer": { cite: "NRS §116.31133", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116" },
  "sweep:insured-damage-repair": { cite: "NRS §116.31135", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Prompt repair, with listed exceptions." },
  "b-access-to-fix-leak": { cite: "NRS §116.3107(1)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116" },
  "c-44": { cite: "NRS §116.3107(1)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116" },
  "sweep:right-of-entry-for-leak": { cite: "NRS §116.3107(1)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116" },
  "sweep:restore-after-entry": { cite: "NRS §116.3107(1)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "The association repairs common elements and each owner their unit, unless the declaration says otherwise; whoever is responsible for damage repairs it promptly." },
  "sweep:who-must-repair": { cite: "NRS §116.3107(1)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "The association repairs common elements and each owner their unit, unless the declaration says otherwise; whoever is responsible for damage repairs it promptly." },
  "b-suspended-association": { cite: "NRS §82.546", url: "https://www.hopb.co/nevada-nonprofit-corporations-chapter-82", note: "Renewal or revival of the corporate charter." },
  "b-bid-at-foreclosure": { cite: "NRS §116.31164", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116" },
  "c-36": { cite: "NRS §116.318", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "At least one pet may not be prohibited; reasonable restrictions allowed." },
  "sweep:keep-existing-pet": { cite: "NRS §116.318", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "At least one pet may not be prohibited; reasonable restrictions allowed." },
  "c-01": { cite: "NRS §116.31175", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Records must be made available on written request." },
  "sweep:records-court-order": { cite: "NRS §116.31175", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Records must be made available on written request." },
  "sweep:records-daily-penalty": { cite: "NRS §116.31175(2)-(3)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "$25 a day when financial statements, budgets or the reserve study are not provided within 21 days of a written request." },
  "sweep:old-dues-lien-expired": { cite: "NRS §116.3116(10)", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "The lien expires after 3 years unless enforcement starts; a separate suit for the debt is not ruled out." },
  "sweep:not-on-agenda": { cite: "NRS §116.3108", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Action is limited to agenda items, except emergencies." },
  "c-35": { cite: "NRS §82.271(2)", url: "https://www.hopb.co/nevada-nonprofit-corporations-chapter-82", note: "Unless restricted, written consent of a majority of the board is enough." },
  "sweep:directors-written-consent": { cite: "NRS §82.271(2)", url: "https://www.hopb.co/nevada-nonprofit-corporations-chapter-82", note: "Unless restricted, written consent of a majority of the board is enough." },
  "sweep:remaining-directors-fill-seats": { cite: "NRS §82.296(4)", url: "https://www.hopb.co/nevada-nonprofit-corporations-chapter-82", note: "Unless the articles or bylaws say otherwise." },
  "c-45": { cite: "NRS §116.4117", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "A person who suffers actual damages may sue." },
  "sweep:enforce-it-yourself": { cite: "NRS §116.4117", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "A person who suffers actual damages may sue." },
  "sweep:board-collection-costs": { cite: "NRS §116.310313", url: "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", note: "Reasonable collection fees, in amounts set by state regulation." },
  "sweep:disability-accommodation": { cite: "42 U.S.C. §3604(f)(3), §3613(a)(1)(A)", url: "https://www.law.cornell.edu/uscode/text/42/3613" },
  "sweep:tenant-buyer-discrimination": { cite: "42 U.S.C. §3604", url: "https://www.law.cornell.edu/uscode/text/42/3604", note: "Refusing to sell or rent because of race, color, religion, sex, familial status, national origin or disability is unlawful." },
  "solar-no-answer": null, // §116.333 requires a decision within 35 days but deems nothing approved
  "sweep:approval-by-silence": null, // §116.333 requires a decision within 35 days but deems nothing approved
  "sweep:solar-approval-by-silence": null, // §116.333 requires a decision within 35 days but deems nothing approved
};

export default { state: "Nevada", table } satisfies StateRead;
