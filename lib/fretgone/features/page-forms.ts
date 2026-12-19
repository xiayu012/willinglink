import { featureById } from "./registry";
import { formById, type Form, type Values } from "@/lib/fretgone/open/form-chat";
import { FLOWS, PROBLEM_IDS } from "@/lib/fretgone/open/guides";
import { STATES as COURT_STATES } from "@/lib/fretgone/court-records/states";
import { PROBLEMS } from "@/workers/gmail/account-dispute.mjs";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { WATER_CHOICES } from "@/workers/gmail/water-start.mjs";

// 有专门页面的功能，各自要哪些事实（字段名和页面的填写项一致）。说明书功能的字段在 defs/ 里，用 formOf 一起查。
// 2026-12-19：从旧导购里留下来的就这两样，导购那套写死的对话流程已删（jimmy：“旧的导购可以彻底抛弃了”）。
type Field = Form["fields"][number];

// 三个老功能（罚款异议、账户纠正、催物业回复）不在聊天的问答表里，页面在首页上：这里给它们各写一张字段表，
// 字段名和各自页面的填写项一致（fine-dispute-preview / account-dispute-preview / follow-up-preview），AI 才问得到点上、填得进去。
// 这些表只用来问和填，信由页面自己生成，所以 build 不会被调用。
const WHO: Field[] = [
  { key: "name", about: "the sender's name", kind: "string" },
  { key: "home", about: "the sender's street address or unit", kind: "string" },
  { key: "hoaName", about: "name of the HOA or association", kind: "string" },
];
const pageOnly = () => { throw new Error("This letter is written on its page."); };
const kindField: Field = { key: "kind", about: "condo if the home is a condominium, hoa for a house or townhome in a homeowners association; only if the person said which", kind: "enum", options: ["hoa", "condo"] };
const GUIDE_FORMS: Form[] = [
  {
    id: "fine-dispute",
    title: "Dispute an HOA fine",
    fields: [
      { key: "state", about: "US state of the home, full name", kind: "enum", options: FLOWS["fine-dispute"].states, required: true, ask: "Which state is the home in?" },
      { key: "fines", free: true, about: "each fine or violation notice: the amount if any, the date and the reason given; several separated by a semicolon", kind: "string", required: true, ask: "What is the fine or notice for, how much is it, and what date is on it?" },
      { key: "noticeOnly", about: "true only if the person said it is a warning or notice so far with no fine charged yet", kind: "boolean" },
      { key: "others", free: true, about: "other homes with the same issue that were not cited, if the person mentioned any", kind: "string" },
      kindField,
      ...WHO,
    ],
    build: pageOnly,
  },
  {
    id: "account-dispute",
    title: "Dispute an HOA bill",
    fields: [
      { key: "state", about: "US state of the home, full name", kind: "enum", options: FLOWS["account-dispute"].states, required: true, ask: "Which state is the home in?" },
      { key: "problems", about: `what is wrong with the account, every one that applies: ${Object.entries(PROBLEMS as Record<string, string>).map(([k, v]) => `${k} = ${v}`).join("; ")}`, kind: "list", options: PROBLEM_IDS },
      { key: "details", free: true, about: "what is wrong on the account, with the amounts and dates the person gave", kind: "string", required: true, ask: "Which charge is wrong, how much is it, and when did it show up?" },
      kindField,
      ...WHO,
    ],
    build: pageOnly,
  },
  {
    id: "owner-request",
    title: "Get your manager to answer",
    fields: [
      { key: "request", free: true, about: "in one short sentence, what the person wants the manager or management company to do or answer, and by when if said; not the whole story", kind: "string", required: true, ask: "What did you ask the manager for, and by when do you need it?" },
      { key: "state", about: "US state of the home, full name", kind: "enum", options: FLOWS["owner-request"].states },
      { key: "phone", about: "the management office phone number, only if the person typed it", kind: "string" },
      ...WHO,
    ],
    build: pageOnly,
  },
  // 2026-12-18 第二批：下面八个也是首页上的页面，字段名同样跟着各自的页面走。
  {
    id: "court-records",
    title: "Make your HOA hand over records",
    fields: [
      { key: "state", about: "US state of the home, full name", kind: "enum", options: COURT_STATES, required: true, ask: "Which state is the home in?" },
      { key: "records", free: true, about: "the records the person wants from the association, as a short list separated by semicolons", kind: "string", required: true, ask: "Which records do you want from the association?" },
      { key: "asked", free: true, about: "when the person first asked for the records in writing, if said", kind: "string" },
      { key: "hoaName", about: "name of the HOA or association", kind: "string" },
    ],
    build: pageOnly,
  },
  {
    id: "records",
    title: "Get HOA financial records",
    fields: [
      { key: "need", about: "what the person wants to see: financial = financial records, budget, bank statements; contract = a contract; minutes = minutes of a decision; invoice = invoices behind a charge; inspection = balcony inspection and reserve study; evidence = the rule and evidence behind a warning; lawsuit = lawsuits the association is part of; reserves = reserve study", kind: "enum", options: ["financial", "contract", "minutes", "invoice", "inspection", "evidence", "lawsuit", "reserves"], required: true, ask: "What do you want to see: financial records, a contract, meeting minutes, the invoices behind a charge, or something else?" },
      { key: "state", about: "US state of the home, full name", kind: "enum", options: COURT_STATES },
    ],
    build: pageOnly,
  },
  {
    id: "ev-charger",
    title: "Get an EV charger approved",
    fields: [
      { key: "state", about: "US state of the home, full name", kind: "enum", options: MEETING_STATES, required: true, ask: "Which state is the home in?" },
      { key: "where", about: "where the charger would go: own = the person's own garage or driveway; assigned = their assigned or deeded parking space; common = a shared common area", kind: "enum", options: ["own", "assigned", "common"], required: true, ask: "Where would the charger go: your own garage or driveway, your assigned parking space, or a shared area?" },
      kindField,
      ...WHO,
    ],
    build: pageOnly,
  },
  {
    id: "expense-discussion",
    title: "Discuss an HOA expense",
    fields: [
      { key: "expense", free: true, about: "the expense the person wants owners to discuss: the line item and the amount if said", kind: "string", required: true, ask: "Which expense do you want discussed, and about how much is it?" },
      { key: "name", about: "the sender's name", kind: "string" },
    ],
    build: pageOnly,
  },
  {
    id: "board-seats",
    title: "Fill empty board seats",
    fields: [
      { key: "state", about: "US state of the home, full name", kind: "enum", options: MEETING_STATES },
      { key: "directors", free: true, about: "how many directors are left on the board, a number", kind: "string", required: true, ask: "How many directors are left on the board?" },
      { key: "waiting", free: true, about: "repairs or decisions that are stuck because the board is short of people", kind: "string" },
      { key: "reserves", about: "how well the reserves are funded, as a percentage, only if the person said it", kind: "string" },
    ],
    build: pageOnly,
  },
  {
    id: "contractor",
    title: "Stop a contractor bothering you",
    fields: [
      { key: "situation", about: "what the contractor is doing: noise = work starts too early or runs too late; lot = work on the person's lot without notice (trees, plants, fence); access = work is blocking their driveway, parking or mailbox", kind: "enum", options: ["noise", "lot", "access"], required: true, ask: "What is the contractor doing: working too early or late, working on your lot without notice, or blocking your driveway, parking or mailbox?" },
      { key: "when", free: true, about: "when it happens or happened (times or dates), if said", kind: "string" },
      ...WHO,
    ],
    build: pageOnly,
  },
  {
    id: "petition",
    title: "Remove directors or call a vote",
    fields: [
      { key: "state", about: "US state of the home, full name", kind: "enum", options: MEETING_STATES, required: true, ask: "Which state is the home in?" },
      { key: "mode", about: "what the owners want: remove = remove one or more directors; meeting = call a special meeting of the owners on some other matter; letter = send the board a joint letter signed by several owners", kind: "enum", options: ["meeting", "letter", "remove"], required: true, ask: "Do you want to remove directors, call a special meeting of the owners, or send the board a joint letter?" },
      kindField,
    ],
    build: pageOnly,
  },
  {
    id: "water-start",
    title: "Water coming in? Start here",
    fields: [
      { key: "choice", about: `where the water seems to come from: ${(WATER_CHOICES as { id: string; label: string }[]).map((c) => `${c.id} = ${c.label}`).join("; ")}`, kind: "enum", options: (WATER_CHOICES as { id: string }[]).map((c) => c.id), required: true, ask: "Where does the water seem to come from: the roof or an outside wall, a shared pipe, the unit above or next to you, your own pipe or appliance, or you do not know yet?" },
    ],
    build: pageOnly,
  },
  // 2026-12-18 第三批：IDR / ADR 的页面只需要州；修改章程、损坏索赔在各自的页面上（表单按 name 填）。
  { id: "idr", title: "Start IDR", fields: [{ key: "state", about: "US state of the home, full name", kind: "enum", options: MEETING_STATES, required: true, ask: "Which state is the home in?" }], build: pageOnly },
  { id: "adr", title: "Start ADR", fields: [{ key: "state", about: "US state of the home, full name", kind: "enum", options: MEETING_STATES, required: true, ask: "Which state is the home in?" }], build: pageOnly },
  {
    id: "amendment",
    title: "Change your HOA's rules",
    fields: [
      { key: "title", free: true, about: "the rule change the person wants, as a short title of a few words (for example: Allow ductless mini-split systems)", kind: "string", required: true, ask: "Which rule do you want changed? A few words are enough." },
      { key: "proposal", free: true, about: "what the new or changed rule should say, in the person's own words", kind: "string", required: true, ask: "What should the rule say instead?" },
      { key: "state", about: "US state of the home, full name", kind: "enum", options: MEETING_STATES, required: true, ask: "Which state is the home in?" },
      { key: "name", about: "the sender's name", kind: "string" },
      { key: "hoaName", about: "name of the HOA or community", kind: "string" },
      { key: "to", about: "email address of the board or management, only if the person typed one", kind: "string" },
    ],
    build: pageOnly,
  },
  {
    id: "damage",
    title: "Settle a damage claim",
    fields: [
      { key: "summary", free: true, about: "what was damaged, how it happened and the repair cost if the person gave one, in two or three plain sentences", kind: "string", required: true, ask: "What was damaged, how did it happen, and roughly what will the repair cost?" },
      { key: "state", about: "US state of the home, full name", kind: "enum", options: MEETING_STATES, required: true, ask: "Which state is the home in?" },
      { key: "to", about: "email address of the HOA or its manager, only if the person typed one", kind: "string" },
    ],
    build: pageOnly,
  },
  // 2026-12-18：首页上的八个功能（六个“业主权力”、履行财务义务、申请禁令）进了导购的目录。它们的页面第一步都是选州，
  // 所以导购只需要知道“要问州”，再把州和落款交给页面；其余内容页面自己按州给出。
  ...["reverse-rule", "hold-meeting", "hold-election", "reject-budget", "hoa-audit", "binding-order", "financial-obligations", "injunctive-relief"].map(
    (id): Form => ({
      id,
      title: featureById(id)?.title ?? id,
      fields: [{ key: "state", about: "US state of the home, full name", kind: "enum", options: MEETING_STATES, required: true, ask: "Which state is the home in?" }, ...WHO],
      build: pageOnly,
    }),
  ),
];
// 页面里协会名、小区名的栏位叫法不一：导购统一用 hoaName，交给页面时按页面的叫法再给一份。
// 页面第一步是选州、而聊天的表里州不必填的功能：导购要问到州，页面打开才不是空的（2026-12-18 自动试穿 scripts/fit-check.ts 查出来的）。
const PAGE_NEEDS_STATE = new Set(["neighbor-leak", "neighbor-letter"]);
export const formOf = (id: string) => {
  const form = formById(id) ?? GUIDE_FORMS.find((f) => f.id === id);
  if (!form || !PAGE_NEEDS_STATE.has(id)) return form;
  return { ...form, fields: form.fields.map((f) => (f.key === "state" ? { ...f, required: true, ask: "Which state is the home in?" } : f)) };
};

