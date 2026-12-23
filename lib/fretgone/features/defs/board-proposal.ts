import { PROPOSAL_KINDS, boardProposalLetter, ownersNotice, proposalJointItems, votersNotice } from "@/workers/gmail/board-proposal.mjs";
import { STATE } from "../common";
import { type Answers, checks, choicesOf, SIGN, type FeatureManifest } from "../types";

// 把提议排上董事会的议程（2026-12-18，车轮找到的缺口）：想让董事会采纳、修改、取消一条规则或对一件事做决定。
// 业主或一位董事都能用。没有后台流程，不引法条；从自己的邮箱发出。
const inform = (a: Answers) => a.kind === "inform";
const standard = (a: Answers) => a.kind === "standard";
const solar = (a: Answers) => a.kind === "solar";
const toDirectors = (a: Answers) => inform(a) || standard(a) || solar(a);
const draft = (a: Answers) => a.kind === "draft";
const voted = (a: Answers) => draft(a) && (a.ownersVote === true || (typeof a.vote === "string" && a.vote.trim() !== ""));

export const boardProposal: FeatureManifest = {
  id: "board-proposal",
  title: "Get your proposal on the board's agenda",
  what: "You want the board to adopt, change or drop a rule or policy, or to decide on something the community needs, or it sent owners a draft rule or bylaw change you want changed before the board or the owners vote (when owners vote, you also get a letter to the other owners): send the proposal in writing, ask for it to be put on the next open meeting's agenda, voted on and recorded, and for the result with reasons. A director who wants all owners to hear about big work and a possible special assessment before the bill gets two letters: one that asks the other directors to agree, and the message to all owners, ready to send. A director who wants rules enforced while the others object, or a new board starting after years of light enforcement, gets two as well: one that asks the directors to agree on what is checked, by whom and in what steps, and the message to every home.",
  example: "Owners in our HOA get fined for trash cans because no time is written down anywhere. I want the board to adopt a rule that cans may be at the curb from 6 pm the evening before pickup until 8 pm on pickup day, and 14 owners on my street support it. I'd like to speak for it at the meeting. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "Also when a board gets its first solar panel request and wants fair installation rules (kind solar). When the person wants the board to make a decision it has not made: adopt or change a rule or policy, change a draft rule or bylaw amendment before the board or the owners vote on it, drop a plan, fund or arrange something. Also when one owner has been doing or paying for shared upkeep alone and wants the community to agree on a plan and split it. Also for a director whose fellow directors will not take up an item, or who wants to tell all owners about coming work before the price is known (once there is a price and the board needs the money, use special-assessment-vote). Also when directors disagree about sending violation notices, or one of them has been reporting homes alone: standard, before any notice to one owner. Not when the board already changed a rule and they object (use the rule tools), and not for changing the recorded governing documents by owner vote.",
  audience: "both",
  card: { group: "board", button: "Send a proposal to the board", text: "Want the board to adopt, change or drop a rule, or to decide on something? Send your proposal in writing and ask for it to go on the next meeting's agenda and be voted on." },
  steps: (a) => voted(a) ? [
    ...(a.ballotOut === true ? [{ title: "Do not send your ballot in yet", text: "Check the last day to vote and send the letter today. If no answer comes in time, vote on the words as they are written, not on what someone says they mean. Not voting is not always neutral: when the count is against all homes, it works like a no." }] : []),
    { title: "Ask the board to change the text", text: a.ballotOut === true ? "The first letter asks for a new ballot with the finished text, what happens to ballots already in, and how the votes are counted." : "The first letter asks to vote on the disputed part by itself, to send every owner the full text, and to say how owners can vote without coming." },
    { title: "Write to the other owners", text: "They decide the vote, so send them the second letter now. Owners who live elsewhere often do not vote unless someone tells them how. If you do not have their addresses, ask the manager to forward it." },
    { title: "Show the board the count", text: "Neighbors can sign the same request with the button under the letter, or use Ask every owner what they prefer." },
    { title: "Planning work in your own home?", text: "Send Get a change to your home approved as well, before the vote, and get the written answer before you buy anything." },
  ] : a.kind === "draft" ? [
    { title: "Say what to change", text: "List the changes you want in the draft: what is unclear, missing or unfair, and the wording you would accept." },
    { title: "Ask before the vote", text: "The letter asks for the meeting date, the provision that lets the board make this rule itself, the revised text before the vote, and a written answer. It cites a law only when the draft reaches inside your home and your state has one." },
    { title: "Bring your neighbors in", text: "If other owners feel the same, name them here, or use “Ask every owner what they prefer” and show the board the count." },
  ] : inform(a) ? [
    { title: "Get the directors to agree", text: "Send them the first letter with the message to owners. If they do not answer, use Decide without a board meeting: each director signs on their own page." },
    { title: "Then tell every owner the same thing", text: "What is known, what is not decided, and when they can ask. Call it an information meeting, because owners expect to vote at an owners' meeting. If most directors will discuss the work there, announce it as an open board meeting too." },
    { title: "When you have a price", text: "Use Ask every owner what they prefer to choose between ways to pay, and Raise the money for a big repair for the notice, the count and the payments." },
  ] : solar(a) ? [
    { title: "Get the directors to agree", text: "Send them the first letter with the message for every home. If they do not answer, use Decide without a board meeting: each director signs on their own page." },
    { title: "Let owners comment before the vote", text: "Send the second letter to all owners. Ask your attorney what notice your state and documents require before a new rule." },
    { title: "Answer the first owner now", text: "Do not let the first request wait for the rule. Use Answer a request to change a home and review it by the same points." },
  ] : standard(a) ? [
    { title: "Get the directors to agree on the steps", text: "Send them the first letter with the message for every home. Argue about the steps, not about any one house. If they do not answer, use Decide without a board meeting: each director signs on their own page." },
    { title: "Then tell every home the same thing", text: "Send the second letter to all owners before the first check. Mail it to homes without an email." },
    { title: "Give it to the manager", text: "Send your manager the board's vote and the steps. The manager does the checks and sends the reminders, so that no director has to report a neighbor." },
    { title: "If one home still does nothing", text: "Use Handle a rule violation for that home. It writes the notice, follows the dates and runs the hearing your state asks for." },
    { title: "Not sure owners want these rules?", text: "Use Ask every owner what they prefer first. A rule that most homes stand behind is much easier to keep." },
  ] : [
    { title: "Write the proposal as you want it adopted", text: "One or two sentences the board could vote on as written. Add why, and who else supports it." },
    { title: "Ask for the agenda and a vote", text: "The letter asks the board to put it on the next open meeting's agenda, vote, and record the vote in the minutes." },
    { title: "Ask for the result", text: "It asks for the decision in writing and, if it is a no, the reason and what change would make it acceptable. It cites no law." },
    { title: "Let neighbors sign the same request", text: "The button under the letter gives you a signing link to forward. One signature per home, with no comment box, so people sign only the request itself. We deliver the joint letter to the board." },
  ],
  recipient: "Board email",
  fields: [
    { key: "kind", kind: "choice", label: "What do you want the board to do?", about: "solar if a director or committee member has a request for solar panels and the documents say nothing about them; draft if the board has already sent out a draft or proposed rule and has not voted on it yet; adopt if a new rule or policy the person proposes; change if changing an existing one; drop if dropping a rule or plan; volunteer if neighbors want to do or pay for work on a shared area themselves; standard if a director wants the rules enforced and the directors disagree about it, one director has been reporting homes alone, or a new board is starting to enforce after years of little enforcement; decide if another decision such as funding, hiring or arranging something", options: choicesOf(PROPOSAL_KINDS as Record<string, string>) },
    { key: "proposal", kind: "text", long: true, label: "Your proposal, as you want it adopted", about: "the proposal the person wants the board to adopt or decide, in their own words; for a draft rule, only the changes they ask for", required: true, requiredWhen: (a) => !(draft(a) && a.vague === true), ask: "What exactly do you want the board to adopt or decide?", when: (a) => !toDirectors(a) },
    { key: "ownersVote", kind: "check", label: "Owners vote on it, not only the board.", about: "true if the draft changes the CC&Rs, declaration or bylaws by a vote of the owners or members, even when no date is known", when: draft },
    { key: "ballotOut", kind: "check", label: "The ballot has already gone out.", about: "The ballot has already gone out.", when: voted },
    { key: "vague", kind: "check", label: "The wording does not say who or what it covers.", about: "The wording does not say who or what it covers.", when: voted },
    { key: "slanted", kind: "check", label: "The ballot or its explanation gives only one side.", about: "The ballot or its explanation gives only one side.", when: (a) => voted(a) && a.ballotOut === true },
    { key: "vote", kind: "text", label: "If owners vote on it: when and where (e.g. at the annual meeting, March 15, 2027)", about: "If owners vote on it: when and where (e.g. at the annual meeting, March 15, 2027)", when: draft },
    { key: "clause", kind: "text", label: "The sentence you object to, copied from the draft", about: "The sentence you object to, copied from the draft", when: draft, long: true },
    { key: "inside", kind: "check", label: "It limits what I may do inside my own home (paint, floors, kitchen).", about: "It limits what I may do inside my own home (paint, floors, kitchen).", when: draft },
    { key: "wrongDate", kind: "text", label: "What is wrong with the meeting date or notice, if anything (e.g. the bylaws say a weekend in March; it is set for a Monday at 1:30 pm)", about: "What is wrong with the meeting date or notice, if anything (e.g. the bylaws say a weekend in March; it is set for a Monday at 1:30 pm)", when: draft },
    { ...STATE, required: false, ask: undefined, when: (a) => solar(a) || (draft(a) && a.inside === true) },
    { key: "work", kind: "text", label: "What work is coming (e.g. a new roof and repairs to the outside walls)", about: "What work is coming (e.g. a new roof and repairs to the outside walls)", when: inform },
    { key: "meeting", kind: "text", label: "When and where owners can ask questions (e.g. January 20, 2027, 7 pm, in the lobby)", about: "When and where owners can ask questions (e.g. January 20, 2027, 7 pm, in the lobby)", when: inform },
    { key: "assessment", kind: "check", label: "Owners will probably have to pay a special assessment.", about: "Owners will probably have to pay a special assessment.", when: inform },
    { key: "rules", kind: "text", label: "The rules to check (e.g. mowing, edging, weeds in beds, dead plants)", about: "the few rules the board wants kept, as a short list, only those the person named", when: standard },
    { key: "start", kind: "text", label: "Date of the first check (optional)", about: "the date of the first check, only if the board has one", when: standard },
    { key: "why", kind: "text", long: true, label: "Why", about: "why the person wants this, if said" },
    { key: "support", kind: "text", label: "Who else supports it (optional, e.g. 14 owners on Elm Street)", about: "who else supports the proposal, if said", when: (a) => !toDirectors(a) },
    { key: "offer", kind: "text", label: "What you and your neighbors would put in (optional, e.g. a Saturday of work and $400 for plants)", about: "what the person and neighbors offer to contribute: time, money, materials, if said", when: (a) => !toDirectors(a) },
    { key: "speak", kind: "check", label: "I want to speak for it at the meeting.", about: "true if the person wants to speak at the meeting", when: (a) => !toDirectors(a) },
    { key: "director", kind: "check", label: "I am a member of the board.", about: "true if the person is a director or board member themselves" },
    { key: "committee", kind: "check", label: "I am on the architectural committee.", about: "true if the person serves on the architectural or design review committee and is not a director", when: (a) => !inform(a) && a.director !== true },
    ...SIGN,
  ],
  /* 写给自己董事会同事的，签字走 decide-without-meeting，不用我们催。 */
  watch: (a) => !toDirectors(a),
  subject: (a) => (solar(a) ? "Solar panels: let us agree on clear points" : standard(a) ? "Let us agree on one way to enforce the rules" : inform(a) ? "Let us tell all owners about the coming work" : a.kind === "draft" ? voted(a) ? "Changes to the draft before owners vote" : "Changes to the draft rule before the board votes" : "Proposal for the board's next meeting agenda"),
  joint: (a) => proposalJointItems({ vote: typeof a.vote === "string" ? a.vote : "", kind: typeof a.kind === "string" ? a.kind : "", proposal: typeof a.proposal === "string" ? a.proposal : "", ...checks(a, "director", "ownersVote", "vague") }),
  letter: (a) => boardProposalLetter({ ...a, kind: typeof a.kind === "string" ? a.kind : "", ...checks(a, "speak", "director", "committee", "assessment", "inside", "ownersVote", "vague", "ballotOut", "slanted") }),
  second: (a) => {
    const kind = typeof a.kind === "string" ? a.kind : "";
    return ownersNotice({ ...a, kind, ...checks(a, "assessment") }) ?? votersNotice({ ...a, kind, ...checks(a, "inside", "ownersVote", "vague", "ballotOut") });
  },
};
