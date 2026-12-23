import { boardElectionLetter, ELECTION_PROBLEMS } from "@/workers/gmail/board-election.mjs";
import { STATE } from "../common";
import { choicesOf, lists, SIGN, type FeatureManifest } from "../types";

// 董事会选举：通知、提名、选票和选举记录（2026-12-17，语义近邻约 1,000 个帖子）。没有后台流程：业主从自己的邮箱发。加州引读过原文的 Civil Code §5105、§5115、§5125、§5145。
export const boardElection: FeatureManifest = {
  id: "board-election",
  title: "The board election was not run fairly",
  what: "No notice or notice that came too late, no way to run or nominate, doubts about ballots or proxies, or no election records: ask in writing for the election rules and inspector, nomination deadline and candidates, when and where ballots are counted, and to inspect ballots; California owners get the election rules. Also when a recall vote is already set and nobody will say who runs it, how ballots work, or what happens without a quorum.",
  example: "In Nevada our board election on October 9 was announced only four days ahead, and the ballots were never counted in front of owners. I want the election rules, the inspector's name, the nomination deadline and candidate list, and a chance to inspect the ballots. I'm Priya Raman at 530 Juniper Ridge Drive, Sierra Vista HOA.",
  pickNote: "If they are running or want to win the coming election, also offer_feature petition: its win-a-board-election choice gathers signed proxies or ballots from neighbors. Asking questions alone does not win it.",
  audience: "owner",
  card: { group: "money", button: "Ask about the election", text: "Almost no notice, no way to run, ballots or proxies you doubt, or no election records? Ask in writing for the election rules and inspector, the nomination deadline and candidate list, when and where ballots are counted, and to inspect the ballots. In California we cite the election rules." },
  steps: (a) => {
    const state = a.state;
    return [
      { title: "Ask for the rules, the notice and the records", text: "The letter asks for the written election rules and the name of the inspector, the nomination deadline and candidate list, when and where ballots are returned and counted, and to inspect the ballots and proxies if you have questions." },
      { title: state === "California" ? "California sets election notice and ballot rules" : state === "Florida" ? "Florida sets who can run and how notice goes out" : state === "Texas" ? "Texas: directors must be elected by the owners" : "Put it in writing", text: state === "Florida" && a.kind === "condo" ? "Condominium law (chapter 718) sets how directors are elected, by ballot. We cite it." : state === "Texas" ? "For a property owners' association (Property Code chapter 209): a director whose term has expired must be elected by the owners, not reappointed; larger associations must ask for candidates before ballots go out; owners get 10 to 60 days' notice of an election at a meeting. We cite it." : state === "Florida" ? "For a homeowners' association (chapter 720): members may run and nominate themselves, the election follows the governing documents, owners get at least 14 days' notice of the meeting, a proxy is good for one meeting only, and a challenge must start within 60 days of the results. We cite it." : state === "California" ? "Notice of the nomination deadline and of the ballot count 30 days ahead, no rule that stops a member from nominating themself, and ballots open to inspection on written request if the election is challenged. We cite it." : "We ask the board to put the rules, dates and candidate list in writing." },
      { title: "Still nothing?", text: "Ask for the records or call a special meeting with the tools already on this page." },
    ];
  },
  recipient: "Board and manager emails",
  fields: [
    STATE,
    { key: "kind", kind: "choice", label: "What kind of community is it?", about: "hoa for a homeowners association of houses or townhomes, condo for a condominium; only if the person said which", options: [{ id: "hoa", label: "HOA (houses or townhomes)" }, { id: "condo", label: "Condo" }], when: (a) => a.state === "Florida" || a.state === "Ohio" },
    { key: "problems", kind: "choices", label: "What is wrong (tick all that apply)", about: "what was wrong with the election; notice when owners got none or almost none, late when a notice did come but too close to the sign-up deadline or the meeting; recall when a vote or meeting to remove directors is already set and how it will be run is unclear", options: choicesOf(ELECTION_PROBLEMS as Record<string, string>) },
    { key: "when", kind: "text", label: "Date of the meeting or vote (e.g. April 19)", about: "only the calendar date of the meeting or vote to remove directors (April 19); leave out when the person did not give a date, and never work one out", when: (a) => Array.isArray(a.problems) && a.problems.includes("recall") },
    { key: "item", kind: "text", label: "A question you want answered in writing (e.g. the write-in candidate)", about: "one specific extra question, as a short noun phrase (the write-in candidate), if said; for a candidate who has had no confirmation: whether my application to run was accepted", when: (a) => !(Array.isArray(a.problems) && a.problems.includes("recall")) },
    ...SIGN,
  ],
  subject: (a) => (Array.isArray(a.problems) && a.problems.includes("recall") ? "Request: how the vote to remove directors will be run" : "Request: the board election rules, notice and records"),
  letter: (a) => boardElectionLetter({ ...a, ...lists(a, "problems") }),
};