/** 模型抽出来的值再过一道（2026-12-18 真实帖子实测）：地址栏里出现“Florida”“my house”、协会名是“HOA”、整段故事被塞进一个栏位，都不要。 */
export function sane(form: Form, v: Values): Values {
  const out: Values = { ...v };
  for (const f of form.fields) {
    const x = out[f.key];
    if (typeof x !== "string") continue;
    const t = x.trim();
    if (f.key === "home" && (!/\d/.test(t) || t.length > 90)) delete out[f.key];
    else if (f.key === "name" && (/\d/.test(t) || t.length > 60 || t.split(/\s+/).length > 5 || /^(i|me|my|we|the|owner|homeowner|hoa|board)\b/i.test(t))) delete out[f.key];
    else if (f.key === "hoaName" && (t.length > 80 || /^(the |my |our )?(hoa|condo|coa|poa|association|board|community|homeowners? association|condo(minium)? association)$/i.test(t))) delete out[f.key];
    else if (f.key !== "situation" && t.length > 240) {
      // 太长多半是照抄故事：只留开头的一两句。
      const cut = t.slice(0, 240).replace(/[^.!?。！？]*$/, "").trim();
      out[f.key] = cut.length >= 40 ? cut : `${t.slice(0, 200).replace(/\s+\S*$/, "")}…`;
    }
  }
  return out;
}
