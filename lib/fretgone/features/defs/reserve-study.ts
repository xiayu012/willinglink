import { reserveStudyLetter, RESERVE_ASKS } from "@/workers/gmail/reserve-study.mjs";
import { STATE } from "../common";
import { choicesOf, lists, SIGN, type FeatureManifest } from "../types";

// 业主要储备金研究、预算和储备金计划（2026-12-17，语义近邻约 1,300 个帖子）。没有后台流程：业主从自己的邮箱发。加州引读过原文的 Civil Code §5550、§5300。
export const reserveStudy: FeatureManifest = {
  id: "reserve-study",
  title: "The board will not plan for big repairs",
  what: "No reserve study, no funding plan, a budget nobody sees, repairs put off: ask the board in writing for the latest reserve study, the funding plan and balance, and the budget; California owners get the reserve and budget report law.",
  example: "The board of Brandywine Creek HOA in Delaware has not shown owners a reserve study in three years, and the 2025 budget sets aside only $12,000 against roughly $300,000 in needed clubhouse and pool deck repairs. I want the latest reserve study, the funding plan, the current reserve balance and the full budget. My name is Ray Castellano, 58 Willow Bend Court, Brandywine Creek HOA.",
  audience: "owner",
  card: { group: "money", button: "Ask for the reserve study", text: "No reserve study, no funding plan, a budget nobody sees, and repairs put off? Ask the board in writing for its latest reserve study, the reserve funding plan and balance, and the current budget. In California we cite the reserve study and budget report law." },
  steps: (a) => {
    const state = a.state;
    return [
      { title: "Ask for the reserve study, the funding plan and the budget", text: "The letter asks the board for its latest reserve study, the reserve funding plan and account balance, the current budget, and when it will be discussed." },
      {
        title: state === "California" ? "California requires a reserve study every three years" : state === "Florida" ? "Florida homeowners' associations decide on reserves by owner vote" : "Put it in writing",
        text:
          state === "California"
            ? "A study at least every three years, reviewed every year, and an annual budget report with the reserve funding plan, which owners can ask to see in full. We cite it."
            : state === "Florida"
              ? "For a homeowners' association (chapter 720): reserves are part of the budget only if a majority of owners voted to provide for them; the budget must be given to you or available free on request. We cite it. Condominiums fall under a different chapter that we have not cited."
              : "We ask the board to say in writing whether it has a study and a plan, and to share the budget.",
      },
      { title: "Still nothing?", text: "Ask for the records or call a special meeting with the tools already on this page." },
    ];
  },
  recipient: "Board and manager emails",
  fields: [
    STATE,
    { key: "problems", kind: "choices", label: "What is wrong (tick all that apply)", about: "what is wrong with the reserves and budget", options: choicesOf(RESERVE_ASKS as Record<string, string>) },
    { key: "item", kind: "text", label: "A repair you want planned (e.g. repairing the roof)", about: "a repair the person wants planned, if said" },
    ...SIGN,
  ],
  subject: "Request: the reserve study, funding plan and budget",
  letter: (a) => reserveStudyLetter({ ...a, ...lists(a, "problems") }),
};
