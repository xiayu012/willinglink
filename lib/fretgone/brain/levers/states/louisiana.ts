// Louisiana 的招：只有这张表里的才算“对着原文看过”（2026-12-27 对着法条库 fretgone.law_passage 里的条文看的）。
// null = 原文不支持这一招。note 写原文到底说到哪一步。库里没有原文的招不进表，清单见 /mnt/project-files/levers/missing-law.md。
import type { Read, StateRead } from "./index";

const CONDO = "https://www.hopb.co/louisiana-condominium-act-title-9-section-1141";
const HOA = "https://www.hopb.co/louisiana-homeowners-association-act-title-9-section-1141";
const CORP = "https://www.hopb.co/louisiana-nonprofit-corporation-law";
const PRIV = "https://legis.la.gov/legis/LawPrint.aspx?d=106577";

const at = (cite: string, note: string, url = CONDO): Read => ({ cite: `La. R.S. ${cite}`, url, note });
const PLANNED = "Planned communities (Act in force 2025)";

const late = at("§9:1123.102(11); §9:1141.32(B)", "Condominiums: no late charge if paid within ten days of the due date, and none above 30% of the monthly assessment. Planned communities: interest and late fees may not exceed the declaration rate, or the legal rate if it is silent.");
const fine = at("§9:1123.102(11)", "Condominiums: reasonable fines only after notice and an opportunity to be heard.");
const lockout = at("§9:1141.20(A)(2)(q)", `${PLANNED}: rights may be suspended for non-payment or violations, but the association may not deny a lot owner access to the lot, or withhold a service if that would endanger health or safety.`, HOA);
const conflict = at("§12:228", "Nonprofit corporations: an interested director's contract is not void for that reason alone if it was approved after disclosure as the section provides, or is fair.", CORP);
const consent = at("§12:224(E)(9); §9:1141.26(B)", "Nonprofit corporations: a board may act without meeting only by a consent signed by all directors. Planned communities: after declarant control, unanimous consent covers only ministerial actions or implementing earlier board decisions, with notice to owners.", CORP);
const enforceEven = at("§9:1141.37(F)", `${PLANNED}: the association may not be arbitrary or capricious in deciding to pursue or decline enforcement.`, HOA);
const fidelity = at("§9:1123.113(A)", "Condominiums: an association collecting common expenses must keep a fidelity bond or equivalent insurance covering officers, directors, employees and the managing agent.");
const cancel = at("§9:1123.112(F)", "Condominiums: the insurance may not be canceled until 30 days after notice is mailed to the association, each unit owner and each mortgagee holding a certificate.");
const repair = at("§9:1123.107; §9:1121.104", "Condominiums, except as the declaration or insurance section provides: the association repairs common elements, owners their units; an owner who wins a judgment over the association's repair actions or inaction may recover condominium repairs, court costs and attorney fees.");

