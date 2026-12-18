import { DIRECTOR_ASKS, directorRecordLetter } from "@/workers/gmail/director-record.mjs";
import { choicesOf, lists, SIGN, type FeatureManifest } from "../types";

// 董事会这一侧：一位董事写给全体董事（2026-12-18，读董事没办成的帖子发现；车轮先碾后做）。业主投诉某位董事另有 board-conduct。不引法条。
export const directorRecord: FeatureManifest = {
  id: "director-record",
  title: "You are on the board: put your position on the record",
  what: "You are a director and the president, another officer or the majority acts without a board vote, leaves you out of decisions, keeps documents, accounts or the manager and attorney away from you, or pushes through something you think is wrong: a memo to every director that states the matter, asks for a recorded vote at a board meeting, the documents a director needs, equal access, and your objection in the minutes.",
  example: "I'm the treasurer on our HOA board. Last week the president signed a $40,000 paving contract without any board vote and will not show the rest of us the other bids. I think it should be paused until the board votes. I'm Ana Reyes, Oak Hollow HOA.",
  pickNote: "Only when the person is a director or officer and the difficulty is with fellow directors or how the board decides. An owner complaining about a director goes to the director's conduct tool; a director's problem with the management company goes to the board's management company tool.",
  audience: "board",
  card: { group: "board", button: "Write the memo", text: "On the board, and the president or the majority acts without a vote or leaves you out? Put it in writing to every director: a recorded vote, the documents, your objection in the minutes." },
  steps: [
    { title: "Write to all of them at once", text: "A memo to every director is harder to ignore than a hallway conversation, and it shows you raised the matter and when." },
    { title: "Ask the board to act as a board", text: "A recorded vote at a meeting, the documents every director needs, and the same access the others have, or the bylaw under which it is withheld." },
    { title: "Get it into the minutes", text: "The memo asks that your objection and your vote be recorded. It cites no law and accuses no one." },
  ],
  recipient: "Every director's email",
  fields: [
    { key: "issue", kind: "text", long: true, label: "What is happening, in a sentence or two", about: "what the president, an officer or the board majority is doing, short, in the person's words", required: true, ask: "What is the board, or one of its members, doing?" },
    { key: "asks", kind: "choices", label: "What you ask for (tick all that apply)", about: "vote if the person wants the matter decided by a board vote; documents if they want documents; access if they are kept from records, accounts, the manager or the attorney; minutes if they want their objection recorded", options: choicesOf(DIRECTOR_ASKS as Record<string, string>) },
    { key: "documents", kind: "text", label: "Which documents (optional)", about: "the documents the director wants to see, if said", when: (a) => Array.isArray(a.asks) && a.asks.includes("documents") },
    { key: "position", kind: "text", label: "Your position (optional)", about: "what the director thinks should happen, if said" },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. Treasurer)", about: "the sender's role on the board such as Treasurer or Director, if said" },
  ],
  subject: "To the board: a matter for the record",
  letter: (a) => directorRecordLetter({ ...a, ...lists(a, "asks") }),
};
