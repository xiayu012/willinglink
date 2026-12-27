// 招：全部法条扫描里摘的（jimmy 2026-12-27 同意试做）。给哪个州、哪条、读没读过原文，直接读扫描文件，不在这里抄第二遍。
// read: true 只给扫描里留了原句（quote）的州；没留原句的一律 false，不能当法律用。原句放在 note 里：扫描“有”只表示这个主题有条文，不保证带招里说的后果。
// holds 里没有的州：可能是读过没有，也可能是没读到（blocked），别当成一定没有。
import type { Lever, State } from "../types";
import agendaLimit from "@/workers/gmail/law-sweeps/agenda-limit.mjs";
import agendaPetition from "@/workers/gmail/law-sweeps/agenda-petition.mjs";
import amendmentRecorded from "@/workers/gmail/law-sweeps/amendment-recorded.mjs";
import annualMeetingCourtOrMembers from "@/workers/gmail/law-sweeps/annual-meeting-court-or-members.mjs";
import attorneyFeesBeforeHearing from "@/workers/gmail/law-sweeps/attorney-fees-before-hearing.mjs";
import boardActionChallenge from "@/workers/gmail/law-sweeps/board-action-challenge.mjs";
import boardWrittenConsent from "@/workers/gmail/law-sweeps/board-written-consent.mjs";
import budgetNoQuorum from "@/workers/gmail/law-sweeps/budget-no-quorum.mjs";
import candidateStanding from "@/workers/gmail/law-sweeps/candidate-standing.mjs";
import collectionBoardVote from "@/workers/gmail/law-sweeps/collection-board-vote.mjs";
import collectionCosts from "@/workers/gmail/law-sweeps/collection-costs.mjs";
import curedBeforeFine from "@/workers/gmail/law-sweeps/cured-before-fine.mjs";
import damageChargeHearing from "@/workers/gmail/law-sweeps/damage-charge-hearing.mjs";
import deemedApproval from "@/workers/gmail/law-sweeps/deemed-approval.mjs";
import directorAssent from "@/workers/gmail/law-sweeps/director-assent.mjs";
import directorConflicts from "@/workers/gmail/law-sweeps/director-conflicts.mjs";
import directorRemoval from "@/workers/gmail/law-sweeps/director-removal.mjs";
import directorsRecords from "@/workers/gmail/law-sweeps/directors-records.mjs";
import disputeChannel from "@/workers/gmail/law-sweeps/dispute-channel.mjs";
import duesNoticeBeforeCollection from "@/workers/gmail/law-sweeps/dues-notice-before-collection.mjs";
import enforcementStandard from "@/workers/gmail/law-sweeps/enforcement-standard.mjs";
import evChargerDeadline from "@/workers/gmail/law-sweeps/ev-charger-deadline.mjs";
import existingPets from "@/workers/gmail/law-sweeps/existing-pets.mjs";
import fairHousingPrivateSuit from "@/workers/gmail/law-sweeps/fair-housing-private-suit.mjs";
import fairHousingTenantBuyer from "@/workers/gmail/law-sweeps/fair-housing-tenant-buyer.mjs";
import fidelityCover from "@/workers/gmail/law-sweeps/fidelity-cover.mjs";
import fillEmptySeat from "@/workers/gmail/law-sweeps/fill-empty-seat.mjs";
import fineHearing from "@/workers/gmail/law-sweeps/fine-hearing.mjs";
import fineNoticeHearingRight from "@/workers/gmail/law-sweeps/fine-notice-hearing-right.mjs";
import fineOnlyLien from "@/workers/gmail/law-sweeps/fine-only-lien.mjs";
import finingPower from "@/workers/gmail/law-sweeps/fining-power.mjs";
import foreclosure from "@/workers/gmail/law-sweeps/foreclosure.mjs";
import harassmentOrders from "@/workers/gmail/law-sweeps/harassment-orders.mjs";
import hazardWaterSewageOffices from "@/workers/gmail/law-sweeps/hazard-water-sewage-offices.mjs";
import hearingNoticeDays from "@/workers/gmail/law-sweeps/hearing-notice-days.mjs";
import homeAccess from "@/workers/gmail/law-sweeps/home-access.mjs";
import homeChoice from "@/workers/gmail/law-sweeps/home-choice.mjs";
import insuranceCertificate from "@/workers/gmail/law-sweeps/insurance-certificate.mjs";
import insuredLossRepair from "@/workers/gmail/law-sweeps/insured-loss-repair.mjs";
import lateFees from "@/workers/gmail/law-sweeps/late-fees.mjs";
import lienContest from "@/workers/gmail/law-sweeps/lien-contest.mjs";
import maintenanceDuty from "@/workers/gmail/law-sweeps/maintenance-duty.mjs";
import managerChange from "@/workers/gmail/law-sweeps/manager-change.mjs";
import meetingCourt from "@/workers/gmail/law-sweeps/meeting-court.mjs";
import moldHousingRules from "@/workers/gmail/law-sweeps/mold-housing-rules.mjs";
import noDirectorsLeft from "@/workers/gmail/law-sweeps/no-directors-left.mjs";
import oldDuesLien from "@/workers/gmail/law-sweeps/old-dues-lien.mjs";
import overdueSeats from "@/workers/gmail/law-sweeps/overdue-seats.mjs";
import ownerEnforces from "@/workers/gmail/law-sweeps/owner-enforces.mjs";
import ownerInquiry from "@/workers/gmail/law-sweeps/owner-inquiry.mjs";
import presuitOffer from "@/workers/gmail/law-sweeps/presuit-offer.mjs";
import publicRecords from "@/workers/gmail/law-sweeps/public-records.mjs";
import publicStreetParking from "@/workers/gmail/law-sweeps/public-street-parking.mjs";
import receiver from "@/workers/gmail/law-sweeps/receiver.mjs";
import receiverNoQuorum from "@/workers/gmail/law-sweeps/receiver-no-quorum.mjs";
import recordsPenalty from "@/workers/gmail/law-sweeps/records-penalty.mjs";
import recordsPenaltyAmounts from "@/workers/gmail/law-sweeps/records-penalty-amounts.mjs";
import renterFineNotice from "@/workers/gmail/law-sweeps/renter-fine-notice.mjs";
import resaleCertificate from "@/workers/gmail/law-sweeps/resale-certificate.mjs";
import retaliation from "@/workers/gmail/law-sweeps/retaliation.mjs";
import rulesRecorded from "@/workers/gmail/law-sweeps/rules-recorded.mjs";
import securityCameras from "@/workers/gmail/law-sweeps/security-cameras.mjs";
import solarDeemedApproval from "@/workers/gmail/law-sweeps/solar-deemed-approval.mjs";
import stateComplaintOffice from "@/workers/gmail/law-sweeps/state-complaint-office.mjs";
import suspendAmenities from "@/workers/gmail/law-sweeps/suspend-amenities.mjs";
import tooLateToSue from "@/workers/gmail/law-sweeps/too-late-to-sue.mjs";
import towing from "@/workers/gmail/law-sweeps/towing.mjs";
import unitAccess from "@/workers/gmail/law-sweeps/unit-access.mjs";
import unitAccessDamage from "@/workers/gmail/law-sweeps/unit-access-damage.mjs";
import urgentStopOrders from "@/workers/gmail/law-sweeps/urgent-stop-orders.mjs";
import utilityRestore from "@/workers/gmail/law-sweeps/utility-restore.mjs";
import waterSewerOperators from "@/workers/gmail/law-sweeps/water-sewer-operators.mjs";
import waterWiseLandscaping from "@/workers/gmail/law-sweeps/water-wise-landscaping.mjs";
import workVehicles from "@/workers/gmail/law-sweeps/work-vehicles.mjs";

