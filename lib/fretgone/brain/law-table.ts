// 各州核对过的结论（workers/gmail/law-sweeps/）：查法条时，和问题对得上的主题，把这个州记下的结论连条号、网址、核对日期一起给它。
// 挑主题的是小模型，看下面每个主题的英文一句话；不靠关键词。一直带着的字一个不加：这张单子只有挑主题那一问看得到。
// 结论照抄表里的，这里不改写。新加一个主题文件，要在 TOPICS 里加一行（law-table.test.ts 会拦）。
import type { gateway } from "./gateway";
import { HELPER_MODEL } from "./engine";
import { source, stateCode } from "./law-search";

type Entry = { has?: string; quote?: string; url: string; none?: boolean; blocked?: string; checked?: string };
type Sweep = { checked: string; where: Record<string, Entry> };
/** 主题文件名 → 它查的是哪件事（“有”指的就是这句话里的事）。 */
export const TOPICS: Record<string, [string, () => Promise<{ default: unknown }>]> = {
  "agenda-limit": ["Board may not discuss or vote on items that are not on the meeting agenda", () => import("@/workers/gmail/law-sweeps/agenda-limit.mjs")],
  "agenda-petition": ["Owners by petition or written request can force an item onto the board's agenda", () => import("@/workers/gmail/law-sweeps/agenda-petition.mjs")],
  "amendment-recorded": ["An amendment to the declaration must be recorded to take effect", () => import("@/workers/gmail/law-sweeps/amendment-recorded.mjs")],
  "amendment-share": ["What share of owners must agree to amend the declaration", () => import("@/workers/gmail/law-sweeps/amendment-share.mjs")],
  "annual-meeting-court-or-members": ["If a meeting is overdue, a court can order it or members can call it themselves", () => import("@/workers/gmail/law-sweeps/annual-meeting-court-or-members.mjs")],
  "architectural": ["Architectural, fence and landscaping approvals: written standards, written reasons for denial, appeal, things the association may not forbid", () => import("@/workers/gmail/law-sweeps/architectural.mjs")],
  "association-bid-at-sale": ["At the association's own foreclosure sale, whether the association may bid and who may not buy", () => import("@/workers/gmail/law-sweeps/association-bid-at-sale.mjs")],
  "association-deductible": ["Who pays the deductible on the association's property insurance", () => import("@/workers/gmail/law-sweeps/association-deductible.mjs")],
  "association-loans": ["Association borrowing: owner consent, notice, pledging future assessments", () => import("@/workers/gmail/law-sweeps/association-loans.mjs")],
  "attorney-fees-before-hearing": ["Whether attorney fees can be charged to an owner before a hearing or decision", () => import("@/workers/gmail/law-sweeps/attorney-fees-before-hearing.mjs")],
  "board-action-challenge": ["Deadline to ask a court to void a board decision taken without following the rules", () => import("@/workers/gmail/law-sweeps/board-action-challenge.mjs")],
  "board-elections": ["Open board meetings and notice, proxy and mail voting, vote needed to remove a director, election procedure", () => import("@/workers/gmail/law-sweeps/board-elections.mjs")],
  "board-meeting-call": ["Who can call a board meeting", () => import("@/workers/gmail/law-sweeps/board-meeting-call.mjs")],
  "board-written-consent": ["Whether the board can act by written consent without a meeting", () => import("@/workers/gmail/law-sweeps/board-written-consent.mjs")],
  "budget-no-quorum": ["A budget meeting of owners counts even without a quorum", () => import("@/workers/gmail/law-sweeps/budget-no-quorum.mjs")],
  "candidate-standing": ["Whether an owner with violations or unpaid dues can be barred from running for the board or voting", () => import("@/workers/gmail/law-sweeps/candidate-standing.mjs")],
  "claim-help-license": ["Whether someone paid to negotiate an insurance claim for the association needs a license", () => import("@/workers/gmail/law-sweeps/claim-help-license.mjs")],
  "collection-board-vote": ["Board must vote before an account goes to a lawyer or collector or a lien is filed", () => import("@/workers/gmail/law-sweeps/collection-board-vote.mjs")],
  "collection-costs": ["Whether collection agency costs can be added to the owner's debt", () => import("@/workers/gmail/law-sweeps/collection-costs.mjs")],
  "common-area-use": ["Owner's right to use common areas such as sidewalks and paths for their intended use", () => import("@/workers/gmail/law-sweeps/common-area-use.mjs")],
  "cured-before-fine": ["Whether a fine is barred when the violation was fixed before the hearing or within the cure period", () => import("@/workers/gmail/law-sweeps/cured-before-fine.mjs")],
  "damage-charge-hearing": ["Notice and a chance to answer before damage or cleanup cost is charged to one owner", () => import("@/workers/gmail/law-sweeps/damage-charge-hearing.mjs")],
  "deemed-approval": ["An architectural request not answered in time counts as approved", () => import("@/workers/gmail/law-sweeps/deemed-approval.mjs")],
  "developer-control": ["Developer control: when owners get to elect directors and when control must end", () => import("@/workers/gmail/law-sweeps/developer-control.mjs")],
  "director-assent": ["A director who attends and does not record a dissent is deemed to agree", () => import("@/workers/gmail/law-sweeps/director-assent.mjs")],
  "director-conflicts": ["Director conflicts of interest, fiduciary duty and duty of care, remedies besides removal", () => import("@/workers/gmail/law-sweeps/director-conflicts.mjs")],
  "director-conviction": ["Whether a person with a criminal conviction may serve as a director", () => import("@/workers/gmail/law-sweeps/director-conviction.mjs")],
  "director-reliance": ["A director who knows a report or figure is doubtful cannot rely on it", () => import("@/workers/gmail/law-sweeps/director-reliance.mjs")],
  "director-removal": ["Who can remove an elected director and when a seat can be declared vacant", () => import("@/workers/gmail/law-sweeps/director-removal.mjs")],
  "director-resignation": ["How a director's resignation takes effect and whether it can be withdrawn", () => import("@/workers/gmail/law-sweeps/director-resignation.mjs")],
  "director-stake": ["A contract or settlement between the association and one of its directors needs approval by disinterested directors", () => import("@/workers/gmail/law-sweeps/director-stake.mjs")],
  "directors-records": ["A director's own right to inspect association books and records", () => import("@/workers/gmail/law-sweeps/directors-records.mjs")],
  "dispute-channel": ["A dispute process (meet and confer, hearing, mediation, arbitration) the owner can start and the association must join", () => import("@/workers/gmail/law-sweeps/dispute-channel.mjs")],
  "dues-notice-before-collection": ["Written notice required before unpaid dues go to a lawyer or collector or a lien", () => import("@/workers/gmail/law-sweeps/dues-notice-before-collection.mjs")],
  "electronic-notice": ["Whether the association may send formal notices by email and whether owner consent is needed", () => import("@/workers/gmail/law-sweeps/electronic-notice.mjs")],
  "enforcement-standard": ["Statute says rules must not be enforced arbitrarily and owners must be treated alike", () => import("@/workers/gmail/law-sweeps/enforcement-standard.mjs")],
  "ev-charger-cost": ["Restrictions on EV chargers may not significantly raise their cost", () => import("@/workers/gmail/law-sweeps/ev-charger-cost.mjs")],
  "ev-charger-deadline": ["Deadline to answer an EV charger request", () => import("@/workers/gmail/law-sweeps/ev-charger-deadline.mjs")],
  "existing-pets": ["Pets already kept are protected from new pet restrictions", () => import("@/workers/gmail/law-sweeps/existing-pets.mjs")],
  "fair-housing-private-suit": ["Deadline to sue in court after a disability accommodation is refused (federal Fair Housing Act)", () => import("@/workers/gmail/law-sweeps/fair-housing-private-suit.mjs")],
  "fair-housing-tenant-buyer": ["Discrimination ban when the association refuses a tenant or buyer (federal Fair Housing Act)", () => import("@/workers/gmail/law-sweeps/fair-housing-tenant-buyer.mjs")],
  "fidelity-cover": ["Association must carry fidelity or crime insurance for those who handle its money", () => import("@/workers/gmail/law-sweeps/fidelity-cover.mjs")],
  "fill-empty-seat": ["Who fills a vacant board seat, including when too few directors remain for a quorum", () => import("@/workers/gmail/law-sweeps/fill-empty-seat.mjs")],
  "fine-caps": ["Statutory cap on the amount of association fines", () => import("@/workers/gmail/law-sweeps/fine-caps.mjs")],
  "fine-hearing": ["Notice and hearing procedure before a fine", () => import("@/workers/gmail/law-sweeps/fine-hearing.mjs")],
  "fine-notice-hearing-right": ["Right to notice and a chance to be heard before a fine", () => import("@/workers/gmail/law-sweeps/fine-notice-hearing-right.mjs")],
  "fine-only-lien": ["Liens made only of fines: whether they can be foreclosed, and whether a court case comes first", () => import("@/workers/gmail/law-sweeps/fine-only-lien.mjs")],
  "fining-power": ["Power to fine must be written in the community's own declaration or documents", () => import("@/workers/gmail/law-sweeps/fining-power.mjs")],
  "foreclosure": ["Conditions before the association may foreclose for unpaid dues", () => import("@/workers/gmail/law-sweeps/foreclosure.mjs")],
  "good-standing": ["Association whose corporate registration lapsed, was suspended or dissolved: reinstatement and effect on what it did meanwhile", () => import("@/workers/gmail/law-sweeps/good-standing.mjs")],
  "governing-docs": ["Changing the declaration, rules and bylaws: vote, notice, recording, effect on past matters, owners' access to the documents", () => import("@/workers/gmail/law-sweeps/governing-docs.mjs")],
  "harassment-orders": ["Civil protective order against a neighbor, director or resident who threatens, stalks or harasses", () => import("@/workers/gmail/law-sweeps/harassment-orders.mjs")],
  "hazard-water-sewage-offices": ["Which state office takes reports of water shutoff or sewage", () => import("@/workers/gmail/law-sweeps/hazard-water-sewage-offices.mjs")],
  "hearing-notice-days": ["Number of days set by law before a fine: hearing notice, time to cure, time to request a hearing", () => import("@/workers/gmail/law-sweeps/hearing-notice-days.mjs")],
  "home-access": ["Suspending privileges may not block the owner's access to their own home", () => import("@/workers/gmail/law-sweeps/home-access.mjs")],
  "home-choice": ["Whether rules can control things inside the owner's home, including which company the owner hires", () => import("@/workers/gmail/law-sweeps/home-choice.mjs")],
  "inside-unit": ["Condo owner's right to paint, change floors or remodel inside the unit", () => import("@/workers/gmail/law-sweeps/inside-unit.mjs")],
  "insurance-certificate": ["Association insurance: notice before cancellation, owner's right to get a certificate from the insurer", () => import("@/workers/gmail/law-sweeps/insurance-certificate.mjs")],
  "insurance-lapse-notice": ["Owners must be told when the association's insurance lapses, changes or cannot be obtained", () => import("@/workers/gmail/law-sweeps/insurance-lapse-notice.mjs")],
  "insurance-replacement-cost": ["Association property insurance must be at replacement cost", () => import("@/workers/gmail/law-sweeps/insurance-replacement-cost.mjs")],
  "insured-loss-repair": ["Who must repair, and how promptly, after damage to what the condo association insures", () => import("@/workers/gmail/law-sweeps/insured-loss-repair.mjs")],
  "landlord-disclosure": ["Landlord must give the tenant the owner's and manager's name and address in writing", () => import("@/workers/gmail/law-sweeps/landlord-disclosure.mjs")],
  "late-fees": ["Limits on late fees and interest on dues, grace period, order payments are applied", () => import("@/workers/gmail/law-sweeps/late-fees.mjs")],
  "lien-contest": ["Owner can serve a notice forcing the association to sue on its lien or lose it", () => import("@/workers/gmail/law-sweeps/lien-contest.mjs")],
  "maintenance-duty": ["Who must maintain and repair common elements and units, including leak damage", () => import("@/workers/gmail/law-sweeps/maintenance-duty.mjs")],
  "maintenance-plan": ["Association must keep a written maintenance plan for common elements", () => import("@/workers/gmail/law-sweeps/maintenance-plan.mjs")],
  "management": ["Community managers: license, ending management contracts, handing over records and money", () => import("@/workers/gmail/law-sweeps/management.mjs")],
  "manager-change": ["After owners take control: ending the developer's management contract, deadline for the old manager to return records and money", () => import("@/workers/gmail/law-sweeps/manager-change.mjs")],
  "meeting-comments": ["Owners' right to speak at board meetings, time limits, removing disruptive people, online access", () => import("@/workers/gmail/law-sweeps/meeting-comments.mjs")],
  "meeting-court": ["If the annual meeting is overdue, owners can get a court order or call it themselves", () => import("@/workers/gmail/law-sweeps/meeting-court.mjs")],
  "mold-housing-rules": ["Housing code treats mold or damp as a violation and reaches owner-occupied homes", () => import("@/workers/gmail/law-sweeps/mold-housing-rules.mjs")],
  "monthly-dues": ["Who sets regular dues and the budget, whether owners can veto, limits on increases", () => import("@/workers/gmail/law-sweeps/monthly-dues.mjs")],
  "no-directors-left": ["When no directors remain, any member can call a meeting or ask a court to get new ones elected", () => import("@/workers/gmail/law-sweeps/no-directors-left.mjs")],
  "office-court": ["Court or agency decides disputes over who validly holds a director seat", () => import("@/workers/gmail/law-sweeps/office-court.mjs")],
  "old-dues-lien": ["How long a lien for old dues lasts before it expires", () => import("@/workers/gmail/law-sweeps/old-dues-lien.mjs")],
  "overdue-seats": ["When a director's term ends the seat must be filled by owner election, the board cannot extend it", () => import("@/workers/gmail/law-sweeps/overdue-seats.mjs")],
  "owner-contact": ["Whether owners must give the association contact details for themselves, tenants and agents", () => import("@/workers/gmail/law-sweeps/owner-contact.mjs")],
  "owner-enforces": ["When the association does not act, an owner may enforce the rules against a neighbor", () => import("@/workers/gmail/law-sweeps/owner-enforces.mjs")],
  "owner-inquiry": ["Board must answer an owner's written question or complaint within a deadline", () => import("@/workers/gmail/law-sweeps/owner-inquiry.mjs")],
  "owner-membership": ["Every owner is automatically a member; the board cannot expel an owner", () => import("@/workers/gmail/law-sweeps/owner-membership.mjs")],
  "owner-speech": ["Owners' right to discuss association affairs, assemble and organize", () => import("@/workers/gmail/law-sweeps/owner-speech.mjs")],
  "owners-call-meeting": ["Owners can call the meeting themselves if the board ignores their petition", () => import("@/workers/gmail/law-sweeps/owners-call-meeting.mjs")],
  "presuit-offer": ["A written offer of mediation or negotiation is required before suing the association or an owner", () => import("@/workers/gmail/law-sweeps/presuit-offer.mjs")],
  "proxies-and-quorum": ["Proxies in director elections, default quorum, what happens without one", () => import("@/workers/gmail/law-sweeps/proxies-and-quorum.mjs")],
  "public-records": ["Public records requests to government: deadline, fees, what to do if refused", () => import("@/workers/gmail/law-sweeps/public-records.mjs")],
  "public-street-parking": ["Whether the association has power over parking on public streets", () => import("@/workers/gmail/law-sweeps/public-street-parking.mjs")],
  "receiver-no-quorum": ["Owners can ask a court for a receiver when the board lacks a quorum", () => import("@/workers/gmail/law-sweeps/receiver-no-quorum.mjs")],
  "receiver": ["Court appointment of a receiver for a failing or paralyzed association", () => import("@/workers/gmail/law-sweeps/receiver.mjs")],
  "records-inspection-right": ["Owner's right to inspect association records", () => import("@/workers/gmail/law-sweeps/records-inspection-right.mjs")],
  "records-penalty-amounts": ["Money penalty when the association fails to give records", () => import("@/workers/gmail/law-sweeps/records-penalty-amounts.mjs")],
  "records-penalty": ["Deadline for records and consequences of missing it: penalties, damages, attorney fees", () => import("@/workers/gmail/law-sweeps/records-penalty.mjs")],
  "records-reply": ["How the board must answer a records request: deadline, fee limit, what may be withheld", () => import("@/workers/gmail/law-sweeps/records-reply.mjs")],
  "rental-amendment": ["Whether a new rental restriction binds people who already own or already rent out", () => import("@/workers/gmail/law-sweeps/rental-amendment.mjs")],
  "rental-deposit": ["Whether the association can charge owners who rent an extra deposit or fee", () => import("@/workers/gmail/law-sweeps/rental-deposit.mjs")],
  "renter-fine-notice": ["The tenant must get notice before a fine for the tenant's or guest's conduct", () => import("@/workers/gmail/law-sweeps/renter-fine-notice.mjs")],
  "resale-certificate": ["Resale certificate or payoff statement: contents, whether it binds the association", () => import("@/workers/gmail/law-sweeps/resale-certificate.mjs")],
  "retaliation": ["Ban on retaliating against an owner for speaking up or complaining", () => import("@/workers/gmail/law-sweeps/retaliation.mjs")],
  "rules-recorded": ["Rules must be recorded, filed or delivered to owners to be enforceable", () => import("@/workers/gmail/law-sweeps/rules-recorded.mjs")],
  "security-cameras": ["Whether the association can ban an owner's security or doorbell camera", () => import("@/workers/gmail/law-sweeps/security-cameras.mjs")],
  "small-community-exemption": ["Small or low-dues communities are exempt from most of the HOA statute", () => import("@/workers/gmail/law-sweeps/small-community-exemption.mjs")],
  "solar-deemed-approval": ["What happens when a solar request is not answered in time", () => import("@/workers/gmail/law-sweeps/solar-deemed-approval.mjs")],
  "special-assessments": ["Whether owners vote on special assessments or dues increases, any caps, whether reserves are required", () => import("@/workers/gmail/law-sweeps/special-assessments.mjs")],
  "state-complaint-office": ["State office that takes owner complaints about an association and what it can do", () => import("@/workers/gmail/law-sweeps/state-complaint-office.mjs")],
  "suspend-amenities": ["Whether the association can suspend use of amenities, and the limits", () => import("@/workers/gmail/law-sweeps/suspend-amenities.mjs")],
  "term-ends-no-successor": ["A director stays in office until a successor is elected", () => import("@/workers/gmail/law-sweeps/term-ends-no-successor.mjs")],
  "terminate-community": ["Vote needed to terminate a condominium or community", () => import("@/workers/gmail/law-sweeps/terminate-community.mjs")],
  "too-late-to-sue": ["Deadline for the association to sue to remove or change something long in place", () => import("@/workers/gmail/law-sweeps/too-late-to-sue.mjs")],
  "towing": ["Towing: whether the association can tow, notice or signs required, public streets", () => import("@/workers/gmail/law-sweeps/towing.mjs")],
  "unit-access-damage": ["Association must repair damage made inside a home while reaching common elements", () => import("@/workers/gmail/law-sweeps/unit-access-damage.mjs")],
  "unit-access": ["Right to enter a neighbor's unit to find or fix a leak", () => import("@/workers/gmail/law-sweeps/unit-access.mjs")],
  "unit-line": ["Which layer of condo walls, floors and ceilings belongs to the owner or is common", () => import("@/workers/gmail/law-sweeps/unit-line.mjs")],
  "urgent-stop-orders": ["Temporary restraining orders: time limits and bond", () => import("@/workers/gmail/law-sweeps/urgent-stop-orders.mjs")],
  "utility-restore": ["Deadline to restore interrupted common water, heat, power or gas, and raising money without an owner vote", () => import("@/workers/gmail/law-sweeps/utility-restore.mjs")],
  "water-sewer-operators": ["Water and sewage systems must be run by a licensed operator", () => import("@/workers/gmail/law-sweeps/water-sewer-operators.mjs")],
  "water-wise-landscaping": ["State law stops associations banning water-saving landscaping, artificial turf or native plants", () => import("@/workers/gmail/law-sweeps/water-wise-landscaping.mjs")],
  "witness-statements": ["Unnotarized witness statement under penalty of perjury is accepted", () => import("@/workers/gmail/law-sweeps/witness-statements.mjs")],
  "work-vehicles": ["Whether the association can ban parking a work or agency vehicle at home", () => import("@/workers/gmail/law-sweeps/work-vehicles.mjs")],
};
/** 一次查法条最多带几个主题。 */
const MOST = 3;