const table: Record<string, Read | null> = {
  "late-fee-cap": late,
  "c-18": late,
  "sweep:board-late-fees": late,
  "fine-needs-hearing": fine,
  "b-fine-without-hearing": fine,
  "c-09": fine,
  "sweep:demand-fine-hearing": fine,
  "no-lockout-for-dues": lockout,
  "sweep:cannot-block-home-access": lockout,
  "sweep:board-suspend-amenities": lockout,
  "director-conflict": conflict,
  "sweep:director-conflict": conflict,
  "developer-must-hand-over": at("§9:1141.22(B)", `${PLANNED}: with no reserved right to add land, declarant control ends 120 days after 75% of lots pass to unrelated buyers. No earlier partial turnover step was found in the text read.`, HOA),
  "end-developer-contract": at("§9:1141.24; §9:1123.105", "Planned communities: in the first two years of the owner-elected board, earlier management contracts may be ended on 90 days' notice. Condominiums: developer-era management contracts may be canceled by a majority of non-developer owners within one year.", HOA),
  "sweep:old-manager-must-hand-over": null, // §9:1141.24 和 §9:1123.105 只讲终止合同，不讲交还钱和记录
  "owners-vote-down-assessment": at("§9:1141.34(B)", `${PLANNED}: a special assessment generally takes effect only if owners ratify it at a meeting by majority (the section has exceptions, e.g. a two-thirds board emergency).`, HOA),
  "deductible-needs-basis": null, // §9:1123.112 没有写免赔额能不能向某一户收
  "b-tell-fidelity-insurer": fidelity,
  "sweep:fidelity-bond-claim": fidelity,
  "b-master-insurance-lapsed": at("§9:1123.112(B)", "Condominiums: if the required insurance is not maintained, the association must promptly notify all unit owners by hand or mail."),
  "b-certificate-from-insurer": cancel,
  "sweep:certificate-from-insurer": cancel,
  "sweep:insured-damage-repair": at("§9:1123.112(G)", "Condominiums: damaged portions must be repaired or replaced promptly by the association unless the condominium is terminated or another listed exception applies."),
  "c-43": repair,
  "sweep:who-must-repair": repair,
  "c-35": consent,
  "sweep:directors-written-consent": consent,
  "b-selective-enforcement": enforceEven,
  "c-14": enforceEven,
  "sweep:equal-enforcement": enforceEven,
  "c-45": at("§9:1124.115", "Condominiums: the declaration and bylaws have the force of law between unit owners, with damages, injunction or other remedies, including by summary proceeding. The section says nothing about attorney fees."),
  "sweep:enforce-it-yourself": at("§9:1124.115", "Condominiums: the declaration and bylaws have the force of law between unit owners, with damages, injunction or other remedies. The section says nothing about attorney fees."),
  "sweep:resale-certificate-binds": null, // §9:1124.107 没说买方不用还证明以外的欠费
  "sweep:fines-cannot-foreclose": at("§9:1123.115(A)(1)", "Condominiums: the lien secures fines and late fees only above 250 dollars; assessments are secured in full.", PRIV),
  "sweep:foreclosure-preconditions": at("§9:1123.115(A)", "Condominiums: the privilege covers unpaid assessments, fines and late fees above 250 dollars; acceleration needs three months' non-payment within eight and the statutory notice.", PRIV),
  "sweep:void-improper-board-action": at("§9:1141.26(B)(9)", `${PLANNED}: board actions that break the meeting rules stand unless a court sets them aside, and the challenge must be brought within 60 days after the minutes are approved or distributed.`, HOA),
  "b-suspended-association": at("§12:262.1", "Nonprofit corporations that fail to file for three years can have their articles revoked; reinstatement within three years is retroactive, so acts meanwhile are not simply void.", CORP),
  "sweep:remaining-directors-fill-seats": at("§12:224(E)(3)", "Nonprofit corporations: the remaining directors, even without a quorum, may fill a vacancy by majority vote, unless members fill it first at a special meeting.", CORP),
  "sweep:remove-directors-by-vote": at("§12:224(E)(4)", "Nonprofit corporations: members may remove directors at a special meeting called for that purpose by a majority of all voting members.", CORP),
  "sweep:record-your-dissent": at("§12:226(G)", "Nonprofit corporations: a director is not liable for a prohibited act if absent, or if dissent was noted in the minutes or filed promptly at the registered office.", CORP),
  "sweep:court-receiver": at("§12:258(A)", "Nonprofit corporations: after trial in a case against the corporation, the court may appoint a receiver on a member's showing of gross mismanagement, waste, or that failure to elect directors leaves no one in charge.", CORP),
  // 联邦公平住房
  "sweep:disability-accommodation": { cite: "42 U.S.C. §3613(a)(1)(A)", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3613.htm", note: "An aggrieved person may sue in federal or state court within 2 years after the discriminatory housing practice occurs or ends." },
  "sweep:tenant-buyer-discrimination": { cite: "42 U.S.C. §3604", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3604.htm", note: "Unlawful to refuse to sell or rent, or otherwise make a dwelling unavailable, because of race, color, religion, sex, familial status or national origin." },
};

export default { state: "Louisiana", table } satisfies StateRead;