type Sweep = { where: Record<string, { has?: string; quote?: string; url: string }> };
type Holds = Exclude<Lever["holds"], "anywhere">;

/** 同一招用了两个扫描时，一州取留了原句的那条。 */
function held(...sweeps: Sweep[]): Holds {
  const out: Holds = {};
  for (const sweep of sweeps) {
    for (const [name, at] of Object.entries(sweep.where)) {
      const state = name as State;
      if (!at.has || out[state]?.read) continue;
      // 有些记录的 has 只是 "records"、"approval" 这类词，不是条号。
      const cite = /\d/.test(at.has) ? at.has : "";
      out[state] = { cite, url: at.url, read: Boolean(at.quote), ...(at.quote ? { note: at.quote } : {}) };
    }
  }
  return out;
}

/** 规则文件 special-meeting-states.mjs 里的条号；那里没存原句和网址。 */
const fromRules = (cites: Partial<Record<State, string>>): Holds =>
  Object.fromEntries(Object.entries(cites).map(([state, cite]) => [state, { cite, url: "", read: false }]));

export default [
  {
    id: "sweep:approval-by-silence",
    text: "You filed a written application to change your home and the committee has not answered. In some states, often only for certain things, silence past the deadline counts as approval. Send a dated application, or a notice that the deadline has passed.",
    kind: "silence",
    needs: ["state", "single-family or condo", "what is being changed", "date the written application went in", "any written answer"],
    holds: held(deemedApproval),
    risk: "If the thing you want is not one the law covers, building it can get you ordered to remove it.",
    how: "send",
    from: ["deemed-approval"],
  },
  {
    id: "sweep:solar-approval-by-silence",
    text: "A solar application has been sitting unanswered. In a few states it is then treated as approved, or you may install anyway. Point to the deadline in writing.",
    kind: "silence",
    needs: ["state", "date the application went in", "any answer"],
    holds: held(solarDeemedApproval),
    risk: "Installing outside the legal conditions can mean taking it down.",
    how: "send",
    from: ["solar-deemed-approval"],
  },
  {
    id: "sweep:ev-charger-deadline",
    text: "The board is stalling on an electric car charger. Some states put a clock on the answer: submit an application that accepts every statutory condition, and silence past the deadline means approval or a duty to approve.",
    kind: "silence",
    needs: ["state", "condo or single-family", "who has the use of the parking space", "date the written application went in"],
    holds: held(evChargerDeadline),
    risk: "If a condition is left out the clock may not start. You pay for the charger.",
    how: "send",
    from: ["ev-charger-deadline"],
  },
  {
    id: "sweep:records-daily-penalty",
    text: "The HOA will not hand over books or records. Some states make it pay per day or per request once a properly sent written request goes unanswered; the money usually has to be claimed in court or small claims.",
    kind: "silence",
    needs: ["state", "condo or single-family", "date and mailing method of the written request", "which records"],
    holds: held(recordsPenaltyAmounts),
    risk: "Suing costs money, and in some states the loser pays the other side's fees.",
    how: "send",
    from: ["records-penalty-amounts"],
  },
  {
    id: "sweep:records-court-order",
    text: "The HOA refuses records. Send a written request, and after the statutory time ask a court to order production; in many states the HOA then pays your costs and attorney fees.",
    kind: "above",
    needs: ["state", "whether the association is a nonprofit corporation", "condo or single-family", "date of the request"],
    holds: held(recordsPenalty, recordsPenaltyAmounts),
    risk: "Filing costs money up front.",
    how: "send",
    from: ["records-penalty", "records-penalty-amounts"],
  },
  {
    id: "sweep:old-dues-lien-expired",
    text: "The HOA suddenly wants dues from years ago. In many states a lien for an assessment dies if not enforced within a set time from when it came due, so you can reject the lien for the old amounts.",
    kind: "silence",
    needs: ["state", "single-family or condo", "due date of each charge", "whether a lien was recorded or a suit filed"],
    holds: held(oldDuesLien),
    risk: "Often only the lien expires and the debt remains. Raising it may prompt them to sue sooner.",
    how: "send",
    from: ["old-dues-lien"],
  },
  {
    id: "sweep:too-late-to-force-removal",
    text: "They now want a shed, fence or other structure removed that has stood for years. Some states bar a court from forcing removal after a limitation period. Ask when they first knew and on what basis they are still in time.",
    kind: "silence",
    needs: ["state", "when it was built", "when the association knew", "whether a suit has been filed"],
    holds: held(tooLateToSue),
    risk: "Fines and dues are not covered by this. The starting date can be disputed and you must raise the defense.",
    how: "send",
    from: ["too-late-to-sue"],
  },
  {
    id: "sweep:force-lien-suit",
    text: "A lien sits on your home and you dispute it. In Florida and Indiana a statutory notice forces the association to sue by a deadline or lose the lien.",
    kind: "silence",
    needs: ["Florida or Indiana", "condo or single-family", "date the lien was recorded"],
    holds: held(lienContest),
    risk: "They may really sue, and if you lose you pay their attorney fees. The debt itself does not go away.",
    how: "send",
    from: ["lien-contest"],
  },
  {
    id: "sweep:fines-cannot-foreclose",
    text: "All you owe is fines and they threaten a lien or foreclosure. Many states forbid foreclosing for fines alone, or require a court judgment first. Say so in writing.",
    kind: "silence",
    needs: ["state", "whether any unpaid dues are included", "amount of the fines"],
    holds: held(fineOnlyLien),
    risk: "The fine is still owed, and some states still let them go to court.",
    how: "send",
    from: ["fine-only-lien"],
  },
  {
    id: "sweep:cured-so-no-fine",
    text: "You already fixed the violation and they still want to fine you. Some states bar the fine, or require a chance to cure first. Send dated photos and ask for the matter to be closed.",
    kind: "silence",
    needs: ["state", "date of the notice", "date it was fixed", "dated photos"],
    holds: held(curedBeforeFine),
    how: "send",
    from: ["cured-before-fine"],
  },
  {
    id: "sweep:no-fining-power",
    text: "They fined you but the governing documents may never give the power to fine. In some states a fine needs that written authority. Ask them to point to the clause.",
    kind: "silence",
    needs: ["state", "single-family or condo", "whether the documents have a fining clause"],
    holds: held(finingPower),
    risk: "If the clause is there, this goes nowhere.",
    how: "send",
    from: ["fining-power"],
  },
  {
    id: "sweep:no-fees-before-hearing",
    text: "Attorney fees appeared on your account before any hearing or decision. Some states forbid charging them that early. Demand in writing that they be removed.",
    kind: "silence",
    needs: ["state", "date the fees were posted", "whether a hearing has happened"],
    holds: held(attorneyFeesBeforeHearing),
    how: "send",
    from: ["attorney-fees-before-hearing"],
  },
  {
    id: "sweep:unrecorded-rule",
    text: "They enforce a rule you never saw. In a few states a rule that was not recorded, filed or given to owners cannot be enforced. Ask for the recording date and book and page number.",
    kind: "silence",
    needs: ["state", "single-family or condo", "whether the board adopted the rule", "any recording or delivery date"],
    holds: held(rulesRecorded),
    risk: "They may record it and enforce it afterwards.",
    how: "send",
    from: ["rules-recorded"],
  },
  {
    id: "sweep:unrecorded-amendment",
    text: "They rely on an amendment to the declaration that you cannot find recorded. In many states, often for condos, it has no effect until recorded. Ask for the recording number.",
    kind: "silence",
    needs: ["state", "condo or single-family", "whether the amendment has a recording number"],
    holds: held(amendmentRecorded),
    risk: "If it was recorded, this fails.",
    how: "send",
    from: ["amendment-recorded"],
  },
  {
    id: "sweep:resale-certificate-binds",
    text: "You just bought and are being asked for the seller's old balance or charges the resale certificate did not show. In many states the certificate limits what the buyer owes; some states only require disclosure. Send the certificate back to them.",
    kind: "silence",
    needs: ["state", "single-family or condo", "closing date", "amounts on the certificate", "when the assessment was adopted"],
    holds: held(resaleCertificate),
    risk: "Assessments adopted after closing are still yours.",
    how: "send",
    from: ["resale-certificate"],
  },
  {
    id: "sweep:record-your-dissent",
    text: "You are a director and disagree with a decision. In many states a director who is present and records no dissent is treated as agreeing. Have the dissent put in the minutes or deliver it in writing right away.",
    kind: "silence",
    needs: ["whether you are a director", "whether you attended", "what the minutes say"],
    holds: held(directorAssent),
    how: "self",
    from: ["director-assent"],
  },
  {
    id: "sweep:vote-down-budget",
    text: "A budget or dues increase passes unless enough owners actually vote against it, even without a quorum. To stop it you have to gather the no votes before the meeting.",
    kind: "silence",
    needs: ["state", "condo or single-family", "meeting date", "how many households will vote no"],
    holds: held(budgetNoQuorum),
    risk: "Staying home counts for the budget.",
    how: "vote",
    from: ["budget-no-quorum"],
  },
  {
    id: "sweep:void-improper-board-action",
    text: "The board decided something without the required notice or meeting. A court can undo it, but only if the challenge is filed within a short window; after that the decision stands.",
    kind: "above",
    needs: ["state", "date the minutes were approved", "what step was skipped"],
    holds: held(boardActionChallenge),
    risk: "Litigation costs money and the window is short.",
    how: "send",
    from: ["board-action-challenge"],
  },
  {
    id: "sweep:presuit-offer",
    text: "A dispute is heading to court and the other side will not talk. Some states require a written offer of mediation or arbitration first, and a side that ignores it can lose the right to recover attorney fees.",
    kind: "silence",
    needs: ["state", "type of dispute", "date the offer is sent"],
    holds: held(presuitOffer),
    risk: "You pay part of the mediator. Suing without it can get the case dismissed.",
    how: "send",
    from: ["presuit-offer"],
  },
  {
    id: "sweep:call-meeting-yourselves",
    text: "Enough owners signed for a special meeting and the board sends no notice. In a few states the signers may then send the meeting notice to all owners themselves.",
    kind: "around",
    needs: ["state", "type of community", "number of signatures and homes", "date the request was delivered"],
    holds: fromRules({ California: "Cal. Corp. Code §7511(c)", Connecticut: "Conn. Gen. Stat. §47-250", Delaware: "25 Del. C. §81-308", Vermont: "27A V.S.A. §3-108", Washington: "RCW 64.90.445(1)(b)(i)" }),
    risk: "If the count is wrong the meeting is invalid.",
    how: "send",
    from: ["special-meeting-states"],
  },
  {
    id: "sweep:elect-when-no-directors",
    text: "Every director is gone. In some states any member may call a meeting, or go to court, to elect a new board without anyone's permission.",
    kind: "around",
    needs: ["state", "whether the association is a nonprofit corporation", "whether zero directors remain"],
    holds: held(noDirectorsLeft),
    how: "send",
    from: ["no-directors-left"],
  },
  {
    id: "sweep:remaining-directors-fill-seats",
    text: "Board seats are empty and there is no quorum. In most states the remaining directors may appoint replacements even without a quorum, unless the documents say otherwise.",
    kind: "around",
    needs: ["state", "whether you are a director", "number of vacancies", "what the bylaws say"],
    holds: held(fillEmptySeat),
    risk: "The bylaws may set a different method.",
    how: "vote",
    from: ["fill-empty-seat"],
  },
  {
    id: "sweep:directors-written-consent",
    text: "The board cannot get together. Many states let directors decide by signed written consent without a meeting, except for some matters.",
    kind: "around",
    needs: ["state", "condo or single-family", "what is being decided", "how many will sign"],
    holds: held(boardWrittenConsent),
    risk: "Used on a matter the state forbids, the decision is void.",
    how: "send",
    from: ["board-written-consent"],
  },
  {
    id: "sweep:certificate-from-insurer",
    text: "The manager will not give you the association's insurance certificate. In many states the insurer must give one to an owner who asks in writing.",
    kind: "around",
    needs: ["state", "that you are an owner", "which insurer"],
    holds: held(insuranceCertificate),
    how: "send",
    from: ["insurance-certificate"],
  },
  {
    id: "sweep:fidelity-bond-claim",
    text: "Money looks like it is going into someone's pocket. Many states require the association to insure against theft by insiders. Ask the board by name for that policy and report the loss to the insurer.",
    kind: "around",
    needs: ["state", "number of homes", "condo or single-family", "what in the accounts looks wrong"],
    holds: held(fidelityCover),
    risk: "Accusing the wrong person can be defamation.",
    how: "send",
    from: ["fidelity-cover"],
  },
  {
    id: "sweep:ask-the-agency-for-records",
    text: "The HOA says the city or fire marshal requires a charge but will not show the order. Ask the government office itself under the public records law; it has a deadline to answer.",
    kind: "around",
    needs: ["state", "which office", "date the request arrives"],
    holds: held(publicRecords),
    risk: "Copying fees may apply.",
    how: "fill_form",
    from: ["public-records"],
  },
  {
    id: "sweep:report-water-sewage",
    text: "Water is off or sewage is backing up and the HOA does nothing. Report it to the state office in charge; the pressure comes from the agency, not from any automatic penalty.",
    kind: "around",
    needs: ["state", "water or sewage"],
    holds: held(hazardWaterSewageOffices),
    how: "agency complaint",
    from: ["hazard-water-sewage-offices"],
  },
  {
    id: "sweep:report-unlicensed-operator",
    text: "The community runs its own water or sewer system and no licensed operator is left. Report it to the regulator, which can enforce.",
    kind: "around",
    needs: ["state", "size of the system", "whether the association owns it"],
    holds: held(waterSewerOperators),
    risk: "Do not claim a violation you have not confirmed.",
    how: "agency complaint",
    from: ["water-sewer-operators"],
  },
  {
    id: "sweep:water-wise-yard-allowed",
    text: "The HOA bans drought-tolerant plants or artificial turf. A few states void or forbid such bans, so you can state that and go ahead within the law's conditions.",
    kind: "around",
    needs: ["state", "which change to the yard"],
    holds: held(waterWiseLandscaping),
    risk: "They may still fine you and you would contest it at a hearing.",
    how: "self",
    from: ["water-wise-landscaping"],
  },
  {
    id: "sweep:work-vehicle-allowed",
    text: "The HOA says you cannot park your work, police or utility vehicle at home. A few states forbid that ban, with conditions.",
    kind: "around",
    needs: ["state", "kind of vehicle", "where it is parked"],
    holds: held(workVehicles),
    risk: "Risk of towing while it is disputed.",
    how: "send",
    from: ["work-vehicles"],
  },
  {
    id: "sweep:public-street-not-theirs",
    text: "The HOA tickets cars on a public street. A few states say it has no authority there.",
    kind: "around",
    needs: ["state", "whether the street is public or owned by the association"],
    holds: held(publicStreetParking),
    risk: "Fails if the street turns out to be private.",
    how: "send",
    from: ["public-street-parking"],
  },
  {
    id: "sweep:security-camera-allowed",
    text: "They want your doorbell or security camera taken down. A couple of states protect owner cameras, with conditions.",
    kind: "around",
    needs: ["state", "where the camera is"],
    holds: held(securityCameras),
    risk: "A camera outside what the law covers can still be banned.",
    how: "send",
    from: ["security-cameras"],
  },
  {
    id: "sweep:keep-existing-pet",
    text: "A new pet rule would force out a pet you already had. A few states let existing pets stay.",
    kind: "around",
    needs: ["state", "when you got the pet", "when the rule passed"],
    holds: held(existingPets),
    risk: "They may still try to fine you.",
    how: "send",
    from: ["existing-pets"],
  },
  {
    id: "sweep:cannot-block-home-access",
    text: "Your gate fob or access was shut off over unpaid dues and you cannot reach your own home. Many states forbid suspensions that block that.",
    kind: "around",
    needs: ["state", "what was shut off"],
    holds: held(homeAccess),
    how: "send",
    from: ["home-access"],
  },
  {
    id: "sweep:inside-your-home",
    text: "The HOA dictates what happens inside your home or which company you must pay. Some states limit that power.",
    kind: "around",
    needs: ["state", "whether it is inside the unit and paid by you"],
    holds: held(homeChoice),
    how: "send",
    from: ["home-choice"],
  },
  {
    id: "sweep:court-or-members-call-meeting",
    text: "No annual meeting or election for too long. An owner can ask a court to order one, and in some states the members can call it themselves; some states make the association pay the costs.",
    kind: "above",
    needs: ["state", "whether it is a nonprofit corporation", "date of the last annual meeting", "whether a meeting was demanded in writing"],
    holds: held(meetingCourt, annualMeetingCourtOrMembers),
    risk: "Filing costs money and a lawyer may be needed.",
    how: "send",
    from: ["meeting-court", "annual-meeting-court-or-members"],
  },
  {
    id: "sweep:recall-deemed-done",
    text: "You filed a petition to recall directors and the board will not hold the vote. In Arizona the directors are removed if no meeting is held in time; in Nevada you can take it to the state ombudsman.",
    kind: "around",
    needs: ["Arizona or Nevada", "share of signatures", "date delivered"],
    holds: fromRules({ Arizona: "A.R.S. §33-1813", Nevada: "NRS 116.31036" }),
    risk: "A miscounted threshold undoes it.",
    how: "send",
    from: ["special-meeting-states"],
  },
  {
    id: "sweep:force-onto-agenda",
    text: "The president keeps your item off the board agenda. Florida with enough owners, or Nevada with a written complaint about a violation, require the board to put it on.",
    kind: "above",
    needs: ["state", "number of signers", "date delivered"],
    holds: held(agendaPetition),
    how: "send",
    from: ["agenda-petition"],
  },
  {
    id: "sweep:certified-questions",
    text: "You keep writing and nobody answers. Some states require the board to answer a written inquiry, usually sent by certified mail, within a set time.",
    kind: "above",
    needs: ["state", "condo or single-family", "mailing method and date"],
    holds: held(ownerInquiry),
    how: "send",
    from: ["owner-inquiry"],
  },
  {
    id: "sweep:internal-dispute-process",
    text: "You do not want to sue yet but want the board at the table. Some states give owners a dispute process the association must take part in.",
    kind: "above",
    needs: ["state", "condo or single-family", "what the dispute is"],
    holds: held(disputeChannel),
    how: "send",
    from: ["dispute-channel"],
  },
  {
    id: "sweep:complain-to-state-office",
    text: "The HOA ignores you. Some states have an office that takes complaints against associations; its powers range from registering the complaint to mediation, hearings or orders.",
    kind: "above",
    needs: ["state", "whether the internal complaint process was used"],
    holds: held(stateComplaintOffice),
    risk: "Retaliation is possible and few states forbid it.",
    how: "agency complaint",
    from: ["state-complaint-office"],
  },
  {
    id: "sweep:demand-fine-hearing",
    text: "You were fined with no notice or chance to be heard. Most states require both before a fine. Ask in writing for a hearing and for the fine to be withdrawn.",
    kind: "above",
    needs: ["state", "single-family or condo", "what notice you got", "date of the fine"],
    holds: held(fineHearing, fineNoticeHearingRight),
    risk: "There is usually no automatic cancellation, and you can lose the hearing.",
    how: "send",
    from: ["fine-hearing", "fine-notice-hearing-right"],
  },
  {
    id: "sweep:hearing-notice-too-short",
    text: "The hearing notice gave only a day or two. Some states set a minimum number of days. Point to it and ask for a new notice.",
    kind: "above",
    needs: ["state", "date the notice arrived", "hearing date"],
    holds: held(hearingNoticeDays),
    how: "send",
    from: ["hearing-notice-days"],
  },
  {
    id: "sweep:no-charge-without-hearing",
    text: "A repair or cleanup cost was put on your account alone. Some states require notice and a hearing first. Ask for both and for the evidence.",
    kind: "above",
    needs: ["state", "what the charge is for", "date posted"],
    holds: held(damageChargeHearing),
    how: "send",
    from: ["damage-charge-hearing"],
  },
  {
    id: "sweep:tenant-must-be-heard",
    text: "A tenant is fined for their own conduct but only the landlord was told. Some states require the tenant to get notice and a chance to answer.",
    kind: "above",
    needs: ["state", "whether the conduct was the tenant's"],
    holds: held(renterFineNotice),
    how: "send",
    from: ["renter-fine-notice"],
  },
  {
    id: "sweep:board-vote-before-collection",
    text: "The management company sent your account to a lawyer or recorded a lien on its own. California and Colorado require a board vote first. Ask for the record of that vote.",
    kind: "above",
    needs: ["California or Colorado", "any board resolution"],
    holds: held(collectionBoardVote),
    how: "send",
    from: ["collection-board-vote"],
  },
  {
    id: "sweep:notice-before-collection",
    text: "A lawyer or collector is after you with no formal notice first. Many states require a specific written notice before collection, fees or a lien. Point out that it is missing; a board should send it first.",
    kind: "above",
    needs: ["state", "what you received and how it was sent"],
    holds: held(duesNoticeBeforeCollection),
    risk: "They can send the notice and continue.",
    how: "send",
    from: ["dues-notice-before-collection"],
  },
  {
    id: "sweep:foreclosure-preconditions",
    text: "They threaten foreclosure over a small balance. Many states require a minimum amount or months, a board vote and notice first. Ask them to confirm each in writing.",
    kind: "above",
    needs: ["state", "amount owed", "months overdue", "whether the board voted"],
    holds: held(foreclosure),
    risk: "A court deadline to answer a filed case keeps running regardless.",
    how: "send",
    from: ["foreclosure"],
  },
  {
    id: "sweep:no-retaliation",
    text: "Fines or threats started after you spoke up. A few states forbid retaliation by the association.",
    kind: "above",
    needs: ["state", "when you spoke up", "when the penalty came"],
    holds: held(retaliation),
    how: "send",
    from: ["retaliation"],
  },
  {
    id: "sweep:equal-enforcement",
    text: "Others do the same thing and only you are cited. Some states forbid arbitrary enforcement. Ask for equal treatment and the records on the others.",
    kind: "above",
    needs: ["state", "examples of others with dates"],
    holds: held(enforcementStandard),
    risk: "Naming neighbors strains relations.",
    how: "send",
    from: ["enforcement-standard"],
  },
  {
    id: "sweep:enforce-it-yourself",
    text: "A neighbor breaks the covenants and the HOA will not act. In many states an owner can enforce a recorded covenant directly.",
    kind: "around",
    needs: ["state", "which recorded covenant is broken"],
    holds: held(ownerEnforces),
    risk: "Court costs, a countersuit and bad blood.",
    how: "self",
    from: ["owner-enforces"],
  },
  {
    id: "sweep:right-of-entry-for-leak",
    text: "Water is coming from another unit and they will not let anyone in. Many condo states give a right of entry for repairs; cite it in writing.",
    kind: "above",
    needs: ["state", "whether it is a condo", "what repair needs access"],
    holds: held(unitAccess),
    how: "send",
    from: ["unit-access"],
  },
  {
    id: "sweep:restore-after-entry",
    text: "The association entered your unit to fix a common part and left damage. Many states require it to restore promptly.",
    kind: "above",
    needs: ["state", "date of entry", "photos of the damage"],
    holds: held(unitAccessDamage),
    how: "send",
    from: ["unit-access-damage"],
  },
  {
    id: "sweep:insured-damage-repair",
    text: "The building was damaged and the association sits on an insured repair. Many states require prompt repair; ask for the start date and the claim status.",
    kind: "above",
    needs: ["state", "condo", "whether the damaged part is insured by the association"],
    holds: held(insuredLossRepair),
    how: "send",
    from: ["insured-loss-repair"],
  },
  {
    id: "sweep:restart-utilities",
    text: "A common line failed and you have no water or heat while they wait for a big project. California and Puerto Rico set deadlines to start work and let the board raise money without an owner vote.",
    kind: "above",
    needs: ["California or Puerto Rico", "condo type", "whether the outage starts in a common area"],
    holds: held(utilityRestore),
    how: "send",
    from: ["utility-restore"],
  },
  {
    id: "sweep:who-must-repair",
    text: "The HOA says the leak is your problem. State law often splits repair duty between common parts and units; quote it and ask for the repair.",
    kind: "above",
    needs: ["state", "where the leak is", "how the documents divide it"],
    holds: held(maintenanceDuty),
    risk: "The documents can change the default.",
    how: "send",
    from: ["maintenance-duty"],
  },
  {
    id: "sweep:harassment-order",
    text: "A neighbor or board member is threatening or following you. Most states let you ask a court for a civil protective order even with no family relationship.",
    kind: "above",
    needs: ["state", "dates and number of incidents", "your relationship"],
    holds: held(harassmentOrders),
    risk: "The other side will learn of it and things may escalate.",
    how: "fill_form",
    from: ["harassment-orders"],
  },
  {
    id: "sweep:emergency-court-order",
    text: "Something that cannot be undone happens within days. A court can issue a temporary restraining order, usually with a bond.",
    kind: "above",
    needs: ["state", "the date it will happen", "who is doing it", "your evidence"],
    holds: held(urgentStopOrders),
    risk: "You may lose the bond and owe damages if you are wrong.",
    how: "self",
    from: ["urgent-stop-orders"],
  },
  {
    id: "sweep:disability-accommodation",
    text: "A disability accommodation was refused or ignored. You can complain to HUD or sue in court under federal fair housing law within a time limit.",
    kind: "above",
    needs: ["date of the request", "date of the refusal"],
    holds: held(fairHousingPrivateSuit),
    risk: "The right lapses if you wait past the limit.",
    how: "fill_form",
    from: ["fair-housing-private-suit"],
  },
  {
    id: "sweep:tenant-buyer-discrimination",
    text: "The HOA rejects your tenant or buyer and it looks discriminatory. Federal fair housing law forbids that; HUD takes complaints.",
    kind: "above",
    needs: ["reason given", "protected class involved"],
    holds: held(fairHousingTenantBuyer),
    how: "agency complaint",
    from: ["fair-housing-tenant-buyer"],
  },
  {
    id: "sweep:mold-inspection",
    text: "Mold keeps growing and nothing is done. In some states housing inspectors can require a fix, including for owner-occupied homes.",
    kind: "above",
    needs: ["state", "whether you live there", "one unit or the building"],
    holds: held(moldHousingRules),
    risk: "The inspector may declare the home unfit to live in.",
    how: "agency complaint",
    from: ["mold-housing-rules"],
  },
  {
    id: "sweep:court-receiver",
    text: "The association has stopped functioning or cannot reach a quorum. A court can appoint a receiver to run it.",
    kind: "above",
    needs: ["state", "how many directors are missing", "what has stopped working"],
    holds: held(receiver, receiverNoQuorum),
    risk: "Needs a lawyer and owners usually end up paying the receiver.",
    how: "self",
    from: ["receiver", "receiver-no-quorum"],
  },
  {
    id: "sweep:overdue-election",
    text: "Director terms expired long ago and no election is held. Owners can demand one for every expired seat; New Jersey and California add stronger steps.",
    kind: "above",
    needs: ["state", "date of the last election", "term length"],
    holds: held(overdueSeats),
    how: "send",
    from: ["overdue-seats"],
  },
  {
    id: "sweep:remove-directors-by-vote",
    text: "A director should go, or the board pushed out one the owners elected. State law says who may remove a director, often only the owners.",
    kind: "above",
    needs: ["state", "who wants to remove whom and how"],
    holds: held(directorRemoval),
    risk: "Vote gathering brings conflict, and some states let the board act for cause.",
    how: "vote",
    from: ["director-removal"],
  },
  {
    id: "sweep:director-conflict",
    text: "A director steers contracts to their own side. Demand disclosure and recusal; a contract approved without them can be challenged.",
    kind: "above",
    needs: ["state", "evidence of the interest"],
    holds: held(directorConflicts),
    risk: "Unproven accusations can be defamation; undoing a contract needs a lawyer.",
    how: "send",
    from: ["director-conflicts"],
  },
  {
    id: "sweep:keep-right-to-run",
    text: "They use a violation or unpaid balance to keep you off the ballot or from voting. Some states limit or forbid that.",
    kind: "above",
    needs: ["state", "the reason given", "whether it was cured"],
    holds: held(candidateStanding),
    how: "send",
    from: ["candidate-standing"],
  },
  {
    id: "sweep:not-on-agenda",
    text: "The board voted on something not on the agenda. A few states forbid that outside emergencies.",
    kind: "above",
    needs: ["state", "the agenda and what was decided"],
    holds: held(agendaLimit),
    how: "send",
    from: ["agenda-limit"],
  },
  {
    id: "sweep:old-manager-must-hand-over",
    text: "You changed management companies and the old one keeps the money and records. Many states set a deadline to return them.",
    kind: "above",
    needs: ["state", "date the contract ended"],
    holds: held(managerChange),
    how: "send",
    from: ["manager-change"],
  },
  {
    id: "sweep:director-inspects-books",
    text: "You are a director and are refused the books. Many states give directors a strong right of inspection.",
    kind: "above",
    needs: ["whether you are a director", "whether it is a nonprofit corporation"],
    holds: held(directorsRecords),
    how: "send",
    from: ["directors-records"],
  },
  {
    id: "sweep:towing-rules-check",
    text: "Your car is about to be towed or was towed. States set signage and notice rules; check them and claim back an improper tow.",
    kind: "above",
    needs: ["state", "signs and notice given", "where the car was"],
    holds: held(towing),
    risk: "You may have to pay the tow yard first.",
    how: "send",
    from: ["towing"],
  },
  {
    id: "sweep:board-late-fees",
    text: "For boards: an owner keeps paying late. Late fees and interest can accrue within the state's caps and grace periods.",
    kind: "silence",
    needs: ["state", "single-family or condo", "how late"],
    holds: held(lateFees),
    risk: "Charging above the cap exposes the association.",
    how: "send",
    from: ["late-fees"],
  },
  {
    id: "sweep:board-collection-costs",
    text: "For boards: you want the non-payer to bear collection costs. Some states allow adding them to that owner's account after proper notice.",
    kind: "silence",
    needs: ["state", "what notice was sent"],
    holds: held(collectionCosts),
    risk: "Unreasonable charges get disputed.",
    how: "send",
    from: ["collection-costs"],
  },
  {
    id: "sweep:board-suspend-amenities",
    text: "For boards: an owner ignores dues or rules. Some states allow suspending amenity use after notice, never access to their home.",
    kind: "silence",
    needs: ["state", "reason", "whether notice and hearing were given"],
    holds: held(suspendAmenities),
    risk: "A wrongful suspension invites a claim.",
    how: "send",
    from: ["suspend-amenities"],
  },
] satisfies Lever[];
