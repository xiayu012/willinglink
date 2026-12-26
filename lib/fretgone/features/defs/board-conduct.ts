import { CONDUCT_KINDS, RETALIATION_LAWS, boardConductLetter } from "@/workers/gmail/board-conduct.mjs";
import { mustCertify } from "@/workers/gmail/owner-inquiry.mjs";
import { checks, choicesOf, SIGN, type Answers, type FeatureManifest } from "../types";

// 某位董事对我态度恶劣、针对我或独断专行（2026-12-18，车轮先碾后做）。写给全体董事会。没有后台流程。因发声被威胁、罚款的，按州引禁报复的法条（全美查过，见 law-sweeps.mjs）。
const place = (a: Answers) => ({ state: typeof a.state === "string" ? a.state : "", notCondo: a.notCondo === true || a.homeKind === "hoa" });

export const boardConduct: FeatureManifest = {
  id: "board-conduct",
  title: "A board member or manager is treating you badly or threatening you",
  what: "A director or the president is hostile, singles you out, retaliates, acts alone without the board, threatens to sue or fines them for speaking up, reviews or posts, or misuses your private information: write to the whole board with what happened and when, ask whether that person acted with the board's authority, ask for the written rule behind anything that person told them not to do, ask for one written contact from now on, and put it on the agenda.",
  example: "Our HOA president Dale Wirth photographs my yard every week and has sent me four violation letters since September that nobody else on the street gets, and he yelled at me at the mailbox. I think he is retaliating because I asked for the financial records. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "When the problem is one director's or officer's personal conduct toward the person, or a director acting alone. Also, and first of all, for any threat to sue (slander, defamation, cease and desist) or a fine because the person complained, posted or reviewed, whether it comes from the board, its lawyer or the management company. When the trouble is directors giving orders to staff, the manager or contractors on their own, use staff-orders instead. Also for a director whose fellow director behaves this way. Not for removing directors (use the removal tool), not for a neighbor who is not on the board, and when the story is mainly about unequal citations use the uneven enforcement tool first.",
  audience: "both",
  card: { group: "board", button: "Write to the whole board", text: "One director is hostile, singles you out or acts alone? Put what happened in front of the whole board and ask whether that person speaks for it." },
  steps: [
    { title: "Write to the whole board, not to that person", text: "One director has no power alone. The letter makes every director aware, which is usually what stops it." },
    { title: "Facts and dates only", text: "Say what happened and when. The letter accuses no one of a crime and asks the board to hear both sides." },
    { title: "Ask whether it was the board's decision", text: "It asks whether that person acted with the board's authority, for a copy of the written rule behind anything they told you not to do, for one written contact from now on, and for the matter to go on the agenda. Where a state law forbids punishing owners for speaking up, the letter cites it." },
  ],
  paper: (a) => a.renter !== true && mustCertify(place(a)),
  note: (a) => (a.renter !== true && mustCertify(place(a)) ? "Mail this one certified, return receipt: that is what starts the board's 30 days to answer in your state. An email does not." : null),
  recipient: "Board email (all directors)",
  fields: [
    { key: "kind", kind: "choice", label: "What is the conduct?", about: "threat if threatened with a lawsuit, fined or charged for complaining, posting, reviewing or speaking; rude if hostile or intimidating; singled if singling the person out or retaliating; alone if acting without a board decision; private if sharing or misusing private information", options: choicesOf(CONDUCT_KINDS as Record<string, string>) },
    { key: "who", kind: "text", label: "Who (e.g. the president, Dale Wirth; the board; the management company)", about: "who did it: the director or officer with their role, or 'the board' or 'the management company' when it came from them; fill it from what the person already said", required: true, ask: "Who did it?" },
    { key: "what", kind: "text", long: true, label: "What happened, in one or two sentences", about: "what that person did, facts only, in the person's own words", required: true, ask: "What did they do?" },
    { key: "banned", kind: "text", label: "Anything they told you that you may not do (e.g. children playing in the common area)", about: "what that person said the writer or their family may not do or use, as a short phrase that follows 'this is not allowed:' (children playing in the common area); leave out when they forbade nothing" },
    { key: "when", kind: "text", label: "When (e.g. since September, or on March 3)", about: "when it happened or since when, in their own words (last night, since September); never turn that into a calendar date" },
    { key: "police", kind: "text", label: "Police report, if there is one (date and number)", about: "Police report, if there is one (date and number)" },
    { key: "director", kind: "check", label: "I am a member of the board myself.", about: "true if the person writing is a director or board member themselves" },
    { key: "notCondo", kind: "check", label: "My home is not a condominium (townhouse, single-family or other HOA).", about: "true only if the person said their home is a townhouse, single-family home or another non-condominium community; leave out when unknown or a condominium" },
    { key: "state", kind: "state", label: "State (optional)", about: "US state of the home, full name", states: [...new Set([...Object.keys(RETALIATION_LAWS), "Washington"])] },
    ...SIGN,
  ],
  subject: "To the whole board: the conduct of a board member",
  letter: (a) => boardConductLetter({ ...a, kind: typeof a.kind === "string" ? a.kind : "", ...checks(a, "director", "notCondo", "renter"), ...place(a) }),
};
