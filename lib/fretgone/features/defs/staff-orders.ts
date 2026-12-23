import { staffOrdersLetter, staffResolution, WRITERS } from "@/workers/gmail/staff-orders.mjs";
import { STATE } from "../common";
import { type Answers, checks, choicesOf, SIGN, texts, type FeatureManifest } from "../types";

// 个别董事不经董事会就指挥员工、经理、物业公司或承包商（2026-12-23，r/HOA 12e4mxo 弗吉尼亚）。设计理由在 staff-orders.mjs。
const facts = (a: Answers) => ({ ...texts(a, "writer", "who", "orders", "clash", "lead", "liaison", "limit", "meeting", "state", "hoaName", "name", "home"), ...checks(a, "condo") });
const works = (a: Answers) => a.writer === "staff" || a.writer === "manager";

export const staffOrders: FeatureManifest = {
  id: "staff-orders",
  title: "Board members give staff orders on their own",
  what: "One or a few directors dismiss workers, cancel events, change work rules or direct the manager, staff or contractors without a board vote, and the orders conflict. It writes to the whole board: say which orders the board voted on, vote to keep or undo the rest, and adopt the attached one-page resolution on who gives instructions to staff. An owner, the manager, an employee, the management company or another director can send it.",
  example: "I work for our HOA and golf club in Virginia under the community manager. A few board members, without any vote, dismissed two maintenance workers, cancelled a tournament without telling the golf committee chair and told the manager she can't bring her dog to work any more. We get conflicting orders every week. Our HOA is Pine Lake.",
  pickNote: "When directors give orders to staff, the manager, the management company or contractors without a board decision, whoever is asking. When a director is hostile to the person or acts against them: board-conduct. When owners want the directors out: petition. When a director profits from a contract: conflict-notice.",
  audience: "both",
  lawSwept: true,
  card: { group: "board", button: "Ask the board who gives orders", text: "Directors telling staff what to do, each on their own? Ask the whole board which orders it voted on, and hand it a one-page resolution to adopt." },
  steps: (a) => [
    ...(works(a) ? [{ title: "Think about who sends it", text: "You work for the people you are writing to. The manager, the president or an owner can send the same letter, and it is just as strong. Choose who is writing above, and the letter changes with it." }] : []),
    { title: "Look up five things in the bylaws", text: "Powers of the board, duties of the officers, how the board votes, what it may leave to a manager, and how committees work. If a line gives one director or officer the right to do this, take that order off the list." },
    { title: "List the orders, not the people’s faults", text: "Write what was ordered and when. The board may dismiss staff and set work rules if it votes to. The letter asks only whether it did." },
    { title: "Send it to every director", text: "Not only to the president. Those who were left out learn of it at the same time." },
    { title: "Get the resolution adopted", text: "The board can change any line. Once it passes, the secretary sends it to staff, contractors, committee chairs and owners, so that everyone knows whom to follow." },
    { title: "If a dismissed worker thinks the dismissal was unlawful", text: "That is the worker’s own matter, for the state labor office or an employment lawyer. This letter does not handle it." },
  ],
  recipient: "Board email (all directors)",
  fields: [
    { key: "writer", kind: "choice", label: "Who is writing?", options: choicesOf(WRITERS as Record<string, string>), about: "the person's own position: staff if they are employed by the association, manager if they are its manager, company if a management company, director if on the board, owner if they own a home; if they work there, never choose owner because a relative owns a home" },
    { key: "who", kind: "text", label: "Who gives the orders (e.g. the treasurer; two directors)", about: "the directors who give the orders, by role or name, as a short noun phrase; not the president when the person says the president is on their side", required: true, ask: "Which board members give the orders?" },
    { key: "orders", kind: "text", long: true, label: "The orders, one on each line (e.g. Dismissed two maintenance workers, March 28)", about: "each order or decision made without a vote, one per line, starting with a past-tense verb, plain facts and dates only; leave out insults, age, guesses about motives and anything that is not an order", required: true, ask: "What did they order or decide on their own?" },
    { key: "clash", kind: "text", long: true, label: "What it causes (e.g. staff get two different orders for the same day)", about: "the practical trouble for the work, in one plain sentence, if said" },
    { key: "lead", kind: "text", label: "Who should direct staff day to day (e.g. the community manager)", about: "who runs the staff day to day, by role and name if said; leave out when that is the person writing" },
    { key: "liaison", kind: "text", label: "Which director passes on the board’s decisions (e.g. the president)", about: "the director who should be the contact for the manager, only if said" },
    { key: "limit", kind: "text", exact: true, label: "Spending above this needs a vote (e.g. 500)", about: "a dollar limit, only if they named one" },
    { key: "meeting", kind: "text", exact: true, label: "Next board meeting (e.g. January 12)", about: "the date of the next board meeting, if said" },
    { ...STATE, required: false, ask: undefined },
    { key: "condo", kind: "check", label: "Our community is a condominium.", about: "true if the community is a condominium" },
    ...SIGN,
  ],
  subject: "To the whole board: who gives instructions to staff",
  second: (a) => ({ title: "The resolution to adopt", recipient: "Attach it to the letter above", subject: "Resolution: who gives instructions to staff", body: staffResolution(facts(a)), watch: false }),
  letter: (a) => staffOrdersLetter(facts(a)),
};
