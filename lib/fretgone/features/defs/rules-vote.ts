import { rulesVoteLetter, RULES_PROBLEMS } from "@/workers/gmail/rules-vote.mjs";
import { choicesOf, lists, SIGN, type FeatureManifest } from "../types";

// 没经业主投票就改规则或章程（2026-12-17，语义聚类约 400 个帖子）。没有后台流程、不引法条：只要求说明这条规则是怎么通过的，并在说明之前暂缓执行；业主从自己的邮箱发。
export const rulesVote: FeatureManifest = {
  id: "rules-vote",
  title: "The board changed a rule without asking owners",
  what: "A new rule or an amendment you never voted on: ask the board in writing for its full text, the date and the meeting or ballot, the notice sent, the vote result and the number needed, and the recorded copy, and not to enforce it until then.",
  example: "On September 22, 2024, the Lakeshore Villas board in Florida added a rule banning flags and holiday decorations left up more than 30 days, and I never received a notice or ballot about a vote on it. I want the full text of the rule, the date and meeting it was adopted at, the notice that was sent, the vote count and the number needed to pass, and a copy of the recorded amendment, and I ask that it not be enforced until then. My name is Helen Brandt, 741 Heron Point Drive, Lakeshore Villas Homeowners Association.",
  audience: "owner",
  card: { group: "money", button: "Ask how it was adopted", text: "A new rule or an amendment you never voted on? Ask the board in writing for its full text, the date and the meeting or ballot, the notice owners were sent, the vote result and the number needed, and the recorded copy, and not to enforce it until then. It cites no law." },
  steps: [
    { title: "Ask how the rule was adopted", text: "The letter asks for the full text, the date and the meeting or ballot, the notice owners were sent, the vote result and the number needed, and the recorded copy." },
    { title: "Ask to pause enforcement", text: "It asks the association not to enforce the rule against you until it shows how it was adopted, and for the provision of the governing documents that allows it. It cites no law." },
    { title: "Do it together", text: "A joint letter from several owners is harder to ignore: use the \"Do it together with your neighbors\" card." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "problems", kind: "choices", label: "What is wrong with how it was adopted (tick all that apply)", about: "what is wrong with how it was adopted", options: choicesOf(RULES_PROBLEMS as Record<string, string>) },
    { key: "rule", kind: "text", label: "The rule or amendment (e.g. the new pet limit)", about: "what the rule or amendment is, short, in the person's words", required: true, ask: "Which rule or amendment is it?" },
    { key: "adoptedOn", kind: "text", label: "When it was adopted, if you know (e.g. October)", about: "when it was adopted, if said" },
    ...SIGN,
  ],
  subject: "Request: how this rule was adopted, and a hold on enforcing it",
  letter: (a) => rulesVoteLetter({ ...a, ...lists(a, "problems") }),
};
