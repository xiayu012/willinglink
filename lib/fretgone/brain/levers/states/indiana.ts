// Indiana 的招：只有这张表里的才算“对着原文看过”（2026-12-27 对着法条库 fretgone.law_passage 里的条文看的）。
// null = 原文不支持这一招。note 写原文到底说到哪一步。库里没有原文的招不进表，清单见 /mnt/project-files/levers/missing-law.md。
import type { Read, StateRead } from "./index";

const T32 = "https://iga.in.gov/ic/2026/Title_32.html";
const CORP = "https://www.hopb.co/indiana-nonprofit-corporation-act-of-1991-title-23-article-17";

const at = (cite: string, note: string, url = T32): Read => ({ cite: `Ind. Code ${cite}`, url, note });

const statement = at("§32-25-5-2", "Condominiums: a buyer is entitled to the association's statement of the seller's unpaid assessments and is not liable above the amount in it; it must be sent within ten business days of a written request.");
const recorded = at("§32-25-8-3(b)", "Condominiums only: a declaration or amendment is valid only if recorded.");
const fine = at("§32-25.5-3-12", "Homeowners associations: fines only under a schedule of fines the board adopted first, with a maximum total per violation, and after written notice of the violation, amount and date. Members may demand a special meeting to amend the schedule. This section gives no right to a hearing.");
const meeting = at("§23-17-10-3", "Nonprofit corporations: a member may ask the court to order a meeting if no annual meeting within 6 months after fiscal year end or 15 months after the last one (whichever is earlier), a regular meeting is 40 days overdue, or a valid special meeting demand gets no notice within 60 days. The section does not make the association pay the member's costs.", CORP);
const consent = at("§23-17-15-2", "Nonprofit corporations, unless articles or bylaws say otherwise: action without a meeting needs written consent signed by every director.", CORP);
const inspect = at("§23-17-27-4; §32-25.5-3-3(g)", "A homeowners association must let members inspect financial records and minutes on written request without demanding a purpose. Under the nonprofit law a member refused records may ask the court to order inspection, and the court also orders the corporation to pay costs and attorney fees unless it refused in good faith on a reasonable doubt.", CORP);
const presuit = at("§32-25.5-5-9 to 5-12", "Homeowners associations: before suing on a claim (collection of assessments is exempt) the claimant must send a written notice of claim; the other side has ten business days to ask to meet; after an impasse either may propose mediation or arbitration. The sections read do not say silence costs the other side attorney fees.");
const access = at("§32-25-4-3(h)", "Condominiums: the association has the right of access to each unit at reasonable hours to maintain or repair common areas, and for emergency repairs to protect common areas or another unit. It gives other owners no such right.");
const enforce = at("§32-25-9-1(b)", "Condominiums only: an aggrieved co-owner may sue over another owner's failure to comply with the bylaws, rules or declaration. The section awards no fees.");

