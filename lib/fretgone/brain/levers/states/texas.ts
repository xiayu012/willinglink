// 得州：照法条库里的原文逐条核对。没列出来的还是 read: false：
// too-late-to-force-removal, b-too-late-to-enforce, c-13, sweep:too-late-to-force-removal: Rem. Code §16.051
// neighbor-statements: Rem. Code §132.001
// b-access-to-fix-leak, c-44, sweep:right-of-entry-for-leak, sweep:restore-after-entry: Prop. Code §82.107
// b-protective-order, sweep:harassment-order: Code Crim. Proc. ch. 7B
// c-05, sweep:ask-the-agency-for-records: Gov't Code §552.221
// c-23: Occ. Code §2308.452
// c-25, sweep:emergency-court-order: Tex. R. Civ. P. 680
// sweep:old-manager-must-hand-over: §82.105
// owners-vote-down-assessment: 没读到业主否决涨费的条文
import type { Read, StateRead } from "./index";

const table: Record<string, Read | null> = {
  "late-notice-before-fees": { cite: "Tex. Prop. Code §209.0064(b)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA. Before an owner can be charged a collection agent's fees: certified-mail notice with each delinquent amount, the payment options, and at least 45 days to cure." },
  "sweep:notice-before-collection": { cite: "Tex. Prop. Code §209.0064(b)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA. Before an owner can be charged a collection agent's fees: certified-mail notice with each delinquent amount, the payment options, and at least 45 days to cure." },
  "sweep:board-collection-costs": { cite: "Tex. Prop. Code §209.0064(b), (c)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA. 45-day certified notice first; contingency-fee collection fees cannot be charged to the owner." },
  "payment-order": { cite: "Tex. Prop. Code §209.0063", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA. Delinquent assessments, then current assessments, attorney fees, fines last; different if the owner is in default under a payment plan." },
  "damage-charge-needs-hearing": { cite: "Tex. Prop. Code §209.006(a), (b); §82.102(d)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA: certified-mail notice and a hearing may be requested within 30 days. Condo (§82.102(d)): written notice with the amount, 30 days to request a hearing." },
  "sweep:no-charge-without-hearing": { cite: "Tex. Prop. Code §209.006(a), (b); §82.102(d)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA: certified-mail notice and a hearing may be requested within 30 days. Condo (§82.102(d)): written notice with the amount, 30 days to request a hearing." },
  "fine-needs-hearing": { cite: "Tex. Prop. Code §§209.006, 209.007; §82.102(d)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA hearing right under §209.007(a) applies where the owner is entitled to an opportunity to cure; request within 30 days of the notice." },
  "b-fine-without-hearing": { cite: "Tex. Prop. Code §§209.006, 209.007; §82.102(d)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA hearing right under §209.007(a) applies where the owner is entitled to an opportunity to cure; request within 30 days of the notice." },
  "c-09": { cite: "Tex. Prop. Code §§209.006, 209.007; §82.102(d)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA hearing right under §209.007(a) applies where the owner is entitled to an opportunity to cure; request within 30 days of the notice." },
  "sweep:demand-fine-hearing": { cite: "Tex. Prop. Code §§209.006, 209.007; §82.102(d)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA hearing right under §209.007(a) applies where the owner is entitled to an opportunity to cure; request within 30 days of the notice." },
  "sweep:hearing-notice-too-short": { cite: "Tex. Prop. Code §209.006(b)(2), §209.007(c), (f), (g)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA. 30 days to request a hearing; 10 days' notice of the hearing date; evidence packet 10 days before, otherwise an automatic 15-day postponement." },
  "sweep:internal-dispute-process": { cite: "Tex. Prop. Code §209.007(a), (c)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA. The association must hold a requested hearing within 30 days (where the violation is curable). Mediation or other ADR is optional." },
  "fines-only-lien": { cite: "Tex. Prop. Code §209.009; §82.113(e)", url: "https://texas.public.law/statutes/tex._prop._code_section_209.009" },
  "b-lien-for-fines-only": { cite: "Tex. Prop. Code §209.009; §82.113(e)", url: "https://texas.public.law/statutes/tex._prop._code_section_209.009" },
  "c-06": { cite: "Tex. Prop. Code §209.009; §82.113(e)", url: "https://texas.public.law/statutes/tex._prop._code_section_209.009" },
  "sweep:fines-cannot-foreclose": { cite: "Tex. Prop. Code §209.009; §82.113(e)", url: "https://texas.public.law/statutes/tex._prop._code_section_209.009" },
  "sweep:foreclosure-preconditions": { cite: "Tex. Prop. Code §§209.009, 209.0092(a), 209.0051(h)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA. A court order is required, fines-only debts cannot be foreclosed, and starting foreclosure needs an open board meeting. No minimum amount or number of months was found." },
  "payment-plan-first": { cite: "Tex. Prop. Code §209.0062", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA with more than 14 lots; at least 3 months. Not required after the §209.0064 cure period ends or after a recent default on a plan." },
  "certificate-blocks-old-debt": { cite: "Tex. Prop. Code §82.157(e)", url: "https://tcss.legis.texas.gov/resources/PR/htm/PR.82.htm#82.157", note: "Condominium only: a buyer relying on the certificate does not owe a debt it did not disclose. The HOA provision (ch. 207) has not been read." },
  "sweep:resale-certificate-binds": { cite: "Tex. Prop. Code §82.157(e)", url: "https://tcss.legis.texas.gov/resources/PR/htm/PR.82.htm#82.157", note: "Condominium only: a buyer relying on the certificate does not owe a debt it did not disclose. The HOA provision (ch. 207) has not been read." },
  "c-50": { cite: "Tex. Prop. Code §207.003(a)", url: "https://tcss.legis.texas.gov/resources/PR/htm/PR.207.htm#207.003", note: "HOA: resale certificate due by the 10th business day after a written request." },
  "restriction-unenforceable": { cite: "Tex. Prop. Code §§202.010, 202.007", url: "https://tcss.legis.texas.gov/Docs/PR/htm/PR.202.htm", note: "Solar devices (with listed exceptions) and drought-resistant landscaping or water-conserving turf. Nothing read about work vehicles." },
  "sweep:water-wise-yard-allowed": { cite: "Tex. Prop. Code §202.007(a)(4), (b), (c)", url: "https://tcss.legis.texas.gov/Docs/PR/htm/PR.202.htm", note: "The association may still regulate the type of new turf to encourage water-conserving turf." },
  "rule-never-filed": { cite: "Tex. Prop. Code §202.006(a), (b)", url: "https://tcss.legis.texas.gov/Docs/PR/htm/PR.202.htm" },
  "c-11": { cite: "Tex. Prop. Code §202.006(a), (b)", url: "https://tcss.legis.texas.gov/Docs/PR/htm/PR.202.htm" },
  "sweep:unrecorded-rule": { cite: "Tex. Prop. Code §202.006(a), (b)", url: "https://tcss.legis.texas.gov/Docs/PR/htm/PR.202.htm" },
  "c-17": { cite: "Tex. Prop. Code §202.023(b), (c)", url: "https://tcss.legis.texas.gov/Docs/PR/htm/PR.202.htm", note: "Not condominiums. A camera may be limited to the owner's private property." },
  "sweep:security-camera-allowed": { cite: "Tex. Prop. Code §202.023(b), (c)", url: "https://tcss.legis.texas.gov/Docs/PR/htm/PR.202.htm", note: "Not condominiums. A camera may be limited to the owner's private property." },
  "director-conflict": { cite: "Tex. Bus. Orgs. Code §22.230", url: "https://statutes.capitol.texas.gov/Docs/BO/htm/BO.22.htm", note: "A conflicted contract stands if the facts are disclosed and disinterested directors or members approve it, or it is fair." },
  "sweep:director-conflict": { cite: "Tex. Bus. Orgs. Code §22.230", url: "https://statutes.capitol.texas.gov/Docs/BO/htm/BO.22.htm", note: "A conflicted contract stands if the facts are disclosed and disinterested directors or members approve it, or it is fair." },
  "sweep:remove-directors-by-vote": { cite: "Tex. Bus. Orgs. Code §22.211", url: "https://statutes.capitol.texas.gov/Docs/BO/htm/BO.22.htm", note: "The certificate of formation or bylaws control; otherwise those who elected the director may remove them by the same vote needed to elect." },
  "sweep:remaining-directors-fill-seats": { cite: "Tex. Bus. Orgs. Code §22.212(a)", url: "https://statutes.capitol.texas.gov/Docs/BO/htm/BO.22.htm", note: "Unless the governing documents say otherwise. An expired term must be filled by owner election in an HOA (Tex. Prop. Code §209.00593(a))." },
  "owners-run-election-texas": { cite: "Tex. Prop. Code §209.014", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA only. Demand by certified mail; if no meeting is called within 30 days, three or more owners form an election committee and file notice with the county clerk. It gives no court order and no fees." },
  "b-tx-owners-run-election": { cite: "Tex. Prop. Code §209.014", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA only. Demand by certified mail; if no meeting is called within 30 days, three or more owners form an election committee and file notice with the county clerk. It gives no court order and no fees." },
  "sweep:court-or-members-call-meeting": { cite: "Tex. Prop. Code §209.014", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA only. Demand by certified mail; if no meeting is called within 30 days, three or more owners form an election committee and file notice with the county clerk. It gives no court order and no fees." },
  "expired-seats-election": { cite: "Tex. Prop. Code §209.00593(a)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA only." },
  "sweep:overdue-election": { cite: "Tex. Prop. Code §209.00593(a)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA only." },
  "voting-right-kept": { cite: "Tex. Prop. Code §§209.0059(a), 209.00591(a)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA only, with the listed exceptions." },
  "sweep:keep-right-to-run": { cite: "Tex. Prop. Code §§209.0059(a), 209.00591(a)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA only, with the listed exceptions." },
  "developer-must-hand-over": { cite: "Tex. Prop. Code §209.00591(c); §82.103(c), (d)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA: one third of the board by owners within 120 days after 75% of lots are sold. Condo: one third after 50%; declarant control ends 120 days after 75%." },
  "deductible-needs-basis": { cite: "Tex. Prop. Code §82.111(k)", url: "https://tcss.legis.texas.gov/resources/PR/htm/PR.82.htm#82.111", note: "Condominium only." },
  "b-master-insurance-lapsed": { cite: "Tex. Prop. Code §82.111(c)", url: "https://tcss.legis.texas.gov/resources/PR/htm/PR.82.htm#82.111", note: "Condominium: the association must give owners and lienholders notice when required insurance is not reasonably available." },
  "sweep:insured-damage-repair": { cite: "Tex. Prop. Code §82.111(i)", url: "https://tcss.legis.texas.gov/resources/PR/htm/PR.82.htm#82.111", note: "Condominium: insured damage must be promptly repaired, with listed exceptions." },
  "b-records-deadline": { cite: "Tex. Prop. Code §209.005(e), (f)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA. Certified-mail request; 10 business days, or notice of a date no more than 15 business days later." },
  "c-02": { cite: "Tex. Prop. Code §209.005(n), (o)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA: justice court can order access and award costs and attorney fees; the association gets fees if it wins. Send the pre-suit notice in §209.005(p) first." },
  "sweep:records-court-order": { cite: "Tex. Prop. Code §209.005(n), (o)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA: justice court can order access and award costs and attorney fees; the association gets fees if it wins. Send the pre-suit notice in §209.005(p) first." },
  "b-suspended-association": { cite: "Tex. Bus. Orgs. Code §22.365", url: "https://statutes.capitol.texas.gov/Docs/BO/htm/BO.22.htm", note: "Reinstatement provision." },
  "b-bid-at-foreclosure": { cite: "Tex. Prop. Code §82.113(f)", url: "https://tcss.legis.texas.gov/resources/PR/htm/PR.82.htm#82.113", note: "Condominium. No matching HOA provision was read." },
  "c-08": { cite: "Tex. Prop. Code §209.006(e)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA only; cure within the stated period." },
  "sweep:cured-so-no-fine": { cite: "Tex. Prop. Code §209.006(e)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA only; cure within the stated period." },
  "sweep:no-fees-before-hearing": { cite: "Tex. Prop. Code §209.008(b)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA only." },
  "c-35": { cite: "Tex. Prop. Code §82.108(c-1); §209.0051(h)", url: "https://tcss.legis.texas.gov/resources/PR/htm/PR.82.htm#82.108", note: "Condo: written consent must be unanimous and cannot cover fines and similar matters. HOA boards may act outside a meeting but not on fines, damage charges, foreclosure or enforcement." },
  "sweep:directors-written-consent": { cite: "Tex. Prop. Code §82.108(c-1); §209.0051(h)", url: "https://tcss.legis.texas.gov/resources/PR/htm/PR.82.htm#82.108", note: "Condo: written consent must be unanimous and cannot cover fines and similar matters. HOA boards may act outside a meeting but not on fines, damage charges, foreclosure or enforcement." },
  "sweep:director-inspects-books": { cite: "Tex. Bus. Orgs. Code §3.152", url: "https://texas.public.law/statutes/tex._bus._orgs._code_section_3.152" },
  "sweep:towing-rules-check": { cite: "Tex. Occ. Code §2308.252", url: "https://texas.public.law/statutes/tex._occ._code_section_2308.252" },
  "sweep:board-suspend-amenities": { cite: "Tex. Prop. Code §209.006(a), (b)", url: "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm", note: "HOA. Certified-mail notice before suspending use of a common area." },
  "sweep:disability-accommodation": { cite: "42 U.S.C. §3604(f)(3), §3613(a)(1)(A)", url: "https://www.law.cornell.edu/uscode/text/42/3613" },
  "sweep:tenant-buyer-discrimination": { cite: "42 U.S.C. §3604", url: "https://www.law.cornell.edu/uscode/text/42/3604", note: "Refusing to sell or rent because of race, color, religion, sex, familial status, national origin or disability is unlawful." },
  "court-orders-meeting": null, // §209.014 gives owners an election committee, not a court order
  "c-26": null, // §209.014 gives owners an election committee, not a court order
  "b-certificate-from-insurer": null, // §82.111 has only the insurer's cancellation notice to the association
  "sweep:certificate-from-insurer": null, // §82.111 has only the insurer's cancellation notice to the association
  "sweep:records-daily-penalty": null, // §209.005 has a justice-court remedy, no daily penalty
  "sweep:record-your-dissent": null, // §22.227 covers only the distributions listed in §22.226
};

export default { state: "Texas", table } satisfies StateRead;