/** 一个州一个主题的结论写成几行；读不到原文的（blocked）不算结论，空着。 */
export function line(state: string, what: string, sweep: Sweep): string {
  const name = Object.keys(sweep.where).find((x) => stateCode(x) === state), at = name ? sweep.where[name] : undefined;
  if (!name || !at || (!at.has && !at.none)) return "";
  const when = `Checked ${at.checked ?? sweep.checked}.`, from = source(at.url), read = from === at.url ? at.url : `${from}, ${at.url}`;
  return at.has
    ? `- ${what}\n  ${name}: FOUND, ${at.has}.${at.quote ? ` The text reads: "${at.quote}"` : ""} ${at.url} ${when}`
    : `- ${what}\n  ${name}: NOT FOUND in what we read (${read}). That does not prove there is none elsewhere. ${when}`;
}

/** 这一问在表里有现成结论的，连同说明一起返回；没有就是空字。seen：这回合已经给过的主题，不再给。 */
export async function tableFor(call: typeof gateway, state: string, question: string, seen: Set<string>): Promise<{ text: string; usd: number; topics: string[] }> {
  const code = stateCode(state), none = { text: "", usd: 0, topics: [] as string[] };
  if (!code || !question.trim()) return none;
  const r = await call({
    why: "law-table", model: HELPER_MODEL, note: "", effort: "low", maxTokens: 500, timeout: 15_000, toolChoice: "pick",
    system: `We have already checked the topics below in every US state and territory. Given a legal question, pick the topics whose recorded answer would help settle it: at most ${MOST}, closest first. Pick a topic only if the question really asks about that thing; an empty list is a good answer.\n\n${Object.entries(TOPICS).map(([id, [what]]) => `${id}: ${what}`).join("\n")}`,
    messages: [{ role: "user", content: question.slice(0, 2000) }],
    tools: [{ type: "function", function: { name: "pick", description: "The topics that bear on the question.", parameters: { type: "object", properties: { topics: { type: "array", maxItems: MOST, items: { type: "string" } } }, required: ["topics"] } } }],
  }).catch(() => null);
  if (!r) return none;
  let picked: unknown;
  try { picked = (JSON.parse(r.message.tool_calls?.[0]?.function.arguments || "{}") as { topics?: unknown }).topics; } catch {}
  const topics = (Array.isArray(picked) ? picked.map(String) : []).filter((id) => Object.hasOwn(TOPICS, id) && !seen.has(`${code}:${id}`)).slice(0, MOST);
  const lines: string[] = [];
  for (const id of topics) {
    const got = line(code, TOPICS[id][0], (await TOPICS[id][1]()).default as Sweep);
    if (got) { lines.push(got); seen.add(`${code}:${id}`); }
  }
  const text = lines.length ? `[From our own table of checked conclusions, not a passage. FOUND and NOT FOUND are about the one thing each line names; give it as recorded, no wider. A section cited may govern only condos, or only HOAs, or take effect later.]\n${lines.join("\n")}` : "";
  return { text, usd: r.usd, topics };
}
