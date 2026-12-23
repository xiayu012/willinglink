import { plannedJointItems, rulesVoteLetter, RULES_PROBLEMS } from "@/workers/gmail/rules-vote.mjs";
import { ruleFiling } from "@/workers/gmail/rules-recorded.mjs";
import { STATE } from "../common";
import { checks, choicesOf, lists, SIGN, type FeatureManifest } from "../types";

// 没经业主投票就改规则或章程（2026-12-17，语义聚类约 400 个帖子）。没有后台流程：只要求说明这条规则是怎么通过的，并在说明之前暂缓执行；业主从自己的邮箱发。
export const rulesVote: FeatureManifest = {
  id: "rules-vote",
  title: "The board changed a rule without asking owners",
  what: "A new rule or an amendment you never voted on: ask the board in writing for its full text, the date and the meeting or ballot, the notice sent, the vote result and the number needed, and the recorded copy, and not to enforce it until then. Also when a board only says something is not allowed (guests, family staying) and shows nothing in writing, or plans to adopt a new restriction: make it name the provision in force today or confirm there is none, and put any change to all owners.",
  example: "On September 22, 2024, the Lakeshore Villas board in Florida added a rule banning flags and holiday decorations left up more than 30 days, and I never received a notice or ballot about a vote on it. I want the full text of the rule, the date and meeting it was adopted at, the notice that was sent, the vote count and the number needed to pass, and a copy of the recorded amendment, and I ask that it not be enforced until then. My name is Helen Brandt, 741 Heron Point Drive, Lakeshore Villas Homeowners Association.",
  audience: "owner",
  card: { group: "money", button: "Ask how it was adopted", text: "A new rule or an amendment you never voted on? Ask the board in writing for its full text, the date and the meeting or ballot, the notice owners were sent, the vote result and the number needed, and the recorded copy, and not to enforce it until then." },
  steps: [
    { title: "Ask how the rule was adopted", text: "The letter asks for the full text, the date and the meeting or ballot, the notice owners were sent, the vote result and the number needed, and the recorded copy." },
    { title: "Ask to pause enforcement", text: "It asks the association not to enforce the rule against you until it shows how it was adopted, and for the provision of the governing documents that allows it. If your state says a rule must be recorded, or sent to owners, before it counts, and you pick the state, the letter names that law." },
    { title: "Do it together", text: "A joint letter from several owners is harder to ignore: use the \"Do it together with your neighbors\" card. When the restriction is only planned, a button under the letter lets neighbors sign the same request. An amendment usually needs owners' votes, so in a small community a few signatures can decide it." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "problems", kind: "choices", label: "What is wrong with how it was adopted (tick all that apply)", about: "what is wrong with how it was adopted; told when the board or manager only said it and showed no written provision, planned when it is not adopted yet and they intend to adopt or vote on it", options: choicesOf(RULES_PROBLEMS as Record<string, string>) },
    { key: "rule", kind: "text", label: "The rule or amendment (e.g. the new pet limit)", about: "what the rule or amendment is, short, in the person's words", required: true, ask: "Which rule or amendment is it?" },
    { key: "facts", kind: "text", long: true, label: "The facts that matter (e.g. we never rent the home or charge anyone)", about: "one or two sentences of plain facts that show how the home is used or why the restriction does not fit, written as I or we; no complaints about people", when: (a) => Array.isArray(a.problems) && (a.problems.includes("told") || a.problems.includes("planned")) },
    { key: "adoptedOn", kind: "text", label: "When it was adopted, if you know (e.g. October)", about: "when it was adopted, if said" },
    { ...STATE, required: false, ask: undefined, label: "Your state (optional; in a few states a rule must be recorded or sent to owners first)" },
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true if the home is a condominium or condo unit", when: (a) => typeof a.state === "string" && ruleFiling(a.state) !== ruleFiling(a.state, true) },
    ...SIGN,
  ],
  subject: (a) => (Array.isArray(a.problems) && a.problems.includes("told") ? "Request: the written provision for this restriction" : Array.isArray(a.problems) && a.problems.includes("planned") ? "Request: put this proposed restriction to all owners" : "Request: how this rule was adopted, and a hold on enforcing it"),
  joint: (a) => plannedJointItems(typeof a.rule === "string" ? a.rule : "", Array.isArray(a.problems) ? a.problems.map(String) : []),
  letter: (a) => rulesVoteLetter({ ...a, ...lists(a, "problems"), ...checks(a, "condo") }),
};
