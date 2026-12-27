// 明尼苏达：照法条库里的原文逐条核对。没列出来的还是 read: false：
// no-retaliation, sweep:no-retaliation: 库里 2025 版没有 §515B.4-116(e)
// c-15, c-16, sweep:work-vehicle-allowed, sweep:public-street-not-theirs: 库里没有 §515B.3-107(f)
// c-02, sweep:records-court-order: 没读到法院令条文
// sweep:approval-by-silence: §500.215 没读到默认批准
// sweep:hearing-notice-too-short: 没读到天数
// sweep:fines-cannot-foreclose, sweep:foreclosure-preconditions: 没读到
// neighbor-statements: §358.116
// b-protective-order, sweep:harassment-order: §609.748
// c-05, sweep:ask-the-agency-for-records: §13.03
// sweep:report-water-sewage, sweep:report-unlicensed-operator: §115.73/机构
// c-25, sweep:emergency-court-order: Rule 65
// c-43: 没读到限期开工
// c-46: 没读到
// b-bid-at-foreclosure: 没读到协会竞拍
// sweep:remove-directors-by-vote: 没读到
import type { Read, StateRead } from "./index";

const table: Record<string, Read | null> = {
  "damage-charge-needs-hearing": { cite: "Minn. Stat. §515B.3-102(c)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "A dated written notice with the amount, the damage, the act alleged and the right to be heard." },
  "sweep:no-charge-without-hearing": { cite: "Minn. Stat. §515B.3-102(c)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "A dated written notice with the amount, the damage, the act alleged and the right to be heard." },
  "late-notice-before-fees": { cite: "Minn. Stat. §515B.3-102(c)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "The fine or assessment notice must warn that attorney fees and collection costs may follow and describe the right to be heard." },
  "sweep:notice-before-collection": { cite: "Minn. Stat. §515B.3-102(c)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "The fine or assessment notice must warn that attorney fees and collection costs may follow and describe the right to be heard." },
  "fine-needs-hearing": { cite: "Minn. Stat. §515B.3-102(a)(11), (c)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "Notice and an opportunity to be heard before the board or a committee." },
  "b-fine-without-hearing": { cite: "Minn. Stat. §515B.3-102(a)(11), (c)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "Notice and an opportunity to be heard before the board or a committee." },
  "c-09": { cite: "Minn. Stat. §515B.3-102(a)(11), (c)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "Notice and an opportunity to be heard before the board or a committee." },
  "sweep:demand-fine-hearing": { cite: "Minn. Stat. §515B.3-102(a)(11), (c)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "Notice and an opportunity to be heard before the board or a committee." },
  "sweep:internal-dispute-process": { cite: "Minn. Stat. §515B.3-102(a)(11), (c)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "Notice and an opportunity to be heard before the board or a committee." },
  "sweep:no-fees-before-hearing": { cite: "Minn. Stat. §515B.3-102(a)(11)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "No attorney fees from an owner who disputes a fine or assessment if, after the hearing, the board does not levy or uphold it." },
  "certificate-blocks-old-debt": { cite: "Minn. Stat. §515B.4-107(e)", url: "https://www.hopb.co/minnesota-common-interest-ownership-act-chapter-515b", note: "A purchaser is not liable for unpaid assessments not set out in the certificate." },
  "sweep:resale-certificate-binds": { cite: "Minn. Stat. §515B.4-107(e)", url: "https://www.hopb.co/minnesota-common-interest-ownership-act-chapter-515b", note: "A purchaser is not liable for unpaid assessments not set out in the certificate." },
  "solar-no-answer": { cite: "Minn. Stat. §500.216", url: "https://www.revisor.mn.gov/statutes/cite/500/pdf", note: "An application not denied in writing within 60 days is deemed approved, unless the delay is a reasonable request for more information." },
  "sweep:solar-approval-by-silence": { cite: "Minn. Stat. §500.216", url: "https://www.revisor.mn.gov/statutes/cite/500/pdf", note: "An application not denied in writing within 60 days is deemed approved, unless the delay is a reasonable request for more information." },
  "restriction-unenforceable": { cite: "Minn. Stat. §500.216", url: "https://www.revisor.mn.gov/statutes/cite/500/pdf", note: "Roof-mounted solar on single-family dwellings, with allowed conditions. Nothing read about vehicles or yards." },
  "amendment-not-recorded": { cite: "Minn. Stat. §515B.2-118(c)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full" },
  "c-12": { cite: "Minn. Stat. §515B.2-118(c)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full" },
  "sweep:unrecorded-amendment": { cite: "Minn. Stat. §515B.2-118(c)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full" },
  "director-conflict": { cite: "Minn. Stat. §317A.255", url: "https://www.hopb.co/minnesota-nonprofit-corporation-act-chapter-317a", note: "Stands if fair and reasonable, or approved after full disclosure in the ways the section lists." },
  "sweep:director-conflict": { cite: "Minn. Stat. §317A.255", url: "https://www.hopb.co/minnesota-nonprofit-corporation-act-chapter-317a", note: "Stands if fair and reasonable, or approved after full disclosure in the ways the section lists." },
  "silence-counts-as-assent": { cite: "Minn. Stat. §317A.251", url: "https://www.hopb.co/minnesota-nonprofit-corporation-act-chapter-317a" },
  "sweep:record-your-dissent": { cite: "Minn. Stat. §317A.251", url: "https://www.hopb.co/minnesota-nonprofit-corporation-act-chapter-317a" },
  "director-calls-board-meeting": { cite: "Minn. Stat. §317A.231, subd. 4", url: "https://www.hopb.co/minnesota-nonprofit-corporation-act-chapter-317a" },
  "court-orders-meeting": { cite: "Minn. Stat. §317A.434", url: "https://www.hopb.co/minnesota-nonprofit-corporation-act-chapter-317a", note: "50 members or 10% of voting members, whichever is less; no meeting within 15 months (or six months after the fiscal year ends). Nothing read about fees." },
  "b-court-orders-meeting": { cite: "Minn. Stat. §317A.434", url: "https://www.hopb.co/minnesota-nonprofit-corporation-act-chapter-317a", note: "50 members or 10% of voting members, whichever is less; no meeting within 15 months (or six months after the fiscal year ends). Nothing read about fees." },
  "c-26": { cite: "Minn. Stat. §317A.434", url: "https://www.hopb.co/minnesota-nonprofit-corporation-act-chapter-317a", note: "50 members or 10% of voting members, whichever is less; no meeting within 15 months (or six months after the fiscal year ends). Nothing read about fees." },
  "sweep:court-or-members-call-meeting": { cite: "Minn. Stat. §317A.434", url: "https://www.hopb.co/minnesota-nonprofit-corporation-act-chapter-317a", note: "50 members or 10% of voting members, whichever is less; no meeting within 15 months (or six months after the fiscal year ends). Nothing read about fees." },
  "tell-owners-what-failure-costs": { cite: "Minn. Stat. §317A.434", url: "https://www.hopb.co/minnesota-nonprofit-corporation-act-chapter-317a", note: "50 members or 10% of voting members, whichever is less; no meeting within 15 months (or six months after the fiscal year ends). Nothing read about fees." },
  "expired-seats-election": { cite: "Minn. Stat. §515B.3-108(a)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "Every annual meeting must elect successors for expired terms." },
  "sweep:overdue-election": { cite: "Minn. Stat. §515B.3-108(a)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "Every annual meeting must elect successors for expired terms." },
  "voting-right-kept": { cite: "Minn. Stat. §515B.3-110(a)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "A restriction on the right to vote for unpaid assessments or violations is void. Nothing read about running for the board." },
  "sweep:keep-right-to-run": { cite: "Minn. Stat. §515B.3-110(a)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "A restriction on the right to vote for unpaid assessments or violations is void. Nothing read about running for the board." },
  "developer-must-hand-over": { cite: "Minn. Stat. §515B.3-103(c), (d)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "Declarant control ends at the latest 3 years (5 if flexible) after the first sale; an owners' meeting follows within 60 days." },
  "end-developer-contract": { cite: "Minn. Stat. §§515B.3-105, 515B.3-1051", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "90 days' notice, given within two years after declarant control ends." },
  "sweep:old-manager-must-hand-over": { cite: "Minn. Stat. §§515B.3-105, 515B.3-1051", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "Only ends declarant-era contracts. No deadline for handing over records was read." },
  "b-master-insurance-lapsed": { cite: "Minn. Stat. §515B.3-113(c)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full" },
  "b-certificate-from-insurer": { cite: "Minn. Stat. §515B.3-113(g)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full" },
  "sweep:certificate-from-insurer": { cite: "Minn. Stat. §515B.3-113(g)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full" },
  "sweep:insured-damage-repair": { cite: "Minn. Stat. §515B.3-113(h)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "Prompt repair, with listed exceptions." },
  "b-access-to-fix-leak": { cite: "Minn. Stat. §515B.3-107(c)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "The association has access; nothing read gives one owner access to another unit." },
  "c-44": { cite: "Minn. Stat. §515B.3-107(c)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "The association has access; nothing read gives one owner access to another unit." },
  "sweep:right-of-entry-for-leak": { cite: "Minn. Stat. §515B.3-107(c)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "The association has access; nothing read gives one owner access to another unit." },
  "sweep:restore-after-entry": { cite: "Minn. Stat. §515B.3-107(a)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "The association repairs common elements and each owner their unit, unless the declaration says otherwise." },
  "sweep:who-must-repair": { cite: "Minn. Stat. §515B.3-107(a)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "The association repairs common elements and each owner their unit, unless the declaration says otherwise." },
  "b-suspended-association": { cite: "Minn. Stat. §317A.827", url: "https://www.hopb.co/minnesota-nonprofit-corporation-act-chapter-317a", note: "Reinstatement of a dissolved corporation." },
  "sweep:director-inspects-books": { cite: "Minn. Stat. §317A.461, subd. 2", url: "https://www.hopb.co/minnesota-nonprofit-corporation-act-chapter-317a", note: "A director or member may inspect the listed records for a proper purpose." },
  "c-35": { cite: "Minn. Stat. §317A.239", url: "https://www.hopb.co/minnesota-nonprofit-corporation-act-chapter-317a", note: "All directors must sign, unless the articles allow fewer." },
  "sweep:directors-written-consent": { cite: "Minn. Stat. §317A.239", url: "https://www.hopb.co/minnesota-nonprofit-corporation-act-chapter-317a", note: "All directors must sign, unless the articles allow fewer." },
  "sweep:remaining-directors-fill-seats": { cite: "Minn. Stat. §317A.227(a)", url: "https://www.hopb.co/minnesota-nonprofit-corporation-act-chapter-317a", note: "Unless the articles or bylaws say otherwise." },
  "sweep:old-dues-lien-expired": { cite: "Minn. Stat. §515B.3-116(d)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "Lien enforcement is barred three years after the last installment is payable." },
  "c-45": { cite: "Minn. Stat. §515B.4-116(a)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "A person adversely affected may sue." },
  "sweep:enforce-it-yourself": { cite: "Minn. Stat. §515B.4-116(a)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "A person adversely affected may sue." },
  "c-21": { cite: "Minn. Stat. §515B.1-102(e)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "Some small and older communities are outside the chapter unless they elect in." },
  "sweep:inside-your-home": { cite: "Minn. Stat. §515B.3-102(a)(1)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "Rules on unit use reach only conduct that may jeopardize health, safety or welfare, noise or other disturbance, damage, animals and the other listed items." },
  "sweep:board-late-fees": { cite: "Minn. Stat. §515B.3-102(a)(11)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "Interest and late charges are allowed; no dollar cap was read." },
  "sweep:board-collection-costs": { cite: "Minn. Stat. §515B.3-115(e)(4)", url: "https://www.revisor.mn.gov/statutes/2025/cite/515B/full", note: "Reasonable attorney fees and collection costs, subject to §515B.3-102(a)(11)." },
  "sweep:disability-accommodation": { cite: "42 U.S.C. §3604(f)(3), §3613(a)(1)(A)", url: "https://www.law.cornell.edu/uscode/text/42/3613" },
  "sweep:tenant-buyer-discrimination": { cite: "42 U.S.C. §3604", url: "https://www.law.cornell.edu/uscode/text/42/3604", note: "Refusing to sell or rent because of race, color, religion, sex, familial status, national origin or disability is unlawful." },
  "late-fee-cap": null, // §515B.3-102(a)(11) allows late charges and sets no dollar cap
  "c-18": null, // §515B.3-102(a)(11) allows late charges and sets no dollar cap
  "b-fine-over-legal-cap": null, // §515B.3-102(a)(11) only requires fines to be reasonable
  "c-07": null, // §515B.3-102(a)(11) only requires fines to be reasonable
  "deductible-needs-basis": null, // §515B.3-113 lets the association assess the deductible against affected units in any reasonable manner
  "sweep:records-daily-penalty": null, // §317A.461 has no daily penalty
};

export default { state: "Minnesota", table } satisfies StateRead;
