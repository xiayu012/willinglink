import { condoMatters, replyRule } from "@/workers/gmail/records-reply-rules.mjs";
import { photoText, purposeText, recordsReplyLetter, recordsReplyNote, recordsReplySubject, REPLY_HOLDS, REPLY_HOW, REPLY_ITEMS, REPLY_PURPOSE, REPLY_STATES, REPLY_TO, timeText } from "@/workers/gmail/records-reply.mjs";
import { type Answers, checks, choicesOf, type FeatureField, type FeatureManifest, lists, texts } from "../types";

/* 注释不用 // 开头：// 会收给网站 AI 读，这些没给 jimmy 看过。
董事会答复业主的查账请求（2026-12-23）。起因 r/HOA 1no2kgr：宾州董事会问给什么、能不能拍照、要不要律师。
一份说明书写两封信：给请求人的答复，和发给物业的备料单。法律判断都在 workers/gmail/records-reply-rules.mjs，期限由 [FG-BR] 跟。
jimmy 2026-12-23 定：功能自己的名字、简介、什么时候推荐、按钮不用批。 */
type Row = FeatureField extends infer F ? (F extends FeatureField ? Omit<F, "about"> : never) : never;
const field = (f: Row) => ({ ...f, about: f.label }) as FeatureField;
const manager = (a: Answers) => a.reader === "manager";
const visits = (a: Answers) => a.how !== "copies";
const facts = (a: Answers) => ({
  ...texts(a, "state", "reader", "received", "request", "period", "other", "how", "visit", "present", "rate", "missing", "purpose", "requester", "manager", "hoaName", "name", "role"),
  ...lists(a, "need", "hold"),
  ...checks(a, "condo"),
});

export const recordsReply: FeatureManifest = {
  id: "records-reply",
  title: "You are on the board: answer an owner's records request",
  what: "An owner asked your board for records. We write the answer your state's law calls for: what they can see, when, what copies cost and what you may hold back. We also write the list for your manager and remind you before the deadline.",
  pickNote: "Only for a board member or manager who received a records request. An owner who wants records uses the records request.",
  states: REPLY_STATES,
  audience: "board",
  card: { group: "board", button: "Answer a records request", text: "An owner asked to see records? Answer in writing: what they get, when, where, and what copies cost." },
  steps: (a) => {
    const state = String(a.state);
    const r = replyRule(state, a.condo === true);
    return [
      { title: "How long you have", text: [timeText(state, r), r.late, r.np ? "This law covers associations set up as nonprofit corporations. Most are, and your articles say so." : ""].filter(Boolean).join(" ") },
      { title: "Can they take photos? Must they say why?", text: [`Photos: ${photoText(r)}`, purposeText(r)].filter(Boolean).join(" ") },
      { title: "Where, and what copies cost", text: [r.place ?? "Pick the office or another place that is easy to reach, in business hours.", r.fee ? `Copies: ${r.fee}.` : "The law we read sets no price for copies. Charge what they cost you, and say it first."].join(" ") },
      { title: "What about a lawyer?", text: [r.more, "You do not need one to hand over ordinary records. Ask one only about a page you want to hold back when the note below says the law does not name it, or if the owner has sued."].filter(Boolean).join(" ") },
    ];
  },
  recipient: "The owner's email (or your manager's, for the list)",
  cc: "contact@fretgone.com",
  /* 期限由 [FG-BR] 按州法算，不套通用的 14 天跟进。 */
  watch: false,
  lawSwept: true,
  noAsks: true,
  fields: [
    { key: "state", kind: "state", label: "Select your state", about: "Select your state", states: REPLY_STATES, required: true, ask: "Which state is the community in?" },
    field({ key: "condo", kind: "check", label: "The community is a condominium", when: (a) => condoMatters(String(a.state)) }),
    field({ key: "reader", kind: "choice", label: "Who is this letter for?", options: choicesOf(REPLY_TO) }),
    { ...field({ key: "received", kind: "text", exact: true, label: "The day the board got the request (e.g. December 14, 2026)" }), required: true, ask: "What day did the board get the request?" },
    field({ key: "request", kind: "text", long: true, label: "Paste the request here and we find what it asks for" }),
    field({ key: "need", kind: "choices", label: "What did they ask for? (skip this if you paste the request below)", options: Object.entries(REPLY_ITEMS).map(([id, i]) => ({ id, label: i.label })) }),
    field({ key: "hold", kind: "choices", label: "Do those records include any of these?", options: choicesOf(REPLY_HOLDS) }),
    field({ key: "how", kind: "choice", label: "How will they get them?", options: choicesOf(REPLY_HOW) }),
    field({ key: "purpose", kind: "choice", label: "Did they say what the records are for?", options: choicesOf(REPLY_PURPOSE), when: (a) => !manager(a) && ["state", "tier"].includes(replyRule(String(a.state), a.condo === true).purpose ?? "") }),
    field({ key: "visit", kind: "text", exact: true, label: "Date, time and place of the visit (e.g. January 6, 2027, 10 am, at the manager's office)", when: visits }),
    field({ key: "period", kind: "text", label: "For which period (e.g. the last 12 months)" }),
    field({ key: "other", kind: "text", long: true, more: true, label: "Anything else you will give them, one per line" }),
    field({ key: "missing", kind: "text", long: true, more: true, label: "What they asked for that you do not have", when: (a) => !manager(a) }),
    field({ key: "rate", kind: "text", exact: true, more: true, label: "Your price for a copied page (e.g. 10 cents)", when: (a) => !manager(a) }),
    field({ key: "present", kind: "text", more: true, label: "Who will be in the room (e.g. our treasurer)", when: (a) => !manager(a) && visits(a) }),
    field({ key: "requester", kind: "text", exact: true, label: "Name of the person who asked" }),
    field({ key: "manager", kind: "text", exact: true, label: "Your manager's name", when: manager }),
    field({ key: "hoaName", kind: "text", exact: true, label: "HOA name" }),
    field({ key: "name", kind: "text", exact: true, label: "Your name" }),
    field({ key: "role", kind: "text", label: "Your role (e.g. President)" }),
  ],
  defaults: { reader: "requester", how: "both", purpose: "no" },
  note: (a) => recordsReplyNote(facts(a)),
  subject: (a, ref) => recordsReplySubject(String(a.reader), ref),
  letter: (a) => recordsReplyLetter(facts(a)),
};