const table: Record<string, Read | null> = {
  "certificate-blocks-old-debt": statement,
  "sweep:resale-certificate-binds": statement,
  "amendment-not-recorded": recorded,
  "c-12": recorded,
  "sweep:unrecorded-amendment": recorded,
  "restriction-unenforceable": at("§32-25.5-3.5-4", "Solar only, homeowners associations: if the documents restrict it or a request is refused, the owner may petition members; with signatures of the number needed to amend or 65%, whichever is less, the board may not deny it."),
  "fine-needs-hearing": fine,
  "b-fine-without-hearing": null, // §32-25.5-3-12 只要求罚款表和书面通知，没有听证权
  "c-09": null, // 同上
  "sweep:demand-fine-hearing": null, // 同上
  "force-lien-suit-or-void": at("§32-28-14-9", "Homeowners association liens: after written notice to foreclose, the lien is void if no suit is filed within one year of receipt. The debt can still be collected otherwise."),
  "c-22": at("§32-28-14-9", "Homeowners association liens only: one year after the owner's written notice. The condominium rule was not confirmed in the text read."),
  "sweep:force-lien-suit": at("§32-28-14-9", "Homeowners association liens only: one year after the owner's written notice. The condominium rule was not confirmed in the text read."),
  "voting-right-kept": at("§32-25.5-3-7", "Homeowners associations: voting may be suspended for unpaid assessments only if the documents provide and the debt is more than six months old."),
  "sweep:keep-right-to-run": at("§32-25.5-3-7", "Homeowners associations: voting may be suspended only if the documents provide and assessments are more than six months overdue. It says nothing about running for the board."),
  "owners-vote-down-assessment": at("§32-25.5-3-3(d), (f)", "Homeowners associations: the budget must be approved by a majority of members attending a meeting; without a quorum the board may adopt no more than 100% of the last approved budget (with statutory exceptions)."),
  "expired-seats-election": at("§32-25-8-2", "Condominiums: the bylaws must make the terms of at least one third of the directors expire every year."),
  "sweep:overdue-election": at("§32-25-8-2", "Condominiums: the bylaws must make the terms of at least one third of the directors expire every year. The section gives no remedy if no election is held."),
  "b-master-insurance-lapsed": at("§32-25-8-9(d)", "Condominiums: written notice must promptly go to each affected co-owner or mortgagee when a policy is obtained, changed or terminated."),
  "director-conflict": at("§23-17-13-2.5", "Nonprofit corporations, unless articles or bylaws say otherwise: a director's interested contract is not voidable if, after disclosure, a majority of disinterested directors approve it in good faith, members approve it, or it is fair.", CORP),
  "sweep:director-conflict": at("§23-17-13-2.5", "Nonprofit corporations, unless articles or bylaws say otherwise: a director's interested contract is not voidable if, after disclosure, a majority of disinterested directors approve it in good faith, members approve it, or it is fair.", CORP),
  "director-calls-board-meeting": at("§23-17-15-3(c)", "Nonprofit corporations, unless articles or bylaws say otherwise: the presiding officer, the president or 20% of directors in office may call a board meeting; special meetings need two days' notice.", CORP),
  "court-orders-meeting": meeting,
  "b-court-orders-meeting": meeting,
  "tell-owners-what-failure-costs": meeting,
  "c-26": meeting,
  "sweep:court-or-members-call-meeting": meeting,
  "c-35": consent,
  "sweep:directors-written-consent": consent,
  "sweep:remaining-directors-fill-seats": at("§23-17-12-14(a)", "Nonprofit corporations, unless articles or bylaws say otherwise: if the directors left are fewer than a quorum, a majority of them may fill the vacancy.", CORP),
  "sweep:remove-directors-by-vote": at("§23-17-12-8", "Nonprofit corporations: members may remove a director they elected, with or without cause unless the articles say otherwise, with enough votes to elect them.", CORP),
  "sweep:court-receiver": at("§23-17-24-1, §23-17-24-2", "Only inside a court case to dissolve the corporation (members: 50 or 5% of votes, on grounds such as illegal or oppressive conduct, deadlock or waste): the court may appoint a receiver or custodian while it is pending.", CORP),
  "c-02": inspect,
  "sweep:records-court-order": inspect,
  "sweep:records-daily-penalty": null, // 没有按天或按次的罚款，只有法院命令后的费用
  "c-24": presuit,
  "sweep:presuit-offer": presuit,
  "sweep:internal-dispute-process": presuit,
  "b-access-to-fix-leak": access,
  "c-44": access,
  "sweep:right-of-entry-for-leak": access,
  "c-45": enforce,
  "sweep:enforce-it-yourself": enforce,
  "c-47": null, // §32-25-4-3(f) 只说公共部分的使用方式，没限制协会停用
  "sweep:insured-damage-repair": at("§32-25-8-10(a)", "Condominiums, unless all buildings are destroyed: the improvements must be reconstructed with the insurance proceeds. No deadline is stated."),
  // 联邦公平住房
  "sweep:disability-accommodation": { cite: "42 U.S.C. §3613(a)(1)(A)", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3613.htm", note: "An aggrieved person may sue in federal or state court within 2 years after the discriminatory housing practice occurs or ends." },
  "sweep:tenant-buyer-discrimination": { cite: "42 U.S.C. §3604", url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap45-subchapI-sec3604.htm", note: "Unlawful to refuse to sell or rent, or otherwise make a dwelling unavailable, because of race, color, religion, sex, familial status or national origin." },
};

export default { state: "Indiana", table } satisfies StateRead;
