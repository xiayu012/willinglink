import { dateProblem, noBoardNotice, NO_BOARD_STATES } from "@/workers/gmail/no-board-meeting.mjs";
import { SIGN, texts, type Answers, type FeatureManifest } from "../types";

type Rule = { cite: string; how: string; court: string };
const STATES = Object.keys(NO_BOARD_STATES);
const ruleOf = (a: Answers) => (typeof a.state === "string" ? (NO_BOARD_STATES as Record<string, Rule>)[a.state] : undefined);

// 董事会一个人都不剩（集体辞职、躲罢免、全搬走）：业主自己召集会议选新董事（2026-12-22，逐帖研究 17sz9dm）。法条见 no-board-meeting.mjs。
export const noBoardMeeting: FeatureManifest = {
  id: "no-board-meeting",
  title: "The whole board quit: call the election yourself",
  what: "Every director resigned or left, sometimes right before a recall vote, and there is nobody to receive a petition or call a meeting. In Arizona, Delaware, Kansas, Michigan, Oklahoma and Pennsylvania the law lets any one member call the meeting. We write the notice to send to every owner, with the agenda to elect a new board.",
  example: "I live in Mesa Vista HOA in Arizona. 40% of owners signed to recall our board, and weeks before the vote all five directors resigned, so the management company canceled the meeting and stopped answering. Two of them take seats again in January and plan to bring the president back. We want to elect five new directors at the park pavilion on January 20, 2027 at 6 pm. I'm Dana Holt, 12 Mesa Way.",
  states: STATES,
  pickNote: "Only when NO director is left. If even one director remains, use board-seats or receiver-notice; if the board exists and owners want it out, use petition. In other states with no board at all, use petition (owners holding the needed share call the meeting) or hold-meeting. If the management company still answers, also ask it for the owner list and the resignation letters with records.",
  audience: "owner",
  card: { group: "board", button: "Call the meeting yourself", text: "All directors resigned and nobody is in charge? In six states any owner may call the meeting that elects a new board. We write the notice." },
  steps: (a) => {
    const r = ruleOf(a);
    const az = a.state === "Arizona";
    return [
      { title: "First make sure nobody is left", text: "Check the resignation letters or emails, the last minutes and the state's corporation website. If one director is still in office, this route is not open: use the one for empty seats." },
      { title: "Get other owners to sign the call with you", text: az ? "One member is enough under A.R.S. §10-3811(F). Still, have owners with 25% of the votes sign too: another Arizona law lets that share call a special meeting (A.R.S. §33-1804(B)), so nobody can argue that you had no right to call it. You may collect signatures door to door or anywhere owners agree to sign." : "One member is enough. A page of other owners' signatures makes it much harder to dismiss." },
      { title: "Send it to every owner, the right way", text: `${r?.how ?? "Follow the notice rules in your bylaws."} Keep a list of who it was sent to and when. Also check the quorum and proxy rules in your bylaws, and collect proxies as you go.` },
      ...(az ? [{ title: "If they resigned to dodge a recall", text: "Arizona gives a board 30 days from receiving a valid recall petition to hold the meeting. If it does not, the directors are deemed removed on day 31, and a removed director cannot serve again until that term ends (A.R.S. §33-1813(A)(4) and (7)). Whether that also covers someone who resigned first is a question for a lawyer: keep the petition, the date it was received and the cancellation." }] : []),
      { title: "If the manager ignores the result", text: `Send the signed count and the names of the new directors to the management company, the bank and the state's corporation office. ${r?.court ?? ""}`.trim() },
    ];
  },
  recipient: "Owner emails (a copy; mail or deliver the paper notice too)",
  fields: [
    { key: "state", kind: "state", label: "Select your state", about: "US state of the home, full name", states: STATES, required: true, ask: "Which state is the home in?" },
    { key: "gone", kind: "text", long: true, label: "What happened to the board (e.g. all five resigned on November 2)", about: "how and when all directors left, as plain facts in one or two sentences, no insults or motives" },
    { key: "seats", kind: "text", label: "How many seats to fill (e.g. 5)", about: "number of director seats to fill, digits only" },
    { key: "when", kind: "text", label: "Meeting date, with the year (e.g. January 20, 2027)", about: "the meeting date with the year", required: true, ask: "What date do you want to hold the meeting?" },
    { key: "time", kind: "text", label: "Time", about: "the meeting time" },
    { key: "where", kind: "text", label: "Place", about: "where the meeting will be held", required: true, ask: "Where can everyone meet?" },
    { key: "joined", kind: "text", long: true, label: "Other owners calling it with you (names, or: the owners who signed the attached page)", about: "other owners who join in calling the meeting, if said" },
    { key: "run", kind: "text", more: true, label: "Owners willing to serve", about: "names of owners willing to be directors, if said" },
    { key: "contact", kind: "text", exact: true, label: "How owners can reach you", about: "email or phone for questions, if given" },
    ...SIGN,
  ],
  subject: "Notice of special meeting to elect a new board",
  paper: true,
  note: (a) => dateProblem(typeof a.state === "string" ? a.state : "", typeof a.when === "string" ? a.when : ""),
  letter: (a) => noBoardNotice(texts(a, "state", "hoaName", "gone", "seats", "when", "time", "where", "joined", "run", "contact", "name", "home")),
};
