import { duesForAllLetter, duesJointItems, duesMeetingWords, duesPlanMotion, duesPlanNotice } from "@/workers/gmail/dues-for-all.mjs";
import { newDeveloperCounsel, newDeveloperNotice, newDeveloperSteps } from "@/workers/gmail/dues-new-developer.mjs";
import { type Answers, checks, type FeatureManifest, SIGN, texts } from "../types";

// 有几户不交会费，协会不管，或者有一笔摊派有争议（2026-12-23 读帖 u9fidx）。两边的道理和没写的东西见 dues-for-all.mjs。
// 不引法条：要的是总数、同一套办法和一次说清楚；各州对催款通知的规定在 board-dues-notice 里，已经查过。
const facts = (a: Answers) => ({ ...texts(a, "known", "charge", "reason", "overspend", "place", "bought", "services", "paid", "amount", "past", "loan", "meeting", "until", "contact", "hoaName", "name", "home", "role"), ...checks(a, "mine") });
const board = (a: Answers) => a.side === "board";
// 买下整个小区、暂时由他管协会的人（2026-12-23 读帖 1ppavjm）：先答清凭什么收，再收。道理见 dues-new-developer.mjs。
const developer = (a: Answers) => a.side === "developer";
const runs = (a: Answers) => board(a) || developer(a);
const f = (key: string, label: string, more: object = {}) => ({ key, kind: "text" as const, label, about: label, ...more });

