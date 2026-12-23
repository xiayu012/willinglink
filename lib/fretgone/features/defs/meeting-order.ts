import { chairScript, meetingOrderNote, meetingOrderNotice } from "@/workers/gmail/meeting-order.mjs";
import { COMMENT_KIND_STATES } from "@/workers/gmail/owner-comment-law.mjs";
import { STATE } from "../common";
import { type Answers, checks, SIGN, texts, type FeatureManifest } from "../types";

// 董事会这一侧：开放的会议上，一两位业主霸着发言时间、打断、骂人（2026-12-23，r/HOA t517g1）。原来网站 AI 只能写一封董事请董事会讨论规矩的信，规矩本身和主席该说什么都没有。
// 给全体业主一页发言规矩（各州发言权的条文在 owner-comment-law.mjs，56 个辖区查过），再给主席一份表决动议和开场词。不点名，不罚款；强制开摄像头不写进去。
const facts = (a: Answers) => ({ ...texts(a, "state", "each", "total", "answer", "hoaName", "name", "role"), ...checks(a, "condo", "online") });

export const meetingOrder: FeatureManifest = {
  id: "meeting-order",
  title: "You are on the board: owners take over the meeting",
  what: "One or two owners use up the comment time, interrupt or insult people at an open board meeting. You get one page of comment rules to send to every owner with the agenda, the same for everyone and with your state's law on speaking, and a script for the chair: the motion to adopt the rules, the opening words, one warning, and how to end a turn. Works for Zoom and in person.",
  example: "I'm on the board of Cedar Hollow HOA in Arizona. Our meetings are on Zoom. Two owners take over the comment time, interrupt directors and make personal attacks. We set three minutes per speaker and thirty minutes in total. I need rules we can send to all owners and something the president can read out.",
  pickNote: "For a director or manager whose open board meetings are disrupted, on Zoom or in person, or who asks about time limits, muting, requiring cameras or removing a speaker. One owner sending angry messages or coming to a director's home between meetings: angry-owner. An owner who is not allowed to attend or speak: open-meetings.",
  audience: "board",
  lawSwept: true,
  card: { group: "board", button: "Get the meeting rules", text: "Do one or two owners take over your board meetings? Get one page of comment rules for every owner and a script the chair can read out, for Zoom or in person." },
  steps: [
    { title: "Put the rules on the agenda", text: "Post a vote on the rules with the agenda and send the page to every owner. The motion to read is in the script for the chair." },
    { title: "Read the opening every time", text: "The chair reads the same words at the start of comment time at every meeting, so no one is singled out." },
    { title: "One warning, then the next speaker", text: "End the turn, call the next name, and offer to take the rest in writing. Then answer what they write." },
    { title: "If it goes on outside the meeting", text: "For angry messages or visits to a director's home, use “You are on the board: an owner keeps attacking you”. For threats, use “Someone threatens or harasses you”." },
  ],
  recipient: "All owners (with the meeting agenda)",
  fields: [
    STATE,
    { key: "condo", kind: "check", when: (a) => typeof a.state === "string" && COMMENT_KIND_STATES.includes(a.state), label: "Our community is a condominium.", about: "true if the community is a condominium" },
    { key: "online", kind: "check", label: "Owners can join on Zoom or by phone.", about: "true if the meetings are held on Zoom, by video or by phone, fully or in part" },
    { key: "each", kind: "text", label: "Minutes for each speaker (blank: 3)", about: "minutes per speaker, digits only, if said" },
    { key: "total", kind: "text", label: "Minutes for all comments (blank: 30)", about: "total minutes for owner comments, digits only, if said" },
    { key: "answer", kind: "text", label: "Days to answer a question in writing (blank: 14)", about: "how many days the board takes to answer a question left open, digits only, if said" },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. President)", about: "the sender's role on the board or as manager, if said" },
  ],
  subject: "How owner comments work at our board meetings",
  note: (a) => meetingOrderNote(facts(a)),
  noAsks: true,
  watch: false,
  second: (a) => ({ title: "For the chair: the motion and what to say", recipient: "The other directors", subject: "Script for the next board meeting", body: chairScript(facts(a)), watch: false }),
  letter: (a) => meetingOrderNotice(facts(a)),
};
