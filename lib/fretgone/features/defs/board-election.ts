import { boardElectionLetter, ELECTION_PROBLEMS } from "@/workers/gmail/board-election.mjs";
import { STATE } from "../common";
import { standingLaw } from "@/workers/gmail/election-standing.mjs";
import { choicesOf, lists, SIGN, type Answers, type FeatureManifest } from "../types";

const standing = (a: Answers) => Array.isArray(a.problems) && a.problems.includes("standing");
const TWO_LAWS = ["Florida", "Ohio"];

// 董事会选举：通知、提名、选票和选举记录（2026-12-17，语义近邻约 1,000 个帖子）。没有后台流程：业主从自己的邮箱发。加州引读过原文的 Civil Code §5105、§5115、§5125、§5145。
export const boardElection: FeatureManifest = {
  id: "board-election",
  title: "The board election was not run fairly",
  what: "No notice or notice that came too late, no way to run or nominate, doubts about ballots or proxies, or no election records: ask in writing for the election rules and inspector, nomination deadline and candidates, when and where ballots are counted, and to inspect ballots; California owners get the election rules. Also when a recall vote is already set and nobody will say who runs it, how ballots work, or what happens without a quorum. Also when the board says open violations or a balance mean you cannot run or vote: get your standing settled in writing before the meeting, with the state law where one limits that.",
  example: "In Nevada our board election on October 9 was announced only four days ahead, and the ballots were never counted in front of owners. I want the election rules, the inspector's name, the nomination deadline and candidate list, and a chance to inspect the ballots. I'm Priya Raman at 530 Juniper Ridge Drive, Sierra Vista HOA.",
  pickNote: "If they are running or want to win the coming election, also offer_feature petition: its win-a-board-election choice gathers signed proxies or ballots from neighbors. Asking questions alone does not win it. When violation notices arrive just before an election and could keep someone off the ballot, this letter (standing) comes before violation-response.",
  audience: "owner",
  card: { group: "money", button: "Ask about the election", text: "Almost no notice, no way to run, ballots or proxies you doubt, or no election records? Ask in writing for the election rules and inspector, the nomination deadline and candidate list, when and where ballots are counted, and to inspect the ballots. In California we cite the election rules." },
  steps: (a) => {
    const state = a.state;
    if (standing(a)) return [
      { title: "Fix it and photograph it now", text: "Do every item on the list, even a silly one, and photograph each one finished. An item that is done is hard to use against you." },
      { title: "Send it so you can prove it arrived", text: "Email the letter with the photos, and send a paper copy by certified mail. Bring the receipt and a full set to the meeting. Each candidate sends their own." },
      ...(typeof state === "string" ? standingLaw(state, typeof a.kind === "string" ? a.kind : "").map((x) => ({ title: `In ${state}`, text: x.law })) : []),
      { title: "Win the vote too", text: "Being on the ballot is only half of it. Use “Remove directors or call a vote” to collect signed proxies or ballots from neighbors." },
    ];
    return [
      { title: "Ask for the rules, the notice and the records", text: "The letter asks for the written election rules and the name of the inspector, the nomination deadline and candidate list, when and where ballots are returned and counted, and to inspect the ballots and proxies if you have questions." },
      { title: state === "California" ? "California sets election notice and ballot rules" : state === "Florida" ? "Florida sets who can run and how notice goes out" : state === "Texas" ? "Texas: directors must be elected by the owners" : "Put it in writing", text: state === "Florida" && a.kind === "condo" ? "Condominium law (chapter 718) sets how directors are elected, by ballot. We cite it." : state === "Texas" ? "For a property owners' association (Property Code chapter 209): a director whose term has expired must be elected by the owners, not reappointed; larger associations must ask for candidates before ballots go out; owners get 10 to 60 days' notice of an election at a meeting. We cite it." : state === "Florida" ? "For a homeowners' association (chapter 720): members may run and nominate themselves, the election follows the governing documents, owners get at least 14 days' notice of the meeting, a proxy is good for one meeting only, and a challenge must start within 60 days of the results. We cite it." : state === "California" ? "Notice of the nomination deadline and of the ballot count 30 days ahead, no rule that stops a member from nominating themself, and ballots open to inspection on written request if the election is challenged. We cite it." : "We ask the board to put the rules, dates and candidate list in writing." },
      { title: "Still nothing?", text: "Ask for the records or call a special meeting with the tools already on this page." },
    ];
  },
  recipient: "Board and manager emails",
  fields: [
    STATE,
    { key: "kind", kind: "choice", label: "What kind of community is it?", about: "hoa for a homeowners association of houses or townhomes, condo for a condominium; only if the person said which", options: [{ id: "hoa", label: "HOA (houses or townhomes)" }, { id: "condo", label: "Condo" }], when: (a) => TWO_LAWS.includes(String(a.state)) || (standing(a) && typeof a.state === "string" && (standingLaw(a.state).length > 1 || (standingLaw(a.state, "hoa").length > 0 && !standingLaw(a.state, "condo").length))) },
    { key: "problems", kind: "choices", label: "What is wrong (tick all that apply)", about: "what was wrong with the election; notice when owners got none or almost none, late when a notice did come but too close to the sign-up deadline or the meeting; recall when a vote or meeting to remove directors is already set and how it will be run is unclear; standing when open violations, fines or a balance are used, or may be used, to keep someone from running or voting", options: choicesOf(ELECTION_PROBLEMS as Record<string, string>) },
    { key: "when", kind: "text", label: "Date of the meeting or vote (e.g. April 19)", about: "only the calendar date of the election, meeting or vote (April 19); leave out when the person did not give a date, and never work one out", when: (a) => standing(a) || (Array.isArray(a.problems) && a.problems.includes("recall")) },
    { key: "bar", kind: "choice", label: "What do they hold against you?", about: "violations for open or uncorrected violations, money for unpaid dues, fines or another balance", options: [{ id: "violations", label: "Open violations" }, { id: "money", label: "An unpaid balance" }], when: standing },
    { key: "open", kind: "text", long: true, label: "What they listed (e.g. a scrape on the garage door; moss behind a bush)", about: "the violations or charges they listed, short, as said", when: standing },
    { key: "done", kind: "text", long: true, label: "What you have already done (e.g. I repainted the door on January 9)", about: "what the person has already fixed or paid, with dates, written as I; only what is finished, never what they plan", when: standing },
    { key: "item", kind: "text", label: "A question you want answered in writing (e.g. the write-in candidate)", about: "one specific extra question, as a short noun phrase (the write-in candidate), if said; for a candidate who has had no confirmation: whether my application to run was accepted", when: (a) => !(Array.isArray(a.problems) && a.problems.includes("recall")) },
    ...SIGN,
  ],
  subject: (a) => (Array.isArray(a.problems) && a.problems.includes("recall") ? "Request: how the vote to remove directors will be run" : standing(a) ? "Before the election: please confirm I may run and vote" : "Request: the board election rules, notice and records"),
  joint: (a) => (standing(a) ? ["Use one written standard for who may run and vote, and apply it to every owner, including the current directors.", "Tell each owner found ineligible, with the reason, before the meeting.", "Let anyone whose standing is still disputed run and vote, and keep those ballots apart so the result can be checked."] : []),
  letter: (a) => boardElectionLetter({ ...a, ...lists(a, "problems") }),
};
