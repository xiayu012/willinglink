import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight, ChevronDown, X } from "lucide-react";
import styles from "./home.module.css";
import { IdrIntakePreview } from "./idr-intake-preview";
import { RecordsRequestPreview } from "./records-request-preview";
import { FinancialDiscussionPreview } from "./financial-discussion-preview";
import { BankAccessPreview } from "./bank-access-preview";
import { CourtRecordsPreview } from "./court-records-preview";
import { FineDisputePreview } from "./fine-dispute-preview";
import { SpecialMeetingPreview } from "./special-meeting-preview";
import { BoardSeatsPreview } from "./board-seats-preview";
import { ProfilePrefill } from "./profile-prefill";
import { AccountDisputePreview } from "./account-dispute-preview";
import { EmergencyPlanPreview } from "./emergency-plan-preview";
import { ContractorNoticePreview } from "./contractor-notice-preview";
import { FollowUpPreview } from "./follow-up-preview";
import { ChatWidget } from "./open/chat-widget";
import { EvChargerPreview } from "./ev-charger-preview";
import { RepairPreview } from "./repair-preview";
import { NeighborLeakPreview } from "./neighbor-leak-preview";
import { WaterStartPreview } from "./water-start-preview";
import { NeighborRulesPreview } from "./neighbor-rules-preview";
import { ResaleDocsPreview } from "./resale-docs-preview";
import { ChangeRequestPreview } from "./change-request-preview";
import { ConflictNoticePreview } from "./conflict-notice-preview";
import { AskSearch } from "./ask-search";
import { RentalRequestPreview } from "./rental-request-preview";
import { AssessmentIncreasePreview } from "./assessment-increase-preview";
import { TowNoticePreview } from "./tow-notice-preview";
import { ManagementCompanyPreview } from "./management-company-preview";
import { AuthorityRequestPreview } from "./authority-request-preview";
import { FreeLetterPreview } from "./free-letter-preview";
import { OpenMeetingsPreview } from "./open-meetings-preview";
import { ReserveStudyPreview } from "./reserve-study-preview";
import { BoardElectionPreview } from "./board-election-preview";
import { GroupActionPreview } from "./group-action-preview";
import { DeveloperTurnoverPreview } from "./developer-turnover-preview";
import { UnauthorizedWorkPreview } from "./unauthorized-work-preview";
import { EqualEnforcementPreview } from "./equal-enforcement-preview";
import { StreetParkingPreview } from "./street-parking-preview";
import { AccessCutoffPreview } from "./access-cutoff-preview";
import { ProjectOversightPreview } from "./project-oversight-preview";
import { RulesVotePreview } from "./rules-vote-preview";
import { BoardDuesNoticePreview } from "./board-dues-notice-preview";
import { FinancialObligationsPreview } from "./financial-obligations-preview";
import { InjunctiveReliefPreview } from "./injunctive-relief-preview";
import { OwnerPowerPreview, type PowerId } from "./owner-power-preview";
import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import { AutoGrowDrafts } from "./auto-grow-drafts";

// 2026-12-12 xia：和 ChatGPT 讨论出的「有推动力」的功能（法院命令、有执行权的州机构、董事会不做业主自己做、够票直接生效）。
// 名字直接说要干成的事；小字说大意，各州的事在浮层里处理（owner-powers.mjs）。
function PowerEntries({ ids }: { ids: PowerId[] }) {
  return (
    <>
      {ids.map((id) => (
        <div className={styles.recordsEntry} key={id}>
          <div>
            <h2>{POWERS[id].title}</h2>
            <p>{POWERS[id].blurb}</p>
          </div>
          <a className={`${styles.serviceButton} ${styles.recordsStart}`} href={`#${id}-preview`}>
            {POWERS[id].title} <ArrowRight size={17} aria-hidden="true" />
          </a>
        </div>
      ))}
    </>
  );
}

const POWER_IDS: PowerId[] = ["reject-budget", "hoa-audit", "hold-meeting", "hold-election", "reverse-rule", "binding-order"];

export const metadata: Metadata = {
  title: "FretGone — HOA Support for Homeowners",
  description:
    "Free IDR and ADR support, HOA property damage claims, financial records requests, visual inspections, and ongoing mediation.",
  openGraph: {
    title: "FretGone — HOA Support for Homeowners",
    description:
      "Free IDR and ADR support, HOA property damage claims, financial records requests, visual inspections, and ongoing mediation.",
    images: [
      {
        url: "/images/community-open-gate.webp",
        width: 1536,
        height: 1024,
        alt: "A homeowner opening a garden gate into her neighborhood.",
      },
    ],
  },
};

