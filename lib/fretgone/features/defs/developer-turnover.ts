import { developerTurnoverLetter, TURNOVER_PROBLEMS } from "@/workers/gmail/developer-turnover.mjs";
import { choicesOf, lists, SIGN, type FeatureManifest } from "../types";

// 开发商还控制着 HOA，业主想接手（2026-12-17，语义近邻约 1,700 个帖子）。没有后台流程、不引法条：只要求开发商书面说明移交的安排，并索要业主有权看的基本文件；业主从自己的邮箱发。
export const developerTurnover: FeatureManifest = {
  id: "developer-turnover",
  title: "The developer still controls the HOA",
  what: "No elected board, no owners meeting, promised amenities not finished: ask the developer in writing for the handover date or conditions, the first owners meeting, the directors, the budget and the recorded documents.",
  example: "I have owned in Texas since June 2023, and the developer still appoints every director at Sunrise Pines HOA, with no owners meeting ever held. The promised clubhouse and pool are still unfinished. I want the handover date or conditions, the date of the first owners meeting, the names of the directors, the budget and the recorded documents. I'm Kevin Doyle at 77 Pine Needle Court, Sunrise Pines HOA.",
  audience: "both",
  card: { group: "money", button: "Ask for the handover", text: "No elected board, no owners meeting, promised amenities not finished? Ask the developer in writing for the handover date or conditions, the first owners meeting, the directors, the budget and the recorded documents. It cites no law and can be signed together with your neighbors." },
  steps: [
    { title: "Ask for a handover plan", text: "The letter asks the developer for the date or conditions of the handover, the date of the first owners meeting, who the directors are and who appointed them." },
    { title: "Ask for the basics owners should see", text: "It asks for the budget, the reserve balance, the latest financial statement and the recorded declaration and bylaws. It cites no law." },
    { title: "Do it together", text: "Invite your neighbors to sign the same letter with the card \"Do it together with your neighbors\"." },
  ],
  recipient: "Developer and manager emails",
  fields: [
    { key: "problems", kind: "choices", label: "What is wrong (tick all that apply)", about: "what is wrong", options: choicesOf(TURNOVER_PROBLEMS as Record<string, string>), required: true, ask: "What is wrong: the developer still controls the board, there is no board or owners meeting yet, promised amenities are not finished, or owners are not shown the budget or records?" },
    { key: "since", kind: "text", label: "Since when you have owned (e.g. March 2023)", about: "since when the person has owned, if said" },
    ...SIGN,
  ],
  subject: "Request: a plan to hand the association over to the owners",
  letter: (a) => developerTurnoverLetter({ ...a, ...lists(a, "problems") }),
};
