import { amendmentBallot, amendmentVoteLetter, bansShort, RENTED, rentedHomesLetter, STAGES, voteNotes } from "@/workers/gmail/amendment-vote.mjs";
import { rentalReach } from "@/workers/gmail/amendment-vote-law.mjs";
import { STATE } from "../common";
import { type Answers, checks, choicesOf, SIGN, texts, type FeatureManifest } from "../types";

// 董事会自己要改章程，交给全体业主表决（2026-12-23，r/HOA 161ta2l 北卡限制出租；16j433y 得州改旧文件）。
// 业主请董事会受理的是 amendment，那里写出来的是一封寄给董事会的信，董事会自己用不上。
// 三步一个功能：先问、投票、公布结果。催没回的和数票接现成的“Ask every owner what they prefer”。
const facts = (a: Answers) => ({ ...texts(a, "stage", "changes", "reason", "rented", "homes", "docsPct", "voteBy", "replyTo", "results", "recorded", "starts", "state", "hoaName", "name", "role"), ...checks(a, "rental", "shortAll", "condo", "written") });
const at = (...s: string[]) => (a: Answers) => s.includes(typeof a.stage === "string" && a.stage ? a.stage : "ask");
const rental = (a: Answers) => a.rental === true;
const state = (a: Answers) => (typeof a.state === "string" ? a.state : "");

