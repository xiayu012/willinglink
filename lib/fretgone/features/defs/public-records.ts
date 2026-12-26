import { parseDate } from "@/workers/gmail/court-date.mjs";
import { human } from "@/workers/gmail/dates.mjs";
import { answerBy, publicRecordsLetter, publicRecordsNote, publicRecordsSubject, RECORD_NEEDS, RECORDS_STAGES, RECORDS_STATES } from "@/workers/gmail/public-records.mjs";
import { RECORDS_LAW } from "@/workers/gmail/public-records-rules.mjs";
import { type Answers, checks, choicesOf, type FeatureField, type FeatureManifest, lists, texts } from "../types";

/* 注释不用 // 开头：// 会收给网站 AI 读，这些没给 jimmy 看过。
向政府部门调公开记录（2026-12-23）。起因 r/HOA 1p4epl4：消防官收高额看火费、威胁查封，业主投票前看不到命令和收费依据。
同一份说明书写四种信：第一次要、催复、被拒后的下一步、问收费；期限和申诉由 workers/gmail/public-records.mjs 的 [FG-PR] 跟。
栏位给 AI 的说明（about）直接用页面上的字；title、what、pickNote 和导购卡的字 jimmy 2026-12-23 批过，要改先问他。 */
type Row = FeatureField extends infer F ? (F extends FeatureField ? Omit<F, "about"> : never) : never;
const field = (f: Row) => ({ ...f, about: f.label }) as FeatureField;
const again = (a: Answers) => typeof a.stage === "string" && a.stage !== "first" && a.stage !== "";
const lawOf = (a: Answers) => (RECORDS_LAW as Record<string, { law: string; who?: string; days?: number; unit?: string; silence?: string; next: { kind: string; to?: string }; court?: string }>)[String(a.state)];

const facts = (a: Answers) => {
  const t = texts(a, "state", "stage", "office", "property", "which", "period", "voteDate", "sentDate", "reason", "amount", "name", "home", "phone");
  const sent = parseDate(t.sentDate);
  return { ...t, ...lists(a, "need"), ...checks(a, "resident"), sent: sent ? human(sent) : t.sentDate, due: sent ? human(answerBy(t.state, sent).due) : "" };
};

export const publicRecords: FeatureManifest = {
  id: "public-records",
  title: "Get records from a government office",
  what: "Write to a fire marshal, building department, city or county for its orders, inspection reports and fees. We track the legal deadline and write the next letter if they do not answer.",
  pickNote: "Only when a government office has the records. For the association's own records, use the records request.",
  example: "The county fire marshal put our condo in Fairfax, Virginia on fire watch, bills us thousands a week and says he may close the building. The board wants us to vote on January 20, 2027 and nobody has shown us the order, the inspection reports or the bills. I'm Dana Holt, Oak Court Condominium, 12 Oak Street, unit 4.",
  states: RECORDS_STATES,
  audience: "both",
  card: { group: "money", button: "Ask the government office", text: "Fire marshal, building department, city or county: get the orders, inspection reports and fees on your community. We count the days they have to answer." },
  steps: (a) => {
    const r = lawOf(a);
    const span = r?.days ? `${r.days} ${r.unit === "b" ? "business " : ""}days` : "";
    return [
      { title: "Send it to the office that has the records", text: "The office's website names a records officer or clerk. Send it from your own email. If the office only takes a web form, paste the letter there and give us the date below." },
      { title: span ? `They have ${span}` : "They have to be prompt", text: span ? "We count from the day you send it and skip weekends and federal holidays where the law does." : "Your state's law sets no number of days, or we could not read one. We check back with you after 10 business days." },
      { title: "If they do not answer", text: `We send you a second notice, already written. Then ${r?.next.kind === "out" ? `the letter to the ${r.next.to}` : r?.next.kind === "head" ? "the appeal to the head of the agency" : "the last letter before court"}. You send each one yourself.` },
      { title: "Do not wait on an order", text: "An order or citation has its own deadline to appeal or fix it. Asking for records does not pause it." },
    ];
  },
  block: "public-records-date",
  recipient: "The office's records email",
  cc: "contact@fretgone.com",
  /* 期限由 [FG-PR] 按州法算，不套通用的 14 天跟进。 */
  watch: false,
  lawSwept: true,
  fields: [
    { key: "state", kind: "state", label: "Select your state", about: "Select your state", states: RECORDS_STATES, required: true, ask: "Which state is the property in?" },
    field({ key: "stage", kind: "choice", label: "Have you asked this office before?", options: choicesOf(RECORDS_STAGES) }),
    { ...field({ key: "office", kind: "text", exact: true, label: "The government office (e.g. Fairfax County Fire Marshal)" }), required: true, ask: "Which government office has the records?" },
    field({ key: "property", kind: "text", exact: true, label: "The community or building, with its address" }),
    field({ key: "need", kind: "choices", label: "What do you want to see? (nothing ticked means orders, inspections and fees)", options: choicesOf(RECORD_NEEDS) }),
    field({ key: "which", kind: "text", long: true, label: "An exact record, if you know one (e.g. the fire watch order of November 3)" }),
    field({ key: "period", kind: "text", label: "From when to when (blank: the last three years)" }),
    field({ key: "voteDate", kind: "text", exact: true, label: "The date of the vote or decision you need them for", when: (a) => !again(a) }),
    field({ key: "sentDate", kind: "text", exact: true, label: "The date you sent the first request", when: again }),
    field({ key: "reason", kind: "text", long: true, label: "What they said, or what is missing", when: (a) => a.stage === "denied" }),
    field({ key: "amount", kind: "text", exact: true, label: "How much they want (e.g. $850)", when: (a) => a.stage === "fee" }),
    { ...field({ key: "resident", kind: "check", label: "I am a resident of this state", when: (a) => !again(a) && !!lawOf(a)?.who }), labelFor: (a: Answers) => (lawOf(a)?.who === "citizen" ? "I am a citizen and resident of this state" : "I am a resident of this state") },
    field({ key: "name", kind: "text", exact: true, label: "Your name" }),
    field({ key: "home", kind: "text", exact: true, label: "Your mailing address" }),
    field({ key: "phone", kind: "text", exact: true, label: "Your phone number (some states ask for one)" }),
  ],
  defaults: { stage: "first" },
  note: (a) => publicRecordsNote(facts(a)),
  subject: (a, ref) => publicRecordsSubject(String(a.state), String(a.stage || "first"), ref),
  letter: (a) => publicRecordsLetter(facts(a)),
};
