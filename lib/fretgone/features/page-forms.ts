import { featureById } from "./registry";
import { formById, type Form, type Values } from "@/lib/fretgone/open/form-chat";
import { FLOWS } from "@/lib/fretgone/open/guides";
import { STATES as COURT_STATES } from "@/lib/fretgone/court-records/states";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { WATER_CHOICES } from "@/workers/gmail/water-start.mjs";

// 有专门页面的功能，各自要哪些事实（字段名和页面的填写项一致）。说明书功能的字段在 defs/ 里，用 formOf 一起查。
// 2026-12-19：从旧导购里留下来的就这两样，导购那套写死的对话流程已删（jimmy：“旧的导购可以彻底抛弃了”）。
type Field = Form["fields"][number];

// 三个老功能（罚款异议、账户纠正、催物业回复）不在聊天的问答表里，页面在首页上：这里给它们各写一张字段表，
// 字段名和各自页面的填写项一致（例如 court-records-preview），AI 才问得到点上、填得进去。
// 这些表只用来问和填，信由页面自己生成，所以 build 不会被调用。
const WHO: Field[] = [
  { key: "name", about: "the sender's name", kind: "string" },
  { key: "home", about: "the sender's street address or unit", kind: "string" },
  { key: "hoaName", about: "name of the HOA or association", kind: "string" },
];
const pageOnly = () => { throw new Error("This letter is written on its page."); };
const kindField: Field = { key: "kind", about: "condo if the home is a condominium, hoa for a house or townhome in a homeowners association; only if the person said which", kind: "enum", options: ["hoa", "condo"] };
const GUIDE_FORMS: Form[] = [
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
    id: "petition",
    title: "Remove directors or call a vote",
    fields: [
      { key: "state", about: "US state of the home, full name", kind: "enum", options: MEETING_STATES, required: true, ask: "Which state is the home in?" },
      { key: "mode", about: "what the owners want: remove = remove one or more directors; meeting = call a special meeting of the owners on some other matter; letter = send the board a joint letter signed by several owners; election = win a coming board election or a repeat of one that failed for lack of owners: run for the board, collect signed proxies or ballots, reach the number needed", kind: "enum", options: ["meeting", "letter", "remove", "election"], required: true, ask: "Do you want to remove directors, call a special meeting of the owners, win a coming board election, or send the board a joint letter?" },
      kindField,
      { key: "candidates", free: true, about: "election only: names of the people running with this owner, separated by semicolons; include the owner if they are running", kind: "string" },
      { key: "meetingDate", about: "election only: date of the election meeting, only a calendar date the person gave", kind: "string" },
      { key: "homes", about: "Number of homes (units or lots)", kind: "string" },
      /* 2026-12-23，读帖 1xjvt1i：开会、罢免、联名信三种以前一项都带不过去，页面是空的。 */
      { key: "directors", free: true, about: "Remove director(s)", kind: "string" },
      { key: "items", free: true, long: true, about: "What the meeting should decide, or what we ask the board (one per line)", kind: "string" },
      { key: "bylawsPct", about: "Percentage your bylaws require to call a special meeting", kind: "string" },
      { key: "quorum", about: "election only: percentage of homes the bylaws require for a meeting to count, if said", kind: "string" },
      ...WHO,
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
  // 征求全体业主意见（读帖 2026-12-23，r/HOA 128j19y：审图委员想让 145 户一起选外墙配色）：聊天里问题、方案都说清了，打开页面却是空的，要他从头再打一遍。
  {
    id: "ask-owners",
    title: "Ask every owner what they prefer",
    fields: [
      { key: "question", free: true, about: "the one question every owner will answer, as a short neutral question", kind: "string", required: true, ask: "What is the one question you want every owner to answer?" },
      { key: "choices", free: true, long: true, about: "the choices owners pick from, two to six, separated by semicolons, only choices the person named or clearly described; include leaving things as they are when that is possible", kind: "string" },
      { key: "background", free: true, long: true, about: "the facts owners need before choosing, two or three neutral sentences without blaming anyone", kind: "string" },
      { key: "by", about: "board if the person is a director or the manager; owner for anyone else, including a committee volunteer", kind: "enum", options: ["board", "owner"] },
      { key: "hoaName", about: "name of the HOA or association", kind: "string" },
      { key: "name", about: "the sender's name", kind: "string" },
    ],
    build: pageOnly,
  },
  // 一起定会费（读帖 2026-12-23，r/HOA 1pec54b）：他把金额都说了，页面却全空。金额按他说的填，按年说的由代码换成按月（workers/gmail/dues-prefill.mjs）。
  {
    id: "set-monthly-dues",
    title: "Set the monthly dues together with your neighbors",
    fields: [
      { key: "now", about: "what each home pays now, the number exactly as the person said it (480)", kind: "string" },
      { key: "per", about: "year if the person gave the dues by the year, month if by the month; all amounts use the same one", kind: "enum", options: ["month", "year"] },
      { key: "amounts", free: true, long: true, about: "the amounts owners will pick from, separated by semicolons, each written as amount | what it pays for | what it leaves undone, for example 480 | mowing and small repairs | the roofs and the road; include what homes pay today; only amounts the person said, in the same period as now", kind: "string" },
      { key: "background", free: true, long: true, about: "the facts owners need before choosing, two or three neutral sentences without blaming anyone, such as what the reserve study says", kind: "string" },
      { key: "by", about: "board if the person is a director or the manager, owner otherwise", kind: "enum", options: ["board", "owner"] },
      { key: "state", about: "US state of the home, full name", kind: "enum", options: MEETING_STATES },
      kindField,
      { key: "hoaName", about: "name of the HOA or association", kind: "string" },
      { key: "name", about: "the sender's name", kind: "string" },
    ],
    build: pageOnly,
  },
  {
    id: "who-handles",
    title: "Get everyone to say who handles what",
    fields: [
      { key: "matters", free: true, long: true, about: "each separate thing that has to be handled, one short line each, separated by semicolons", kind: "string", required: true, ask: "What are the separate things that need someone to handle them?" },
      { key: "others", free: true, about: "who the other sides are, such as the leasing company; the homeowners association; the owner upstairs, separated by semicolons; not the person themselves", kind: "string", required: true, ask: "Who has been telling you it is someone else's job?" },
      { key: "part", free: true, about: "who the person is in this, such as the tenant or the owner downstairs", kind: "string" },
      { key: "background", free: true, long: true, about: "what happened and what each side has said so far, and what the lease or the rules say about it if they told you, written as I", kind: "string" },
      { key: "place", about: "the address or unit it is about", kind: "string" },
      { key: "state", about: "US state of the home, full name", kind: "enum", options: MEETING_STATES },
      { key: "name", about: "the sender's name", kind: "string" },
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
    else if (f.key !== "situation" && !f.long && t.length > 240) {
      // 太长多半是照抄故事：只留开头的一两句。
      const cut = t.slice(0, 240).replace(/[^.!?。！？]*$/, "").trim();
      out[f.key] = cut.length >= 40 ? cut : `${t.slice(0, 200).replace(/\s+\S*$/, "")}…`;
    }
  }
  return out;
}
