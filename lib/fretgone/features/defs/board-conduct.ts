import { CONDUCT_KINDS, boardConductLetter } from "@/workers/gmail/board-conduct.mjs";
import { checks, choicesOf, SIGN, type FeatureManifest } from "../types";

// 某位董事对我态度恶劣、针对我或独断专行（2026-12-18，车轮先碾后做）。写给全体董事会。没有后台流程，不引法条。
export const boardConduct: FeatureManifest = {
  id: "board-conduct",
  title: "A board member is treating you badly",
  what: "A director or the president is hostile, singles you out, retaliates, acts alone without the board, or misuses your private information: write to the whole board with what happened and when, ask whether that person acted with the board's authority, ask for one written contact from now on, and put it on the agenda.",
  example: "Our HOA president Dale Wirth photographs my yard every week and has sent me four violation letters since September that nobody else on the street gets, and he yelled at me at the mailbox. I think he is retaliating because I asked for the financial records. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "When the problem is one director's or officer's personal conduct toward the person, or a director acting alone. Also for a director whose fellow director behaves this way. Not for removing directors (use the removal tool), not for a neighbor who is not on the board, and when the story is mainly about unequal citations use the uneven enforcement tool first.",
  audience: "both",
  card: { group: "board", button: "Write to the whole board", text: "One director is hostile, singles you out or acts alone? Put what happened in front of the whole board and ask whether that person speaks for it." },
  steps: [
    { title: "Write to the whole board, not to that person", text: "One director has no power alone. The letter makes every director aware, which is usually what stops it." },
    { title: "Facts and dates only", text: "Say what happened and when. The letter accuses no one of a crime and asks the board to hear both sides." },
    { title: "Ask whether it was the board's decision", text: "It asks whether that person acted with the board's authority, for one written contact from now on, and for the matter to go on the agenda. It cites no law." },
  ],
  recipient: "Board email (all directors)",
  fields: [
    { key: "kind", kind: "choice", label: "What is the conduct?", about: "rude if hostile or intimidating; singled if singling the person out or retaliating; alone if acting without a board decision; private if sharing or misusing private information", options: choicesOf(CONDUCT_KINDS as Record<string, string>) },
    { key: "who", kind: "text", label: "Who (e.g. the president, Dale Wirth)", about: "the director or officer concerned, with their role if said", required: true, ask: "Which board member is it?" },
    { key: "what", kind: "text", long: true, label: "What happened, in one or two sentences", about: "what that person did, facts only, in the person's own words", required: true, ask: "What did they do?" },
    { key: "when", kind: "text", label: "When (e.g. since September, or on March 3)", about: "when it happened or since when, if said" },
    { key: "director", kind: "check", label: "I am a member of the board myself.", about: "true if the person writing is a director or board member themselves" },
    ...SIGN,
  ],
  subject: "To the whole board: the conduct of a board member",
  letter: (a) => boardConductLetter({ ...a, kind: typeof a.kind === "string" ? a.kind : "", ...checks(a, "director") }),
};