const recommendToHoaSubject = "Recommendation: FretGone for our HOA";
const recommendToHoaBody = [
  "Hello Board,",
  "",
  "I'd like to recommend that our HOA sign up for FretGone's ongoing HOA mediation plan (https://fretgone.com).",
  "",
  "It costs $1 per unit per month, billed to the HOA. In return, every homeowner gets unlimited IDR & ADR cases, financial records requests, HOA expense discussions, visual inspections, property damage claims, and rule amendment campaigns.",
  "",
  "It would help us resolve disputes early and make community decisions together. You can reach FretGone at contact@fretgone.com.",
  "",
  "Thank you,",
].join("\n");
const recommendToHoaHref = `mailto:?cc=contact@fretgone.com&subject=${encodeURIComponent(
  recommendToHoaSubject,
)}&body=${encodeURIComponent(recommendToHoaBody)}`;

export default function Home() {
  return (
    <div className={styles.site}>
      <a className={styles.skip} href="#main">
        Skip to content
      </a>
      <header className={styles.header}>
        <a className={styles.brand} href="/" aria-label="FretGone home">
          FretGone<span>.</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="/careers">Careers</a>
        </nav>
      </header>
      <main id="main" className={styles.services} aria-label="Our services">
        <section
          id="resolution"
          className={styles.freeService}
          aria-labelledby="hero-title"
        >
          <div className={styles.freeServiceContent}>
            <p className={styles.servicePrice}>Free</p>
            <h1 id="hero-title" className={styles.titleForReaders}>IDR &amp; ADR.</h1>
            <div className={styles.freeActions}>
              <div className={styles.servicePath}>
                <a className={styles.serviceButton} href="#idr-preview">
                  Start My IDR <ArrowRight size={17} aria-hidden="true" />
                </a>
                <button
                  className={styles.stepsTrigger}
                  popoverTarget="idr-steps"
                  type="button"
                >
                  IDR steps <ChevronDown size={13} aria-hidden="true" />
                </button>
              </div>
              <div className={styles.servicePath}>
                <a className={styles.serviceButton} href="#adr-preview">
                  Start My ADR <ArrowRight size={17} aria-hidden="true" />
                </a>
                <button
                  className={styles.stepsTrigger}
                  popoverTarget="adr-steps"
                  type="button"
                >
                  ADR steps <ChevronDown size={13} aria-hidden="true" />
                </button>
              </div>
              {/* 2026-12-12 jimmy：Injunctive relief 放在 ADR 旁边。ADR 谈不拢时，请法院命令 HOA 履行；事项清单从前面继承。 */}
              <div className={styles.servicePath}>
                <a className={styles.serviceButton} href="#injunctive-relief-preview">
                  Start My Injunctive Relief <ArrowRight size={17} aria-hidden="true" />
                </a>
                <button
                  className={styles.stepsTrigger}
                  popoverTarget="injunctive-steps"
                  type="button"
                >
                  Injunctive relief steps <ChevronDown size={13} aria-hidden="true" />
                </button>
              </div>
            </div>
            <p className={styles.serviceDescription}>
              We provide free internal dispute resolution (IDR) and
              mediation-based alternative dispute resolution (ADR) for
              homeowners and HOA.
            </p>
            <p className={styles.freeUseNote}>* One free case per homeowner.</p>
            <AskSearch />
            {/* 2026-12-12 jimmy：不收进 More，全部铺开，像报纸那样分栏，用户愿意翻着找。按「我遇到什么事」分组。 */}
            <div className={styles.newsColumns}>
            <div className={styles.cardGroup}>
              <h3 className={styles.cardGroupTitle}>Fines, fees and money</h3>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>You are on the board: remind an owner about unpaid dues</h2>
                  <p>Write a courteous first notice with the amount and period, how to pay, an offer of a payment plan and a request for proof of payment if the owner thinks the records are wrong. It threatens nothing and cites no law.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#board-dues-notice-preview"
                >
                  Write the reminder <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>The board changed a rule without asking owners</h2>
                  <p>A new rule or an amendment you never voted on? Ask the board in writing for its full text, the date and the meeting or ballot, the notice owners were sent, the vote result and the number needed, and the recorded copy, and not to enforce it until then. It cites no law.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#rules-vote-preview"
                >
                  Ask how it was adopted <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>The HOA is starting a big project and owners will pay</h2>
                  <p>A roof, a facade, a pipe replacement and a big bill coming? Ask the board in writing for the contract and scope, the bids, the contractor's license and insurance, the engineer's report and the payment schedule, and for a meeting before the work starts. It cites no law.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#project-oversight-preview"
                >
                  Ask to see the project <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>The HOA shut off your gate fob, garage or mailbox</h2>
                  <p>Locked out over your account or a dispute? Ask in writing to restore the access you need to get into your home, and to see the rule, the notice and hearing, and an itemized balance with any disputed amount shown separately. It cites no law.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#access-cutoff-preview"
                >
                  Ask to restore access <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>The HOA bans parking on the street outside your home</h2>
                  <p>Fined or threatened with a tow for parking on a street that may be public? Ask the association in writing where its authority over this street comes from, whether it owns the street, how owners were told, and to hold the fine and the tow. It cites no law.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#street-parking-preview"
                >
                  Ask for the authority <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>The HOA fines you for what others do too</h2>
                  <p>Cited for something your neighbors do and nothing happens to them? Ask the board in writing for the rule and when it was first enforced, the similar complaints in the last 12 months and what was done, and to hold the fine until it replies. It cites no law and accuses no one.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#equal-enforcement-preview"
                >
                  Ask for equal enforcement <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>The developer still controls the HOA</h2>
                  <p>No elected board, no owners meeting, promised amenities not finished? Ask the developer in writing for the handover date or conditions, the first owners meeting, the directors, the budget and the recorded documents. It cites no law and can be signed together with your neighbors.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#developer-turnover-preview"
                >
                  Ask for the handover <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Do it together with your neighbors</h2>
                  <p>Dissolving an HOA or rewriting its documents takes owners together, and a joint request is harder for the board to ignore. Invite your neighbors, ask a lawyer to advise the group, tell the lender early, or sign one letter to the board together, each from your own email. We give no legal advice.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#group-action-preview"
                >
                  Start together <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>The board election was not run fairly</h2>
                  <p>Almost no notice, no way to run, ballots or proxies you doubt, or no election records? Ask in writing for the election rules and inspector, the nomination deadline and candidate list, when and where ballots are counted, and to inspect the ballots. In California we cite the election rules.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#board-election-preview"
                >
                  Ask about the election <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>The board will not plan for big repairs</h2>
                  <p>No reserve study, no funding plan, a budget nobody sees, and repairs put off? Ask the board in writing for its latest reserve study, the reserve funding plan and balance, and the current budget. In California we cite the reserve study and budget report law.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#reserve-study-preview"
                >
                  Ask for the reserve study <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Someone worked on your property without asking</h2>
                  <p>A director or the board sent a contractor onto your property, or changed your home or yard, without your permission? Ask in writing to stop, to see the written authority, and who pays for the damage. It cites no law and accuses no one.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#unauthorized-work-preview"
                >
                  Ask them to stop and show authority <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>The board does not hold or announce meetings</h2>
                  <p>No meetings, no notice, owners shut out, no minutes? Ask the board in writing for the next meeting and its agenda, to confirm owners may attend and speak, and for the last 12 months of minutes. In California we cite the open meeting law.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#open-meetings-preview"
                >
                  Ask for open meetings <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Your situation does not fit any form?</h2>
                  <p>Tell our AI assistant what happened and what you want in a few sentences. It drafts a polite letter to the board, manager, a neighbor or a vendor, with specific requests and a written reply by a date. You read it, change it and send it yourself.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#free-letter-preview"
                >
                  Write my own letter <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Is this HOA even valid? Do you have to pay?</h2>
                  <p>Never agreed to an HOA, or the association started after you bought? Ask in writing for the recorded document that gives it power over your home, and for them to hold off on liens and collections until they show it.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#authority-request-preview"
                >
                  Ask them to prove it <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Your management company is not doing its job</h2>
                  <p>Owners cannot fire a manager, but the board can. Ask the board in writing for the contract, the fees and bank statements, and put the manager's performance on the agenda. California owners get the statutes that give them that right.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#management-company-preview"
                >
                  Hold the manager accountable <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>The HOA towed your car</h2>
                  <p>Towed from the lot or threatened with it? Ask in writing for the reason, the sign or notice relied on, the towing company and the authorization. In California the law sets strict conditions and double charges when they were not met, and we cite it.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#tow-notice-preview"
                >
                  The HOA towed my car <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Dues jumped or a special assessment landed</h2>
                  <p>Ask the board in writing for the budget, the notice, the meeting minutes and the rule that allows it. In California, a big jump needs a member vote, and we cite it.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#assessment-increase-preview"
                >
                  Question a dues increase <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Dispute an HOA fine</h2>
                  <p>Make the board show the rule and give you a hearing.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#fine-dispute-preview"
                >
                  Dispute an HOA fine <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Dispute an HOA bill</h2>
                  <p>Wrong charges, late fees, a repair bill, a payment plan, or court papers over dues.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#account-dispute-preview"
                >
                  Dispute an HOA bill <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              {/* 2026-12-12 jimmy：名字直接说要干成的事；小字说大意，不念某州条文，各州的事在浮层里处理。 */}
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Make your HOA fulfill its financial obligations</h2>
                  <p>State laws may require your HOA to assess reserve needs, adopt a funding plan, and disclose financial risks to homeowners. Unite your neighbors to demand compliance.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#financial-obligations-preview"
                >
                  Make your HOA fulfill its financial obligations <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
                <div className={styles.recordsEntry}>
                  <div>
                    <h2>Get HOA financial records</h2>
                    <p>Ask your HOA for its financial records.</p>
                  </div>
                  <a
                    className={`${styles.serviceButton} ${styles.recordsStart}`}
                    href="#records-preview"
                  >
                    Get HOA financial records <ArrowRight size={17} aria-hidden="true" />
                  </a>
                </div>
                <div className={styles.recordsEntry}>
                  <div>
                    <h2>Discuss an HOA expense</h2>
                    <p>Ask the board to invite homeowners into the conversation.</p>
                  </div>
                  <a
                    className={`${styles.serviceButton} ${styles.recordsStart}`}
                    href="#financial-discussion-preview"
                  >
                    Discuss an HOA expense <ArrowRight size={17} aria-hidden="true" />
                  </a>
                </div>
              <PowerEntries ids={["reject-budget", "hoa-audit"]} />
            </div>
            <div className={styles.cardGroup}>
              <h3 className={styles.cardGroupTitle}>Repairs and damage</h3>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Water coming in? Start here</h2>
                  <p>Not sure whose problem it is? Tell us where the water seems to come from, and we point you to the right letter. If it is your own pipe or appliance, we tell you plainly to call your insurer first.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#water-start-preview"
                >
                  Water coming in? Start here <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Get a repair done</h2>
                  <p>Asked for months and still waiting? Send the board a written repair request with every date you already asked and a date to answer by. If it stays silent, we send you the next step.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#repair-preview"
                >
                  Get a repair done <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Water from your neighbor's unit</h2>
                  <p>Water coming through your ceiling or wall from the unit above? Send your neighbor a calm written note that asks for their insurer and a claim number, and keep a record. If they stay silent, we give you the next letter, to the board.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#neighbor-leak-preview"
                >
                  Water from your neighbor&apos;s unit <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Emergency repairs without a manager</h2>
                  <p>No manager means an emergency waits until a volunteer answers the phone. Ask your board to approve repair companies ahead of time, so a leak at 2 a.m. goes straight to the repair company and our AI calls them in minutes.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#emergency-plan-preview"
                >
                  Emergency repairs without a manager <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
                <div className={styles.recordsEntry}>
                  <div>
                    <h2>Settle a damage claim</h2>
                    <p>Work toward an agreement on damage and repair costs.</p>
                  </div>
                  <a
                    className={`${styles.serviceButton} ${styles.recordsStart}`}
                    href="/settlement"
                  >
                    Settle a damage claim <ArrowRight size={17} aria-hidden="true" />
                  </a>
                </div>
                <div className={styles.recordsEntry}>
                  <div>
                    <h2>Visual inspection</h2>
                    <p>Photograph anything in question, add the HOA rule, and see what the evidence supports.</p>
                  </div>
                  <a
                    className={`${styles.serviceButton} ${styles.recordsStart}`}
                    href="/inspection"
                  >
                    Visual inspection <ArrowRight size={17} aria-hidden="true" />
                  </a>
                </div>
                <div className={styles.recordsEntry}>
                  <div>
                    <h2>Stop a contractor bothering you</h2>
                    <p>Crew starting at 6 a.m., working on your lot, or blocking your driveway? The contractor can fix it fastest. Email them yourself and copy your board for the record.</p>
                  </div>
                  <a
                    className={`${styles.serviceButton} ${styles.recordsStart}`}
                    href="#contractor-notice-preview"
                  >
                    Stop a contractor bothering you <ArrowRight size={17} aria-hidden="true" />
                  </a>
                </div>
            </div>
            <div className={styles.cardGroup}>
              <h3 className={styles.cardGroupTitle}>The board or manager won’t act</h3>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>A director or manager may profit from a contract</h2>
                  <p>A director&apos;s company, a relative, or the manager&apos;s sister company doing the work? Ask the board in writing to disclose any interest and to send the contract and every bid. In a Florida condominium, the law also sets a vote and lets owners cancel the contract.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#conflict-notice-preview"
                >
                  Ask about a conflict of interest <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>A neighbor is breaking the rules</h2>
                  <p>Noise, smoke, work at the wrong hours, renters, trash? Send your neighbor a calm written note first. If it continues, we give you the letter that asks your board to enforce the rule and to answer in writing.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#neighbor-rules-preview"
                >
                  A neighbor is breaking the rules <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Get your manager to answer</h2>
                  <p>Calls and emails ignored? Email your manager from here. If there is no reply in 2 business days, our AI calls their office and tells you what they said.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#follow-up-preview"
                >
                  Get your manager to answer <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Remove directors or call a vote</h2>
                  <p>Enough owners sign and the board must hold the meeting. Or send it a letter many owners sign.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#special-meeting-preview"
                >
                  Remove directors or call a vote <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Fill empty board seats</h2>
                  <p>Too few directors and nothing gets decided? Show every owner what it costs them, and get more to serve.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#board-seats-preview"
                >
                  Fill empty board seats <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
                <div className={styles.recordsEntry}>
                  <div>
                    <h2>Make your HOA hand over records</h2>
                    <p>Use your state&apos;s courts when the HOA ignores a records request.</p>
                  </div>
                  <a
                    className={`${styles.serviceButton} ${styles.recordsStart}`}
                    href="#court-records-preview"
                  >
                    Make your HOA hand over records <ArrowRight size={17} aria-hidden="true" />
                  </a>
                </div>
                <div className={styles.recordsEntry}>
                  <div>
                    <h2>Change your HOA’s rules</h2>
                    <p>Invite your neighbors to change your governing documents together.</p>
                  </div>
                  <a
                    className={`${styles.serviceButton} ${styles.recordsStart}`}
                    href="/amendment"
                  >
                    Change your HOA’s rules <ArrowRight size={17} aria-hidden="true" />
                  </a>
                </div>
              <PowerEntries ids={["hold-meeting", "hold-election", "reverse-rule", "binding-order"]} />
            </div>
            <div className={styles.cardGroup}>
              <h3 className={styles.cardGroupTitle}>Approvals and board tasks</h3>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Rent out your home despite a limit</h2>
                  <p>The HOA caps rentals or says no? Ask for the rule, the count and your place on the list, in writing. In California, a rule that came after you bought cannot stop you, and we cite it.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#rental-request-preview"
                >
                  Rent out your home <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Get a change to your home approved</h2>
                  <p>A fence, an air conditioner, solar panels, a dryer vent, an assistance animal? Ask the board in writing, and ask for a decision with reasons by a date. If you need it because of a disability, we add the accommodation request the Fair Housing Act covers.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#change-request-preview"
                >
                  Get a change approved <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Selling? Get the HOA documents</h2>
                  <p>Closing soon and the HOA will not send the documents or the statement of what you owe? Send a written request that names your closing date. In California and Florida condominiums, the law gives the HOA a deadline, and we cite it.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#resale-docs-preview"
                >
                  Selling? Get the HOA documents <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Get an EV charger approved</h2>
                  <p>Want to charge at home? Send your board a request that agrees to every condition the law lets them set, so they have little reason to say no.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#ev-charger-preview"
                >
                  Get an EV charger approved <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.recordsEntry}>
                <div>
                  <h2>Get bank access back</h2>
                  <p>Our AI secretary runs a short online board meeting and prepares the bank papers.</p>
                </div>
                <a
                  className={`${styles.serviceButton} ${styles.recordsStart}`}
                  href="#bank-access-preview"
                >
                  Get bank access back <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
            </div>
            </div>
          </div>
        </section>
        <section
          id="ongoing"
          className={styles.paidService}
          aria-labelledby="ongoing-title"
        >
          <p className={styles.servicePrice}>
            <strong>$1</strong>
            <span> / unit / month</span>
          </p>
          <h2 id="ongoing-title" className={styles.titleForReaders}>
            Ongoing HOA
            <br />
            mediation.
          </h2>
          <div className={styles.paidTop}>
            <a className={styles.serviceButton} href={recommendToHoaHref}>
              Recommend to my HOA <ArrowRight size={18} aria-hidden="true" />
            </a>
          </div>
          <ul className={styles.serviceFeatures}>
            <li>Unlimited IDR &amp; ADR cases</li>
            <li>Unlimited HOA financial records requests</li>
            <li>Unlimited HOA expense discussions</li>
            <li>Unlimited visual inspections</li>
            <li>Unlimited HOA property damage claims</li>
            <li>Unlimited rule amendment campaigns</li>
          </ul>
          <div className={styles.paidServiceAction}>
            <p>
              Your HOA pays, based on its total unit count. Every homeowner
              gets unlimited access.
            </p>
          </div>
        </section>
        <div className={styles.servicePhoto}>
          <Image
            className={styles.servicePhotoImage}
            src="/images/community-open-gate.webp"
            alt="A homeowner opens her garden gate onto a sunlit neighborhood."
            fill
            priority
            sizes="(max-width: 760px) 100vw, (max-width: 1440px) 92vw, 1328px"
          />
        </div>
      </main>
      <AutoGrowDrafts />
      <section
        id="idr-preview"
        className={styles.idrPreview}
        aria-label="IDR preview"
      >
        <a
          href="#resolution"
          className={styles.idrClose}
          aria-label="Close IDR preview"
        >
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <ol className={styles.idrProgress}>
            <li aria-current="step" aria-label="Step 1" />
            <li>
              <span>Prepare your request</span>
            </li>
            <li>
              <span>Talk with your HOA</span>
            </li>
          </ol>
          <IdrIntakePreview subject="Formal IDR Request" />
        </div>
      </section>
      <section
        id="records-preview"
        className={styles.idrPreview}
        aria-label="HOA financial records request"
      >
        <a
          href="#resolution"
          className={styles.idrClose}
          aria-label="Close records request"
        >
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <ol className={styles.idrProgress}>
            <li aria-current="step" aria-label="Step 1" />
            <li>
              <span>Prepare your request</span>
            </li>
            <li>
              <span>Send it to your HOA</span>
            </li>
          </ol>
          <RecordsRequestPreview />
        </div>
      </section>
      <section
        id="court-records-preview"
        className={styles.idrPreview}
        aria-label="Court-backed HOA records request"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close court-backed records request">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <CourtRecordsPreview />
        </div>
      </section>
      <section
        id="fine-dispute-preview"
        className={styles.idrPreview}
        aria-label="HOA fine dispute"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close HOA fine dispute">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <FineDisputePreview />
        </div>
      </section>
      <section
        id="special-meeting-preview"
        className={styles.idrPreview}
        aria-label="Special meeting petition"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Special meeting petition">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <SpecialMeetingPreview />
        </div>
      </section>
      <ProfilePrefill />
      <section
        id="board-seats-preview"
        className={styles.idrPreview}
        aria-label="Fill empty board seats"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Fill empty board seats">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <BoardSeatsPreview />
        </div>
      </section>
      <section
        id="account-dispute-preview"
        className={styles.idrPreview}
        aria-label="HOA account dispute"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close HOA account dispute">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <AccountDisputePreview />
        </div>
      </section>
      <section
        id="follow-up-preview"
        className={styles.idrPreview}
        aria-label="Get your manager to answer"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Get your manager to answer">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <FollowUpPreview />
        </div>
      </section>
      <section
        id="water-start-preview"
        className={styles.idrPreview}
        aria-label="Water coming in? Start here"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Water coming in? Start here">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <WaterStartPreview />
        </div>
      </section>
      <section
        id="repair-preview"
        className={styles.idrPreview}
        aria-label="Get a repair done"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Get a repair done">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <RepairPreview />
        </div>
      </section>
      <section
        id="neighbor-leak-preview"
        className={styles.idrPreview}
        aria-label="Water from your neighbor's unit"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Water from your neighbor's unit">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <NeighborLeakPreview />
        </div>
      </section>
      <section
        id="neighbor-rules-preview"
        className={styles.idrPreview}
        aria-label="A neighbor is breaking the rules"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close A neighbor is breaking the rules">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <NeighborRulesPreview />
        </div>
      </section>
      <section
        id="resale-docs-preview"
        className={styles.idrPreview}
        aria-label="Selling? Get the HOA documents"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Selling? Get the HOA documents">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <ResaleDocsPreview />
        </div>
      </section>
      <section
        id="change-request-preview"
        className={styles.idrPreview}
        aria-label="Get a change to your home approved"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Get a change to your home approved">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <ChangeRequestPreview />
        </div>
      </section>
      <section
        id="conflict-notice-preview"
        className={styles.idrPreview}
        aria-label="A director or manager may profit from a contract"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close A director or manager may profit from a contract">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <ConflictNoticePreview />
        </div>
      </section>
      <section
        id="rental-request-preview"
        className={styles.idrPreview}
        aria-label="Rent out your home despite a limit"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Rent out your home despite a limit">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <RentalRequestPreview />
        </div>
      </section>
      <section
        id="assessment-increase-preview"
        className={styles.idrPreview}
        aria-label="Dues jumped or a special assessment landed"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Dues jumped or a special assessment landed">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <AssessmentIncreasePreview />
        </div>
      </section>
      <section
        id="tow-notice-preview"
        className={styles.idrPreview}
        aria-label="The HOA towed your car"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close The HOA towed your car">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <TowNoticePreview />
        </div>
      </section>
      <section
        id="management-company-preview"
        className={styles.idrPreview}
        aria-label="Your management company is not doing its job"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Your management company is not doing its job">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <ManagementCompanyPreview />
        </div>
      </section>
      <section
        id="authority-request-preview"
        className={styles.idrPreview}
        aria-label="Is this HOA even valid? Do you have to pay?"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Is this HOA even valid? Do you have to pay?">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <AuthorityRequestPreview />
        </div>
      </section>
      <section
        id="free-letter-preview"
        className={styles.idrPreview}
        aria-label="Write your own letter"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Write your own letter">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <FreeLetterPreview />
        </div>
      </section>
      <section
        id="open-meetings-preview"
        className={styles.idrPreview}
        aria-label="The board does not hold or announce meetings"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close The board does not hold or announce meetings">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <OpenMeetingsPreview />
        </div>
      </section>
      <section
        id="unauthorized-work-preview"
        className={styles.idrPreview}
        aria-label="Someone worked on your property without asking"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Someone worked on your property without asking">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <UnauthorizedWorkPreview />
        </div>
      </section>
      <section
        id="reserve-study-preview"
        className={styles.idrPreview}
        aria-label="The board will not plan for big repairs"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close The board will not plan for big repairs">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <ReserveStudyPreview />
        </div>
      </section>
      <section
        id="board-election-preview"
        className={styles.idrPreview}
        aria-label="The board election was not run fairly"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close The board election was not run fairly">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <BoardElectionPreview />
        </div>
      </section>
      <section
        id="group-action-preview"
        className={styles.idrPreview}
        aria-label="Do it together with your neighbors"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Do it together with your neighbors">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <GroupActionPreview />
        </div>
      </section>
      <section
        id="developer-turnover-preview"
        className={styles.idrPreview}
        aria-label="The developer still controls the HOA"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close The developer still controls the HOA">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <DeveloperTurnoverPreview />
        </div>
      </section>
      <section
        id="equal-enforcement-preview"
        className={styles.idrPreview}
        aria-label="The HOA fines you for what others do too"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close The HOA fines you for what others do too">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <EqualEnforcementPreview />
        </div>
      </section>
      <section
        id="street-parking-preview"
        className={styles.idrPreview}
        aria-label="The HOA bans parking on the street outside your home"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close The HOA bans parking on the street outside your home">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <StreetParkingPreview />
        </div>
      </section>
      <section
        id="access-cutoff-preview"
        className={styles.idrPreview}
        aria-label="The HOA shut off your gate fob, garage or mailbox"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close The HOA shut off your gate fob, garage or mailbox">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <AccessCutoffPreview />
        </div>
      </section>
      <section
        id="project-oversight-preview"
        className={styles.idrPreview}
        aria-label="The HOA is starting a big project and owners will pay"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close The HOA is starting a big project and owners will pay">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <ProjectOversightPreview />
        </div>
      </section>
      <section
        id="rules-vote-preview"
        className={styles.idrPreview}
        aria-label="The board changed a rule without asking owners"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close The board changed a rule without asking owners">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <RulesVotePreview />
        </div>
      </section>
      <section
        id="board-dues-notice-preview"
        className={styles.idrPreview}
        aria-label="You are on the board: remind an owner about unpaid dues"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close You are on the board: remind an owner about unpaid dues">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <BoardDuesNoticePreview />
        </div>
      </section>
      <section
        id="ev-charger-preview"
        className={styles.idrPreview}
        aria-label="Get an EV charger approved"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Get an EV charger approved">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <EvChargerPreview />
        </div>
      </section>
      <section
        id="contractor-notice-preview"
        className={styles.idrPreview}
        aria-label="Stop a contractor bothering you"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Stop a contractor bothering you">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <ContractorNoticePreview />
        </div>
      </section>
      <section
        id="emergency-plan-preview"
        className={styles.idrPreview}
        aria-label="Emergency repair plan"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Emergency repair plan">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <EmergencyPlanPreview />
        </div>
      </section>
      <section
        id="bank-access-preview"
        className={styles.idrPreview}
        aria-label="Bank access package"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close bank access package">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={`${styles.idrPanel} ${styles.idrPanelFit}`}>
          <BankAccessPreview />
        </div>
      </section>
      <section
        id="financial-discussion-preview"
        className={styles.idrPreview}
        aria-label="Homeowner financial discussion email"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close discussion email">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <ol className={styles.idrProgress}>
            <li aria-current="step" aria-label="Step 1" />
            <li><span>Choose the expense</span></li>
            <li><span>Invite homeowners to discuss</span></li>
          </ol>
          <FinancialDiscussionPreview />
        </div>
      </section>
      <section
        id="financial-obligations-preview"
        className={styles.idrPreview}
        aria-label="Make your HOA fulfill its financial obligations"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Make your HOA fulfill its financial obligations">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <FinancialObligationsPreview />
        </div>
      </section>
      <section
        id="injunctive-relief-preview"
        className={styles.idrPreview}
        aria-label="Injunctive relief"
      >
        <a href="#resolution" className={styles.idrClose} aria-label="Close Injunctive relief">
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <ol className={styles.idrProgress}>
            <li aria-current="step" aria-label="Step 1" />
            <li>
              <span>Prepare your case</span>
            </li>
            <li>
              <span>Ask the court for an order</span>
            </li>
          </ol>
          <InjunctiveReliefPreview />
        </div>
      </section>
      {POWER_IDS.map((id) => (
        <section key={id} id={`${id}-preview`} className={styles.idrPreview} aria-label={POWERS[id].title}>
          <a href="#resolution" className={styles.idrClose} aria-label={`Close ${POWERS[id].title}`}>
            <X size={36} aria-hidden="true" />
          </a>
          <div className={styles.idrPanel}>
            <OwnerPowerPreview id={id} />
          </div>
        </section>
      ))}
      <section
        id="adr-preview"
        className={styles.idrPreview}
        aria-label="ADR preview"
      >
        <a
          href="#resolution"
          className={styles.idrClose}
          aria-label="Close ADR preview"
        >
          <X size={36} aria-hidden="true" />
        </a>
        <div className={styles.idrPanel}>
          <ol className={styles.idrProgress}>
            <li aria-current="step" aria-label="Step 1" />
            <li>
              <span>Prepare your request</span>
            </li>
            <li>
              <span>Explore a way forward</span>
            </li>
          </ol>
          <IdrIntakePreview mode="adr" subject="Formal ADR Request" />
        </div>
      </section>
      <div
        id="idr-steps"
        popover="auto"
        role="dialog"
        aria-labelledby="idr-steps-title"
        className={styles.stepsPopover}
      >
        <header className={styles.popoverHeader}>
          <div>
            <h2 id="idr-steps-title">IDR steps</h2>
          </div>
          <button
            type="button"
            popoverTarget="idr-steps"
            popoverTargetAction="hide"
            className={styles.closePopover}
            aria-label="Close IDR steps"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <div className={styles.popoverBody}>
          <ol className={styles.processList}>
            <li>
              <h3>Send an Email</h3>
              <p>FretGone drafts your IDR email. All you need to do is add your HOA’s email address and click Send.</p>
            </li>
            <li>
              <h3>Wait for Your HOA to Respond</h3>
              <p>The maximum response time depends on state law and your HOA’s IDR policy.</p>
            </li>
            <li>
              <h3>Explain Your Case</h3>
              <p>After your HOA agrees to IDR, one of our volunteers will email you. Reply to that email with what happened and what you’d like to achieve.</p>
            </li>
            <li>
              <h3>FretGone Negotiates for You</h3>
              <p>FretGone handles the back-and-forth with your HOA to work toward a solution. We’ll ask for your input when needed.</p>
            </li>
            <li>
              <h3>Agreement or ADR</h3>
              <p>If both sides agree, FretGone will email the agreement for you and your HOA to e-sign. Otherwise, we’ll help you explore alternative dispute resolution (ADR).</p>
            </li>
          </ol>
        </div>
      </div>
      <div
        id="adr-steps"
        popover="auto"
        role="dialog"
        aria-labelledby="adr-steps-title"
        className={styles.stepsPopover}
      >
        <header className={styles.popoverHeader}>
          <div>
            <h2 id="adr-steps-title">ADR steps</h2>
          </div>
          <button
            type="button"
            popoverTarget="adr-steps"
            popoverTargetAction="hide"
            className={styles.closePopover}
            aria-label="Close ADR steps"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <div className={styles.popoverBody}>
          <ol className={styles.processList}>
            <li>
              <h3>Send an Email</h3>
              <p>FretGone drafts your ADR email. All you need to do is add your HOA’s email address and click Send.</p>
            </li>
            <li>
              <h3>Wait for Your HOA to Respond</h3>
              <p>Your HOA will be asked to agree to ADR and accept FretGone as a neutral mediator.</p>
            </li>
            <li>
              <h3>Explain Your Case</h3>
              <p>After your HOA agrees, one of our volunteers will email you. Reply to that email with what happened and what you’d like to achieve.</p>
            </li>
            <li>
              <h3>FretGone Mediates for Both Sides</h3>
              <p>FretGone handles the back-and-forth by email between you and your HOA to work toward a solution. We’ll only reach out when we need your input.</p>
            </li>
            <li>
              <h3>Agreement or Court</h3>
              <p>If both sides agree, FretGone will email the agreement for you and your HOA to e-sign. Otherwise, we’ll provide a record of your ADR efforts, which may be required before taking your case to court.</p>
            </li>
          </ol>
        </div>
      </div>
      <div
        id="injunctive-steps"
        popover="auto"
        role="dialog"
        aria-labelledby="injunctive-steps-title"
        className={styles.stepsPopover}
      >
        <header className={styles.popoverHeader}>
          <div>
            <h2 id="injunctive-steps-title">Injunctive relief steps</h2>
          </div>
          <button
            type="button"
            popoverTarget="injunctive-steps"
            popoverTargetAction="hide"
            className={styles.closePopover}
            aria-label="Close Injunctive relief steps"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <div className={styles.popoverBody}>
          <ol className={styles.processList}>
            <li>
              <h3>Choose What the HOA Must Do</h3>
              <p>Pick from your state&apos;s list, write your own, or give the reference of your joint letter. Its list and signatures carry over.</p>
            </li>
            <li>
              <h3>Send an Email</h3>
              <p>FretGone drafts the email to us. Add anything you already tried and click Send.</p>
            </li>
            <li>
              <h3>Get Your Case File</h3>
              <p>We email you the final request to send your HOA, the steps your state requires before court, and a case file with everything so far.</p>
            </li>
            <li>
              <h3>Try ADR if Required</h3>
              <p>Some states, like California, require you to offer ADR first. Our free ADR can be that step.</p>
            </li>
            <li>
              <h3>Ask the Court</h3>
              <p>If the HOA still won&apos;t act, you or your lawyer ask the court for an order. FretGone cannot order your HOA; a court decides.</p>
            </li>
          </ol>
        </div>
      </div>
      <footer className={styles.footer}>
        <div>
          <a className={styles.brand} href="/">
            FretGone<span>.</span>
          </a>
          <span>© {new Date().getFullYear()} FretGone LLC</span>
        </div>
        <nav aria-label="Footer navigation">
          <a href="/careers">Careers</a>
          <a href="mailto:contact@fretgone.com">Contact</a>
          <a href="tel:+16506862424">Emergency repairs: (650) 686-2424</a>
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
        </nav>
      </footer>
      <ChatWidget hideLauncher />
    </div>
  );
}