export const duesForAll: FeatureManifest = {
  id: "dues-for-all",
  title: "Some homes do not pay their dues",
  what: "Several homes do not pay, or some refuse one charge, and nothing is done about it. An owner: a letter that asks the board for the total without names, the rule behind the disputed charge, and one plan for every home, plus words to read out at the meeting. On the board: a decision for the directors to vote on and a letter to every home, with a last date, monthly payments and the same steps for everyone. For someone who bought the development and now runs the association: a letter to every home that says by what right dues are collected and where they go, and questions for the attorney before any collection.",
  example: "Two neighbors told me some houses in our HOA straight up refuse to pay their dues of $700 a year. Others pay the dues but not the yearly pool assessment, because the bylaws say the dues can never be raised and a retired attorney says the assessment is a way around that. Every annual meeting people argue about it and nothing happens. The annual meeting is tomorrow. Should I bring it up?",
  pickNote: "When several homes do not pay, or a group refuses one charge, and the question is what the association should do about all of them. For a notice to one owner who is behind use board-dues-notice. For someone's own balance use account-dispute.",
  audience: "both",
  card: { group: "money", button: "Some homes do not pay", text: "Several homes do not pay and the others cover it? Ask for the total without names and one plan for every home. On the board: the decision to vote on, and the letter to every home. Bought the whole development? Answer the owners' questions before you collect." },
  steps: (a) => developer(a) ? newDeveloperSteps : board(a) ? [
    { title: "Vote on the plan first", text: "Send the first letter to the other directors. One vote covers every home, so nobody can say they were picked out." },
    { title: "Then write to every home", text: "Send the second letter to all owners on the same day. Homes that owe nothing should see the plan too." },
    { title: "One account at a time after the date", text: "For each home still behind, use our page for unpaid dues. It writes the reminder, the formal notice your state requires, and the payment plan for both of you to sign.", href: "/#board-dues-notice-preview" },
    { title: "Settle the disputed charge", text: "If the provision or the vote is missing, put the charge to all owners. Our pages for a special assessment and for monthly dues write to every home and count the answers." },
  ] : [
    { title: "Ask for totals, not names", text: "Send the letter to every director. The number of homes and the total show whether this is a small thing or a hole in the budget. Do not name neighbors in the letter, at the meeting or online." },
    { title: "Say it at the meeting", text: "The second text takes under two minutes to read out. Give the secretary a copy so that it is in the minutes." },
    { title: "Let the neighbors sign", text: "One link collects the names of owners who want the same plan. The board is then answering a group, not one person." },
    { title: "Check your own cover", text: "Ask your home insurer whether your policy has loss assessment coverage and for how much. It can help when the association bills all owners after a large insured loss." },
    { title: "Keep paying", text: "Your own dues stay due, even when others do not pay." },
  ],
  recipient: "Every director (every home, if you bought the development)",
  fields: [
    { key: "side", kind: "choice", label: "Who are you?", about: "developer only if they bought the development, the unsold lots or the developer's rights and control the association; board if they are a director or manager; owner otherwise", options: [{ id: "owner", label: "An owner who wants this sorted out" }, { id: "board", label: "On the board" }, { id: "developer", label: "I bought the development and run the association" }] },
    f("known", "What you know about it, without names (e.g. about six homes have not paid for two years)", { long: true, required: true, ask: "Without names, what do you know about the homes that do not pay?" }),
    f("charge", "A charge some owners refuse (e.g. the yearly pool assessment)", { when: (a: Answers) => !developer(a) }),
    f("reason", "The reason they give, as a sentence (e.g. The bylaws say dues can never be raised)", { long: true, when: (a: Answers) => !developer(a) }),
    f("bought", "When and from whom you took it over (e.g. two years ago, from an estate)", { when: developer }),
    f("services", "What the dues pay for (e.g. water, roads and maintenance staff)", { when: developer }),
    f("amount", "The dues (e.g. $60 a month)", { when: developer }),
    f("past", "What happened with dues before you, as a sentence (e.g. The estate did not collect dues for eight years)", { long: true, when: developer }),
    f("paid", "What you paid yourself for the association, as a sentence (e.g. I paid the water and road bills for six months)", { long: true, when: developer }),
    f("loan", "Any loan you plan to make to the association, as a sentence (e.g. I plan to lend it money for legal fees)", { long: true, more: true, when: developer }),
    f("overspend", "Anything the board spent beyond what dues bring in, as a sentence (e.g. The board financed the pool)", { long: true, more: true, when: (a: Answers) => !developer(a) }),
    f("place", "A shared place where someone could get hurt (e.g. the pool)", { more: true, when: (a: Answers) => !developer(a) }),
    f("meeting", "The next meeting, if there is one (date)"),
    { key: "mine", kind: "check", label: "My own dues are paid.", about: "My own dues are paid.", when: (a) => !runs(a) },
    f("until", "Last day for homes to pay or ask for monthly payments (leave blank for 30 days from today)", { when: runs }),
    f("contact", "Where owners can write or call", { exact: true, when: runs }),
    ...SIGN,
    f("role", "Your role (e.g. Treasurer)", { when: runs }),
  ],
  defaults: { side: "owner" },
  subject: (a) => (developer(a) ? "Our dues: what they pay for, and a plan for every home" : board(a) ? "For a board vote: one plan for unpaid dues" : "Unpaid dues: one plan for every home"),
  joint: (a) => (runs(a) ? [] : duesJointItems(facts(a))),
  second: (a) => developer(a)
    ? { title: "To the association's attorney, before anyone is pressed for money", recipient: "The association's attorney", subject: "Questions before the association collects dues", body: newDeveloperCounsel(facts(a)), watch: false }
    : board(a)
    ? { title: "To every home, after the board has voted", recipient: "Every owner", subject: "Unpaid dues: one plan for every home", body: duesPlanNotice(facts(a)), watch: false }
    : { title: "To read out at the meeting, then hand to the secretary", recipient: "The association's secretary", subject: "For the minutes: my request about unpaid dues", body: duesMeetingWords(facts(a)), watch: false },
  covers: () => [/\b(?:how many|total|behind|unpaid|delinquen\w*)\b/i, /\b(?:provision|vote|amend\w*)\b/i, /\b(?:payment plan|monthly payments?|collect\w*)\b/i],
  letter: (a) => (developer(a) ? newDeveloperNotice(facts(a)) : board(a) ? duesPlanMotion(facts(a)) : duesForAllLetter(facts(a))),
};
