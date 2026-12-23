import { STANDING_SIDES, STANDING_STATES, standingLetter, standingNote, standingReply, standingSubject } from "@/workers/gmail/good-standing.mjs";
import { FILED, restartLawyer, restartLetter } from "@/workers/gmail/hoa-restart.mjs";
import { type Answers, checks, choicesOf, type FeatureField, type FeatureManifest, texts } from "../types";

/* 注释不用 // 开头：// 会收给网站 AI 读，这些没给 jimmy 看过；栏位的 about 也只用页面上的标签，同一个道理。
协会在州里的公司登记失效（没交年报被解散、撤销、停权）：董事和业主两边都用（2026-12-23，r/HOA 1mdmtgg，同类帖子另有约 15 个）。
多数州补交后追溯到解散那天，期间的合同有效；不能对用户说“补交只管以后”，也不能说以前的会费作废。查遍 56 个辖区，规则在 good-standing.mjs。
例外：阿拉斯加的非营利公司不能恢复，要重新成立；加州是停权不是解散；北达科他一年内补，中间那段的权利责任不变；没查到法条的辖区信里不引。
董事这一边先请其他董事授权一个人去补交（不开会就签字，用 decide-without-meeting），同时答复提出这事的业主；业主这一边写给董事会，两周没有答复就把州里的公开记录发给其他业主并要求进议程。
第三种人（2026-12-23，r/HOA tilk0u）：多年没人管、现在有人重新办起来。没有董事可写，写给每一户，另一封给办手续的律师，见 hoa-restart.mjs。 */
type Row = FeatureField extends infer F ? (F extends FeatureField ? Omit<F, "about"> : never) : never;
const field = (f: Row) => ({ ...f, about: f.label }) as FeatureField;
const facts = (a: Answers) => ({ ...texts(a, "side", "state", "status", "filer", "agent", "asker", "filed", "bigOwner", "hoaName", "name", "home", "role"), ...checks(a, "told") });
const board = (a: Answers) => a.side === "board";
const restart = (a: Answers) => a.side === "restart";
const SIDES = { ...STANDING_SIDES, restart: "Nobody ran it for years and we are starting it again" };

export const goodStanding: FeatureManifest = {
  id: "good-standing",
  title: "Your association is dissolved or not in good standing with the state",
  what: "The state's business record says your HOA or condo association is dissolved, revoked, suspended or not in good standing. We tell you what your state's law says about fixing it and about the time in between. On the board: we write the decision for the other directors and an answer to the owner who raised it. An owner: we write the letter that asks the board to file and show the state's confirmation. If nobody ran the association for years and some owners are starting it again: a letter to every home with the papers that show whether it is mandatory, and the questions for the lawyer who does the filing.",
  example: "I am on the board of a 12-unit condo in Michigan. An owner says our association has not been registered with the state since 2008 and is threatening to sue the directors. How do we fix the registration?",
  pickNote: "When the state's corporation record lapsed: missed annual reports, administratively dissolved, revoked, suspended, not registered. Also for owners who are starting a dormant association again, above all when some neighbors say it is voluntary. An owner who asks whether the HOA has power over their home at all uses authority-request.",
  audience: "both",
  card: { group: "board", button: "Fix the state record", text: "Is your association dissolved or not in good standing with the state? Most states let it catch up. We write the board's decision, or the owner's letter that asks for it." },
  steps: (a) => restart(a) ? [
    { title: "Send every home the same papers", text: "The letter goes to all owners, doubters included. Attach the recorded declaration from the county recorder and what was filed with the state. A home that does not answer gets it on paper." },
    { title: "Send the lawyer the questions", text: "Whether the old association was put back or a new one was formed decides what it can do to homes that never agreed. Send every owner the answers." },
    { title: "Hold one election with all homes", text: "Use Ask every owner what they prefer to settle the date and see who will serve. Send no bill, fine or notice before the owners have elected a board.", href: "/owner-survey" },
  ] : [
    { title: "See what your state allows", text: "In most states the association files what is missing and is then treated as if it had never lapsed. A few states differ, so read the rule for yours next to the letter." },
    board(a)
      ? { title: "Get the directors to approve it", text: "Send the decision to the other directors. If they do not answer, use Decide without a board meeting: each director signs on their own page." }
      : { title: "Ask the board to file", text: "The letter asks for the filing, the state's confirmation and the name of the person who files every year. If the board is silent after two weeks, you can share the public record with your neighbors." },
    { title: "Keep the proof", text: "Look up the association on the state's business search again after the filing and save the page that shows it is active." },
  ],
  recipient: "The directors, the board if you are an owner, or every owner if you are starting it again",
  lawSwept: true,
  /* 董事那封的编号清单是请大家通过的决定，也不接追问。 */
  noAsks: true,
  /* 给业主的信要跟进；写给自己董事会同事的不用我们催，签字走 decide-without-meeting。 */
  watch: (a) => a.side !== "board" && !restart(a),
  fields: [
    field({ key: "state", kind: "state", label: "Select your state", states: STANDING_STATES, required: true, ask: "Which state is the community in?" }),
    field({ key: "side", kind: "choice", label: "Who are you?", options: choicesOf(SIDES) }),
    field({ key: "status", kind: "text", label: "What the state record says (e.g. dissolved in 2008)" }),
    field({ key: "filed", kind: "choice", label: "What was filed with the state?", options: choicesOf(FILED), when: restart }),
    field({ key: "bigOwner", kind: "text", label: "If one owner holds many homes (e.g. one owner holds 13 of the 22 homes)", when: restart }),
    field({ key: "filer", kind: "text", exact: true, label: "Who will do the filing (optional)", when: board }),
    field({ key: "agent", kind: "text", exact: true, more: true, label: "Registered agent (optional)", when: board }),
    field({ key: "told", kind: "check", label: "An owner raised this. Write them an answer too.", when: board }),
    field({ key: "asker", kind: "text", exact: true, label: "The owner's name (optional)", when: (a) => board(a) && a.told === true }),
    field({ key: "hoaName", kind: "text", exact: true, label: "HOA name" }),
    field({ key: "name", kind: "text", exact: true, label: "Your name" }),
    field({ key: "role", kind: "text", label: "Your role (e.g. Secretary)", when: board }),
    field({ key: "home", kind: "text", exact: true, label: "Your address or unit", when: (a) => !board(a) }),
  ],
  defaults: { side: "owner" },
  subject: (a) => (restart(a) ? "Our association is being started again: the papers, and a meeting for every owner" : standingSubject(a.side)),
  note: (a) => standingNote(facts(a)),
  letter: (a) => (restart(a) ? restartLetter(facts(a)) : standingLetter(facts(a))),
  second: (a) => (restart(a) ? { title: "Questions for the lawyer doing the filing", recipient: "The lawyer", subject: "Before the association starts again: seven questions", body: restartLawyer(facts(a)), watch: false } : standingReply(facts(a))),
};
