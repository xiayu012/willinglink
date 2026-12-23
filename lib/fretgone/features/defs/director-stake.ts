import { STAKE_WRITERS, stakeJoint, stakeLetter, stakeResolution } from "@/workers/gmail/director-stake.mjs";
import { STATE } from "../common";
import { type Answers, checks, choicesOf, SIGN, texts, type FeatureManifest } from "../types";

// 一位董事自己就是争议的另一方，却还在替协会做决定（2026-12-23，r/HOA 12lyft4 德州）。设计理由在 director-stake.mjs。
const facts = (a: Answers) => ({ ...texts(a, "writer", "who", "matter", "sides", "actions", "limit", "meeting", "state", "hoaName", "name", "home"), ...checks(a, "money") });

export const directorStake: FeatureManifest = {
  id: "director-stake",
  title: "A director is on the other side of a dispute with us",
  what: "A board member claims land, money or a right against the association, or is being investigated in a matter with it, and still votes, controls the money or talks to the lawyer. It writes to every director with a resolution to vote on: that director stays out of this one matter, the others choose the lawyer and get a neutral finding, and two uninvolved directors approve payments. It does not need the director to resign or be removed.",
  example: "We are a property owners association in Texas. One of our board members bought a piece of land we believe belongs to the association, and the county is looking into it. She won't resign, two other directors are her friends, she runs the finances and keeps pushing lawsuits. I'm on the board too. How do we keep her out of this decision?",
  pickNote: "When the director is personally the opposing side: land, a claim, a debt or a lawsuit with the association. When a director or relative profits from a contract: conflict-notice. When owners want directors out: petition. When a director's term ran out without an election: board-election (overdue). When money is already missing: missing-money.",
  audience: "both",
  lawSwept: true,
  card: { group: "board", button: "Keep them out of this decision", text: "A director fighting the association over land or money, and still voting on it? Give the board a resolution it can adopt now, without removing anyone." },
  steps: () => [
    { title: "What the president can do", text: "In most bylaws the president has no power to suspend a director. A seat on the board belongs to the owners. Being treasurer is different: that is a job, and in most bylaws the board chooses who does it by an ordinary vote." },
    { title: "Send it to every director, that one too", text: "Hiding it would hand over the best argument against it. The resolution protects both sides: no lien or cutoff over this matter, and a chance to be heard." },
    { title: "If the votes are not there", text: "Ask for the vote anyway, by name, in the minutes. It is hard to explain to owners why someone should decide their own case. Neighbors can sign the same requests with the button under the letter." },
    { title: "Find out who owns the land first", text: "Order a title search and a survey now, and ask the attorney at the first meeting whether a notice of the claim should be recorded, so that the land is not sold on in the meantime. Do not call it stolen before you have the answer." },
    { title: "Look up when that seat was last elected", text: "If the term has run out, there may be no need to remove anyone: owners are due a vote. “The board election was not run fairly” has a letter for that.", href: "/#board-election-preview" },
    { title: "Owners who were charged", text: "Each owner with a fee, lien or foreclosure threat can ask which meeting approved it. “Dispute an HOA fine” writes that letter.", href: "/#fine-dispute-preview" },
  ],
  recipient: "Board email (all directors)",
  fields: [
    { key: "writer", kind: "choice", label: "Who is writing?", options: choicesOf(STAKE_WRITERS), about: "director if the person sits on the board, also as president or treasurer; owner otherwise" },
    STATE,
    { key: "who", kind: "text", label: "Which director (e.g. Dana Lee; the treasurer)", about: "Which director (e.g. Dana Lee; the treasurer)", required: true, ask: "Which board member is on the other side?" },
    { key: "matter", kind: "text", long: true, label: "What the dispute is about, in neutral words (e.g. who owns the lot at 12 Pine Road)", about: "What the dispute is about, in neutral words (e.g. who owns the lot at 12 Pine Road)", required: true, ask: "What is the dispute with that board member about?" },
    { key: "sides", kind: "text", long: true, label: "Where it stands (e.g. they bought it in March; the county is checking the old plat)", about: "Where it stands (e.g. they bought it in March; the county is checking the old plat)" },
    { key: "money", kind: "check", label: "This director handles the association's money.", about: "true if that director is treasurer or controls the finances" },
    { key: "limit", kind: "text", exact: true, label: "Two approvals for payments above this amount (e.g. 500)", about: "Two approvals for payments above this amount (e.g. 500)", when: (a) => a.money === true },
    { key: "actions", kind: "text", long: true, label: "Steps taken without a board vote, as far as you know (e.g. liens on two homes; $15,000 in fees to one owner)", about: "Steps taken without a board vote, as far as you know (e.g. liens on two homes; $15,000 in fees to one owner)" },
    { key: "meeting", kind: "text", exact: true, label: "Next board meeting (e.g. January 12)", about: "Next board meeting (e.g. January 12)" },
    ...SIGN,
  ],
  subject: "For a vote: a matter between the association and one of our directors",
  second: (a) => ({ title: "The resolution to adopt", recipient: "Attach it to the letter above", subject: "Resolution: a matter between the association and one of its directors", body: stakeResolution(facts(a)), watch: false }),
  joint: (a) => stakeJoint(facts(a)),
  letter: (a) => stakeLetter(facts(a)),
};
