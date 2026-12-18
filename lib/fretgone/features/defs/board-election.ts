import { boardElectionLetter, ELECTION_PROBLEMS } from "@/workers/gmail/board-election.mjs";
import { STATE } from "../common";
import { choicesOf, lists, SIGN, type FeatureManifest } from "../types";

// 董事会选举：通知、提名、选票和选举记录（2026-12-17，语义近邻约 1,000 个帖子）。没有后台流程：业主从自己的邮箱发。加州引读过原文的 Civil Code §5105、§5115、§5125、§5145。
export const boardElection: FeatureManifest = {
  id: "board-election",
  title: "The board election was not run fairly",
  what: "Little notice, no way to run or nominate, doubts about ballots or proxies, or no election records: ask in writing for the election rules and inspector, nomination deadline and candidates, when and where ballots are counted, and to inspect ballots; California owners get the election rules.",
  example: "In Nevada our board election on October 9 was announced only four days ahead, and the ballots were never counted in front of owners. I want the election rules, the inspector's name, the nomination deadline and candidate list, and a chance to inspect the ballots. I'm Priya Raman at 530 Juniper Ridge Drive, Sierra Vista HOA.",
  audience: "owner",
  card: { group: "money", button: "Ask about the election", text: "Almost no notice, no way to run, ballots or proxies you doubt, or no election records? Ask in writing for the election rules and inspector, the nomination deadline and candidate list, when and where ballots are counted, and to inspect the ballots. In California we cite the election rules." },
  steps: (a) => {
    const state = a.state;
    return [
      { title: "Ask for the rules, the notice and the records", text: "The letter asks for the written election rules and the name of the inspector, the nomination deadline and candidate list, when and where ballots are returned and counted, and to inspect the ballots and proxies if you have questions." },
      { title: state === "California" ? "California sets election notice and ballot rules" : "Put it in writing", text: state === "California" ? "Notice of the nomination deadline and of the ballot count 30 days ahead, no rule that stops a member from nominating themself, and ballots open to inspection on written request if the election is challenged. We cite it." : "We ask the board to put the rules, dates and candidate list in writing." },
      { title: "Still nothing?", text: "Ask for the records or call a special meeting with the tools already on this page." },
    ];
  },
  recipient: "Board and manager emails",
  fields: [
    STATE,
    { key: "problems", kind: "choices", label: "What is wrong (tick all that apply)", about: "what was wrong with the election", options: choicesOf(ELECTION_PROBLEMS as Record<string, string>) },
    { key: "item", kind: "text", label: "A question you want answered in writing (e.g. the write-in candidate)", about: "a question to answer in writing, if said" },
    ...SIGN,
  ],
  subject: "Request: the board election rules, notice and records",
  letter: (a) => boardElectionLetter({ ...a, ...lists(a, "problems") }),
};