export const amendmentVote: FeatureManifest = {
  id: "amendment-vote",
  title: "You are on the board: put a change to all owners",
  what: "For a board that wants to change the declaration or covenants: limits on rentals or short stays, or old documents that need new rules. It writes to every home at each step: ask first, then the notice and a ballot with a separate vote on each change and the number of yes votes needed, then the result. For rental limits it says what happens to homes that are rented today.",
  example: "I'm Ana Reyes, president of Maple Glen, 200 single-family homes in North Carolina. We want to amend the covenants to ban rentals shorter than 30 days, and we are thinking about a cap of 20% rentals and a one-year wait before a new owner can rent. Neighbors complain about noise and parking from Airbnbs. We have not told the owners anything yet. Replies go to board@mapleglen.example.",
  pickNote: "For a director or manager whose board wants to amend the declaration, covenants or CC&Rs, rental restrictions included. An owner who wants a change the board is not proposing: amendment. An owner who objects to a change the board made or plans: rules-vote. One home that already breaks a rule in force: board-violation-notice.",
  audience: "board",
  lawSwept: true,
  noAsks: true,
  watch: false,
  card: { group: "board", button: "Put a change to all owners", text: "Your board wants to change the covenants? Ask every home first, send a ballot with one vote for each change and the number of yes votes you need, then send everyone the result." },
  steps: (a) => {
    const n = voteNotes(facts(a));
    return [
      { title: "Ask before you write", text: "Send the first letter now. To have the answers counted and the silent homes reminded, use Ask every owner what they prefer, one survey line for each change. Drop what few owners want." },
      { title: "Know your number", text: `${n.share} Check the amendment section of your declaration, because it can ask for more. Silence counts as a no, so most of the work is reaching every home, absent landlords too.` },
      ...(rental(a) ? [{ title: "Settle what happens to homes rented today", text: n.rental }] : []),
      { title: "Have a lawyer write the exact text", text: "Then come back, choose Vote, and send the notice with the ballot. Give each change its own vote. Follow the notice period and the way of voting in your bylaws. Keep every signed ballot." },
      { title: "Record it, then tell everyone", text: `${n.recorded} Then choose Done: every home gets the result and the text, also when a change failed.` },
      ...(rental(a) ? [{ title: "A home that breaks a rule today", text: "You do not have to wait for the vote. If your lawyer says the present covenants already cover it, use the board’s violation notice for that home." }] : []),
    ];
  },
  recipient: "Every owner's email",
  fields: [
    { key: "stage", kind: "choice", label: "Where are you?", options: choicesOf(STAGES), about: "vote only if they say the final text is ready and they want the ballot or the notice of the vote; done only if the owners have already voted; otherwise ask" },
    { key: "changes", kind: "text", long: true, required: true, ask: "Which changes does the board want?", label: "The changes, one on each line (e.g. No rentals shorter than 30 days)", about: "each change the board wants, one per line, each a short plain rule that an owner can say yes or no to, with only the numbers they gave; never merge two changes into one line" },
    // 给 AI 的说明直接用页面上的字，不另写一套。
    { key: "written", kind: "check", label: "Our declaration also allows adoption by a written document signed by owners, without a meeting.", about: "Our declaration also allows adoption by a written document signed by owners, without a meeting." },
    { key: "reason", kind: "text", long: true, label: "Why (e.g. neighbors complain about noise and parking)", about: "one plain sentence on the problem behind the changes; no owner or home named", when: at("ask", "vote") },
    { key: "rental", kind: "check", label: "One of the changes limits renting.", about: "true if any change limits renting, leasing or short stays" },
    { key: "rented", kind: "choice", label: "What happens to homes that are rented today?", options: choicesOf(RENTED), about: "what the board decided about homes already rented; open if they did not say", when: rental },
    { key: "shortAll", kind: "check", label: "The limit on short stays reaches every home, also one used that way today.", about: "true only if they say the ban on short stays covers everyone, including homes already used for short stays", when: (a) => bansShort(facts(a)) && rentalReach(state(a), a.condo === true).shortOk === true },
    { ...STATE, required: false, ask: undefined },
    { key: "condo", kind: "check", label: "Our community is a condominium.", about: "true if the community is a condominium" },
    { key: "homes", kind: "text", exact: true, label: "Number of homes", about: "how many homes are in the association, a plain number", when: at("ask", "vote") },
    { key: "docsPct", kind: "text", exact: true, label: "The percentage your declaration asks for to amend it, if you know (e.g. 75)", about: "the percentage of owners the declaration requires for an amendment, a plain number, if said", when: at("ask", "vote") },
    { key: "voteBy", kind: "text", exact: true, label: "When the ballots are counted (e.g. February 20, 2027, 7 pm, clubhouse)", about: "the day the ballots are counted or the meeting, if said", when: at("vote") },
    { key: "results", kind: "text", long: true, label: "The result of each change, one on each line (e.g. Short stays: passed, 151 yes and 20 no)", about: "the result of each change with the votes they gave, one per line", when: at("done") },
    { key: "recorded", kind: "text", exact: true, label: "Recording number and date", about: "the recording number, book and page, or date, if said", when: at("done") },
    { key: "starts", kind: "text", exact: true, label: "The day the new rules start", about: "the day the new rules start, if said", when: at("done") },
    { key: "replyTo", kind: "text", exact: true, label: "Where owners send answers and ballots (an email or address)", about: "the email or address where owners should reply, if said" },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. President)", about: "the sender's role, if said" },
  ],
  defaults: { stage: "ask" },
  subject: (a) => (a.stage === "done" ? "The result of the vote on our declaration" : a.written === true ? "Please sign: changes to our declaration" : a.stage === "vote" ? "Your vote is needed: changes to our declaration" : "What do you think? Changes the board is considering"),
  note: (a) => (rental(a) && state(a) ? voteNotes(facts(a)).rental : a.stage === "vote" ? "Attach the exact text of the amendment before you send this." : a.stage === "done" ? "Attach the recorded amendment before you send this." : null),
  second: (a) => {
    const f = facts(a);
    if (a.stage !== "done" && a.written === true) return { title: "The consent form: one for each home", recipient: "Print it, or attach it to the letter above", subject: "Written consent: changes to our declaration", body: amendmentBallot(f), watch: false };
    if (a.stage === "vote") return { title: "The ballot: one for each home", recipient: "Print it, or attach it to the letter above", subject: "Ballot: changes to our declaration", body: amendmentBallot(f), watch: false };
    if (a.stage === "done" && rental(a)) return { title: "To the owners who rent out a home", recipient: "Emails of the owners who rent", subject: "The new limits on renting: please tell us about your home", body: rentedHomesLetter(f), watch: false };
    return null;
  },
  letter: (a) => amendmentVoteLetter(facts(a)),
};
