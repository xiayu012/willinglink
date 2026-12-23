import { STANDING_SIDES, STANDING_STATES, standingLetter, standingNote, standingReply, standingSubject } from "@/workers/gmail/good-standing.mjs";
import { type Answers, checks, choicesOf, type FeatureManifest, texts } from "../types";

// 协会在州里的公司登记失效（没交年报被解散、撤销、停权）：董事和业主两边都用（2026-12-23，r/HOA 1mdmtgg，同类帖子另有约 15 个）。
// 多数州补交后追溯到解散那天，期间的合同有效；不能对用户说“补交只管以后”，也不能说以前的会费作废。查遍 56 个辖区，规则在 good-standing.mjs。
// 例外：阿拉斯加的非营利公司不能恢复，要重新成立；加州是停权不是解散；北达科他一年内补，中间那段的权利责任不变；没查到法条的辖区信里不引。
// 董事这一边先请其他董事授权一个人去补交（不开会就签字，用 decide-without-meeting），同时答复提出这事的业主；业主这一边写给董事会，两周没有答复就把州里的公开记录发给其他业主并要求进议程。
const facts = (a: Answers) => ({ ...texts(a, "side", "state", "status", "filer", "agent", "asker", "hoaName", "name", "home", "role"), ...checks(a, "told") });
const board = (a: Answers) => a.side === "board";

export const goodStanding: FeatureManifest = {
  id: "good-standing",
  title: "Your association is dissolved or not in good standing with the state",
  what: "The state's business record says your HOA or condo association is dissolved, revoked, suspended or not in good standing. We tell you what your state's law says about fixing it and about the time in between. On the board: we write the decision for the other directors and an answer to the owner who raised it. An owner: we write the letter that asks the board to file and show the state's confirmation.",
  example: "I am on the board of a 12-unit condo in Michigan. An owner says our association has not been registered with the state since 2008 and is threatening to sue the directors. How do we fix the registration?",
  pickNote: "When the state's corporation record lapsed: missed annual reports, administratively dissolved, revoked, suspended, not registered. An owner who asks whether the HOA has power over their home at all uses authority-request.",
  audience: "both",
  card: { group: "board", button: "Fix the state record", text: "Is your association dissolved or not in good standing with the state? Most states let it catch up. We write the board's decision, or the owner's letter that asks for it." },
  steps: (a) => [
    { title: "See what your state allows", text: "In most states the association files what is missing and is then treated as if it had never lapsed. A few states differ, so read the rule for yours next to the letter." },
    board(a)
      ? { title: "Get the directors to approve it", text: "Send the decision to the other directors. If they do not answer, use Decide without a board meeting: each director signs on their own page." }
      : { title: "Ask the board to file", text: "The letter asks for the filing, the state's confirmation and the name of the person who files every year. If the board is silent after two weeks, you can share the public record with your neighbors." },
    { title: "Keep the proof", text: "Look up the association on the state's business search again after the filing and save the page that shows it is active." },
  ],
  recipient: "The directors' emails, or the board and manager if you are an owner",
  lawSwept: true,
  /* 董事那封的编号清单是请大家通过的决定，也不接追问。 */
  noAsks: true,
  /* 给业主的信要跟进；写给自己董事会同事的不用我们催，签字走 decide-without-meeting。 */
  watch: (a) => !board(a),
  fields: [
    { key: "state", kind: "state", label: "Select your state", about: "the state the community is in", states: STANDING_STATES, required: true, ask: "Which state is the community in?" },
    { key: "side", kind: "choice", label: "Who are you?", about: "board if the person is a director, officer or manager; owner otherwise", options: choicesOf(STANDING_SIDES) },
    { key: "status", kind: "text", label: "What the state record says (e.g. dissolved in 2008)", about: "what the state's record says about the association and since when, a few words, e.g. dissolved in 2008" },
    { key: "filer", kind: "text", exact: true, label: "Who will do the filing (optional)", about: "name of the person who will file for the association, only if said", when: board },
    { key: "agent", kind: "text", exact: true, more: true, label: "Registered agent (optional)", about: "name of the association's registered agent, only if said", when: board },
    { key: "told", kind: "check", label: "An owner raised this. Write them an answer too.", about: "true if the person is on the board and an owner raised or complained about the registration", when: board },
    { key: "asker", kind: "text", exact: true, label: "The owner's name (optional)", about: "name of the owner who raised it, only if said", when: (a) => board(a) && a.told === true },
    { key: "hoaName", kind: "text", exact: true, label: "HOA name", about: "name of the HOA or association" },
    { key: "name", kind: "text", exact: true, label: "Your name", about: "the sender's name" },
    { key: "role", kind: "text", label: "Your role (e.g. Secretary)", about: "the sender's role on the board", when: board },
    { key: "home", kind: "text", exact: true, label: "Your address or unit", about: "the sender's street address or unit", when: (a) => !board(a) },
  ],
  defaults: { side: "owner" },
  subject: (a) => standingSubject(a.side),
  note: (a) => standingNote(facts(a)),
  letter: (a) => standingLetter(facts(a)),
  second: (a) => standingReply(facts(a)),
};
