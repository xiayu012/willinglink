// 第四只手：把本人说过的写进官方的法院表格或材料，交给他自己核对、签字、递交（jimmy 2026-12-27 同意把一页页功能融成几只手）。
// 2026-12-28 jimmy 同意：缺的留空，表当场给他，像信里留着 [Your name] 一样。原来缺一样就整张不填，AI 只好一轮轮追着他问。
// 这里管三件事：他没说过的名字、日子、数字、引号里的话一律不写上表，那一处留空并报出来；空着的是哪几格算清楚；签名、日期、宣誓从不替他填。
// 表格在他自己的浏览器里填（app/court-forms.tsx），这里只给“哪张表、哪一格写什么、哪几格空着”，不发信、不写库。
import type { ModelMessage } from "ai";
import { harassmentOrder } from "@/lib/fretgone/features/defs/harassment-order";
import { type Answers, blanksOf, type CourtForm, type FeatureField } from "@/lib/fretgone/features/types";
import { addBusinessDays, californiaToday } from "@/workers/gmail/court-records.mjs";
import { filingFormValues } from "@/workers/gmail/court-form-values.mjs";
import { formFor } from "@/workers/gmail/harassment-forms.mjs";
import { ASKS, PARTNER_NOTE, partnerCase } from "@/workers/gmail/harassment-order.mjs";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { stateNamed } from "../states";
import { signedFor } from "@/workers/gmail/signed-texts.mjs";
import { AGENCY_FORM, agencyComplaint } from "./agency-complaint";
import { isPacket, live as lookupLive, type Lookup, onFile, run as packet, type Signatures, type Signed } from "./court-packet";
import { keyOn, named, TOKEN, token } from "./fact-names";
import { isFiling, run as filing } from "./filing";
import { FORM_NAMES, type FormName, guideOf, insideKey, isForm, LISTS, namesOf, pageField } from "./form-guide";

/** 这几句还会单独给别的步骤看（route.ts 的 can），怎么填写在 facts 那一格里。 */
export const DESCRIPTION = "Fill in an official court or government form, or write the papers where there is none, from what this person already told you. One call gives them the form; what they have not said stays blank and marked. Use it when their next step is one of the court_forms. It does not replace a letter: write that with write_letter. Never for answering a lawsuit against them. They check, sign and file it themselves.";

export const fillFormTool = {
  type: "function" as const,
  function: {
    name: "fill_form",
    description: DESCRIPTION,
    parameters: {
      type: "object",
      properties: {
        form: { type: "string", enum: FORM_NAMES, description: "Read its page first with read_about: what it is for and which cells it takes." },
        facts: { type: "object", description: "The cells on that form's page, filled with all they already said that fits, in English, accounts written as I with their dates; leave out the rest. Several items: an array. Every form also takes state, name, home. other = the other side's name, hoaName = the association." },
      },
      required: ["form", "facts"],
    },
  },
};

export type Facts = Record<string, unknown>;
/** earlier：这段对话里以前为同一张表给过的事实，后来只说一样也接得上。 */
export type HandContext = { key: string; said: string; ip?: string; team?: boolean; earlier?: Facts; /** 这段对话里读过的法条：依据那一格里的条号照它核，不算他没说过。 */ read?: string };
export type FillArgs = { form?: unknown; facts?: unknown };
type Result = Record<string, unknown>;

const flat = (x: string) => ` ${x.toLowerCase().replace(/(\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana})/gu, " $1 ").replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
const typed = (said: string, value: string) => flat(said).includes(flat(value));
const digits = (x: string) => x.replace(/(\d),(?=\d)/g, "$1").replace(/\D+/g, " ").trim();

/** 一段要写上表的话里，有什么是他没打过的：引号里的原话、三位以上的数字。 */
function invented(said: string, value: string): string | undefined {
  for (const m of value.matchAll(/["“]([^"“”]{3,})["”]/g)) if (!typed(said, m[1])) return `"${m[1]}"`;
  const heard = new Set(digits(said).split(" "));
  return digits(value).split(" ").find((n) => n.length >= 3 && !heard.has(n));
}

const FOREIGN = /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u;
/** 他亲口给的名字、地址、电话：能照填就回空，不能就说为什么。法院的表只收英文。 */
function wrong(said: string, key: string, value: string): string | undefined {
  if (/\[[^\]\n]{1,60}\]/.test(value)) return "a blank";
  if (FOREIGN.test(value)) return "has to be in English";
  // 家里人一行一个“姓名, 年龄, 关系”：只要求姓名和数字是他打过的。
  const part = key === "others" ? value.split(",")[0] : value;
  if (key === "phone" ? !digits(said).replace(/ /g, "").includes(digits(value).replace(/ /g, "")) : part.trim() && !typed(said, part)) return `they never typed this: ${value.slice(0, 80)}`;
  const made = invented(said, value);
  return made ? `has something they never typed: ${made}` : undefined;
}

/** 他说“昨天”，写成那天的日期：算得出，照留。 */
const NEAR: [RegExp, number][] = [[/\b(?:today|tonight|this (?:morning|afternoon|evening))\b|今天|今晚|今早/i, 0], [/\b(?:yesterday|last night)\b|昨天|昨晚|昨夜/i, 1], [/前天|前晚|\bday before yesterday\b/i, 2]];
const nearDay = (said: string, iso: string, today: string) => NEAR.some(([word, ago]) => word.test(said) && iso === new Date(Date.parse(`${today}T12:00:00Z`) - ago * 86_400_000).toISOString().slice(0, 10));

/** 这个条号整个在读过的法条里出现过（355.35 不算 355.356）。 */
const cited = (law: string, no: string) => new RegExp(`(?<![\\d.:-])${no.replace(/[.]/g, "\\.")}(?![\\d]|[.:-]\\d)`).test(law);

/** 一段经过：他没说过的日子、数字、引号里的话换成方括号，别的照留。不是英文的、换完一个字都不剩的，算没有。 */
function onlySaid(said: string, key: string, value: string, today: string, law = ""): { text: string; why: string[] } {
  if (FOREIGN.test(value)) return { text: "", why: ["has to be in English"] };
  const why: string[] = [], dates: string[] = [];
  // 它自己留的空（"(report number to be filled in)"）也写成方括号，一起数。
  let text = value.replace(/\(([^()\n]*\bto be (?:filled in|added|confirmed)\b[^()\n]*)\)/gi, "[to be filled in]").replace(/["“]([^"“”]{3,})["”]/g, (all, words: string) => (typed(said, words) || FOREIGN.test(said) ? all : (why.push(`words they never typed: "${words}"`), "[exact words]")));
  text = text.replace(DATES, (raw) => {
    const iso = isoDate(raw, today);
    if (PAST.has(key) && /^\d{4}-/.test(iso) && iso > today) return (why.push(`a date that has not come yet: ${raw}`), "[date]");
    // 他说“昨天”，AI 算成 12 月 27 日：代码算不出这种话，不涂掉，告诉 AI 由它定（2026-12-28：涂成空白，它来回改了四趟）。
    if (!typed(said, raw) && !saidDate(said, iso) && !nearDay(said, iso, today)) return (why.push(`they never wrote the date ${raw}. It is on the form: take it off unless it follows from what they told you`), `\u0001${dates.push(raw) - 1}\u0001`);
    // 日子说过、年份没说过：年份去掉。
    const year = /,?\s+(\d{4})$/.exec(raw);
    return year && !typed(said, year[1]) ? raw.slice(0, year.index) : raw;
  });
  // 说过月份、没说过年份的（"March 2026"）：年份去掉。
  text = text.replace(new RegExp(`\\b(${MONTH})\\.?,?\\s+((?:19|20)\\d{2})\\b`, "gi"), (raw, month: string, year: string) => (typed(said, year) ? raw : month));
  // 读过的法条的条号（“§ 355.356”），写在哪一格都不算编的（2026-12-28：请法院做什么那一格里的条号全成了空格）。
  text = text.replace(/(§{1,2}\s*|\bsections?\s+)(\d[\d.:-]*\d)/gi, (raw, _mark, no: string) => (cited(law, no) ? `\u0001${dates.push(raw) - 1}\u0001` : raw));
  const heard = new Set(digits(said).split(" "));
  text = text.replace(/\[[^\]\n]*\]|\u0001\d+\u0001|\d[\d,]*/g, (raw) => (/^[[\u0001]/.test(raw) || digits(raw).split(" ").every((n) => n.length < 3 || heard.has(n)) || typed(said, raw) ? raw : (why.push(`a number they never gave: ${raw}`), "[number]")));
  text = text.replace(/\u0001(\d+)\u0001/g, (_, i) => dates[Number(i)]);
  if (LAW.has(key) && text.includes("[number]")) return { text: "", why };
  return { text: /[a-z0-9]/i.test(text.replace(/\[[^\]\n]*\]/g, "")) ? text : "", why };
}

const DIGITS_ONLY = new Set(["age", "otherAge", "yards"]);

function read(field: FeatureField, raw: unknown): string | boolean | string[] | undefined {
  if (field.kind === "check") return raw === true ? true : undefined;
  if (field.kind === "choices" || field.kind === "choice") {
    // 它常在选项后面接着解释（"contact: no contact with me"）：认前面那个词。
    const pick = (v: unknown) => { const t = String(v).trim().toLowerCase(); return field.options.find((o) => o.id.toLowerCase() === t || o.label.toLowerCase() === t)?.id ?? field.options.find((o) => t.startsWith(`${o.id.toLowerCase()}:`))?.id; };
    if (field.kind === "choice") return pick(raw);
    const got = (Array.isArray(raw) ? raw : []).map(pick).filter((x): x is string => Boolean(x));
    return got.length ? [...new Set(got)] : undefined;
  }
  const text = typeof raw === "string" || typeof raw === "number" ? String(raw).trim() : "";
  return text ? text.slice(0, 3000) : undefined;
}

type Known = { form: FormName; state: string; facts: Facts };
const isText = (f: FeatureField) => f.kind === "text";

/** 同一套表排两遍：只用他说过的排一遍，缺的放占位记号再排一遍。记号落在哪一格，哪一格就空着、要标出来。 */
function withOpen(made: (a: Facts) => CourtForm[], facts: Facts, texts: string[], choices: FeatureField[] = []): { forms: CourtForm[]; left: string[] } {
  const seen = new Set<string>(), like = (all: CourtForm[], f: CourtForm) => all.find((x) => x.file === f.file && x.name === f.name);
  const holes = made({ ...facts, ...Object.fromEntries(texts.map((k) => [k, token(k)])) });
  // 有几个选项的格子：每个选项各试一次，多出来的勾就是空着的那几个框。
  const tries = choices.flatMap((f) => (f.kind === "choice" || f.kind === "choices" ? f.options.slice(0, 5).map((o) => ({ key: f.key, forms: made({ ...facts, [f.key]: f.kind === "choices" ? [o.id] : o.id }) })) : []));
  const forms = made(facts).map((f) => {
    // 文字照放了记号的那一遍（算出来的金额才对），勾只照他说过的那一遍。
    const again = like(holes, f)?.values ?? {}, values: CourtForm["values"] = { ...f.values, ...Object.fromEntries(Object.entries(again).filter(([, v]) => typeof v === "string")) }, open: string[] = [];
    for (const [k, v] of Object.entries(again)) {
      const keys = typeof v === "string" ? [...v.matchAll(TOKEN)].map((m) => m[1]) : [];
      if (!keys.length) continue;
      open.push(k);
      for (const x of keys) seen.add(x);
      // 整格就是一个空：留白。夹在一句话里的：写上方括号。
      if (/[a-z0-9]/i.test(String(v).replace(TOKEN, ""))) values[k] = named(String(v));
      else delete values[k];
    }
    for (const t of tries) for (const k of Object.keys(like(t.forms, f)?.values ?? {})) if (!(k in f.values)) { open.push(k); seen.add(t.key); }
    // 写了、里头有一小处空着的，那一格也标。
    for (const [k, v] of Object.entries(values)) if (typeof v === "string" && /\[(?:exact words|date|number|to be filled in)\]/.test(v)) open.push(k);
    return { ...f, values, ...(open.length ? { open: [...new Set(open)] } : {}) };
  });
  return { forms, left: [...texts, ...choices.map((f) => f.key)].filter((k) => seen.has(k)) };
}
export type WithOpen = typeof withOpen;

const asksOf = (a: Answers) => (Array.isArray(a.asks) ? a.asks : []).map((k) => (ASKS as Record<string, string>)[k]).filter(Boolean);

function protectionOrder({ state, facts }: Known, want: string[], now: Date): Result {
  const m = harassmentOrder;
  // 没说要法院命令什么的，照页面的默认（别联系、别靠近），并告诉他。只在某些答案下才有的格子（别的州、没勾紧急保护）不带。
  const answers = { ...m.defaults, state, ...facts } as Answers;
  for (const f of m.fields) if (f.when && !f.when(answers)) delete answers[f.key];
  if (partnerCase(String(answers.relation ?? ""), String(answers.incidents ?? ""))) return { sent: false, error: PARTNER_NOTE };
  const court = new Set(blanksOf(m, answers)), missing = m.fields.filter((f) => answers[f.key] === undefined && (want.includes(f.key) || court.has(f.label)));
  const ticked = [...m.fields.filter((f) => f.kind === "check" && answers[f.key] === true).map((f) => f.key), ...(facts.asks ? [] : ["asks"])];
  const { forms, left } = withOpen((a) => m.forms?.(a as Answers) ?? [], answers, missing.filter(isText).map((f) => f.key), missing.filter((f) => !isText(f)));
  const filing = m.filing?.(answers, californiaToday(now)) ?? null;
  // 接着填的那一页跟着头一张走；空着哪几样在 run 里加上。
  if (forms.length) return { filled: true, forms: forms.map((x, i) => (i ? x : { ...x, page: { id: m.id, values: answers } })), left, ticked, asks: asksOf(answers), ...(filing ? { filing } : {}) };
  // 没有能电子填写的原件的州：给陈述，和去哪里拿官方表格、怎么抄。
  const open = missing.map((f) => f.key), steps = (typeof m.steps === "function" ? m.steps(answers) : (m.steps ?? [])).slice(1, 3).map((x) => `${x.title}. ${x.text}${x.href ? ` ${x.href}` : ""}`);
  return { filled: true, document: m.letter?.({ ...answers, ...Object.fromEntries(open.map((k) => [k, token(k)])) }), steps, left: open, ticked, asks: asksOf(answers) };
}

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
/** 他说过这个日子没有："May 2"、"2 May"、"5/2"、"2026-05-02"、"5月2日"。 */
export function saidDate(said: string, iso: string): boolean {
  const [, y, mm, dd] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso) ?? [];
  if (!y) return false;
  const month = MONTHS[Number(mm) - 1], d = Number(dd), m = Number(mm);
  if (!month) return false;
  const name = `(?:${month}|${month.slice(0, 3)}\\.?)`;
  return [`\\b${name}\\s+0?${d}(?!\\d)`, `(?<!\\d)0?${d}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${name}(?![a-z])`, `(?<!\\d)0?${m}[/-]0?${d}(?!\\d)`, iso, `(?<!\\d)0?${m}月0?${d}[日号號]`].some((re) => new RegExp(re, "i").test(said));
}

/** "May 2"、"5/2/2026" 这类写法换成 2026-05-02；没说年份就取最近过去的那一个。认不出的原样退回。 */
export function isoDate(raw: string, today: string): string {
  const t = raw.trim().toLowerCase();
  if (!t || /^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const num = /^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?$/.exec(t);
  const md = /^([a-z]{3,9})\.? (\d{1,2})(?:st|nd|rd|th)?(?:,? (\d{4}))?$/.exec(t);
  const dm = /^(\d{1,2})(?:st|nd|rd|th)? (?:of )?([a-z]{3,9})\.?(?:,? (\d{4}))?$/.exec(t);
  const at = (name: string) => MONTHS.findIndex((x) => x.startsWith(name.slice(0, 3))) + 1;
  const [m, d, y] = num ? [Number(num[1]), Number(num[2]), num[3]] : md ? [at(md[1]), Number(md[2]), md[3]] : dm ? [at(dm[2]), Number(dm[1]), dm[3]] : [0, 0, ""];
  if (!m || !d) return t;
  const day = `${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  return `${y || Number(today.slice(0, 4)) - (day > today.slice(5) ? 1 : 0)}-${day}`;
}

const TODO: Record<string, string> = {
  sc100: "Your claim. Add your address and phone (and your name if it is not there), the association's street address and agent for service, the court and item 9, then sign page 4.",
  sc107: "Makes the association bring the records. Add your name and phone, then sign page 2. The clerk fills in the hearing date and issues it.",
  mc025: "The rest of your records list. Staple it behind SC-107 and add the case number once you have it.",
  sc104: "For whoever serves the association with your claim (not you). They fill in page 2 and sign it, then you file it.",
  fw001: "Blank. Only if you want the court to waive the filing fee.",
};

function recordsClaim({ facts }: Known, want: string[], now: Date): Result {
  const today = californiaToday(now), first = String(facts.first_request_on ?? "");
  // 协会还在法定期限内就不能说它“不给”（Civ. Code §5210：最短十个工作日）。
  if (first) {
    const earliest = addBusinessDays(new Date(`${first}T00:00:00Z`), 10).toISOString().slice(0, 10);
    if (today <= earliest) return { sent: false, error: `the association still has until ${earliest} to answer, so there is no claim yet` };
  }
  const second = facts.final_request_on === first ? "" : String(facts.final_request_on ?? "");
  const made = (a: Facts): CourtForm[] => {
    const text = (k: string) => String(a[k] ?? ""), me = text("name");
    const v = filingFormValues({ hoa_name: text("hoaName"), records: Array.isArray(a.records) ? a.records : [text("records")].filter(Boolean), request_sent_on: text("first_request_on"), final_sent_on: second, final_due: text("final_due") }) as Record<string, Record<string, string | boolean> | null>;
    const sc100 = v.sc100 ?? {}, amount = "SC-100[0].Page3[0].List3[0].Lic[0].FillField1[0]";
    sc100[amount] = String(sc100[amount]).replace("made 1 written requests", "made 1 written request");
    // 他自己的名字他打过就写上，签字那一下仍是他的。
    if (me) {
      for (const k of ["Page2[0].List1[0].Item1[0].PlaintiffName1[0]", "Page2[0].PxCaption[0].Plaintiff[0]", "Page3[0].PxCaption[0].Plaintiff[0]", "Page4[0].PxCaption[0].Plaintiff[0]", "Page4[0].Sign[0].PlaintiffName1[0]"]) sc100[`SC-100[0].${k}`] = me;
      if (v.sc107) v.sc107["SC-107[0].Page2[0].Header[0].TitlePartyName[0].Party1_ft[0]"] = me;
    }
    return (["sc100", "sc107", "mc025", "sc104", "fw001"] as const).filter((k) => k === "fw001" || v[k]).map((k) => ({ file: `${k}.pdf`, name: `${k.toUpperCase()}.pdf`, title: `${k.toUpperCase().replace(/(\d)/, "-$1")}`, values: v[k] ?? {}, todo: TODO[k] }));
  };
  return { filled: true, ...withOpen(made, facts, want.filter((k) => facts[k] === undefined)) };
}

const MONTH = `(?:${MONTHS.join("|")}|${MONTHS.map((x) => x.slice(0, 3)).join("|")})`;
const DATES = new RegExp(`\\b${MONTH}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?!\\d)(?:,?\\s+\\d{4})?|\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}\\b|\\b\\d{4}-\\d{2}-\\d{2}\\b|\\b\\d{1,2}/\\d{1,2}(?:/\\d{4})?\\b`, "gi");
/** 已经发生的那几格，日子不能在今天以后。 */
const PAST = new Set(["when", "discovered", "tried", "events", "asked", "delivered"]);
/** 经过、证据这几格后来说的是往上加，不是换掉（2026-12-28 斧头案第三回：只说了昨天那次，前面拿斧头威胁那几件全没了）。
 *  以前那一句的字多半都在新写的里头，就算新写的改过它；不在的留着，排在前面。 */
const GROWS = new Set(["incidents", "facts", "events", "happened", "police", "witnesses", "proof", "evidence", "tried", "issues", "orders", "records", "items", "asks", "others"]);
const pieces = (v: unknown) => (Array.isArray(v) ? v.map(String) : String(v).split(/\n|(?<=[.!?])\s+/)).map((x) => x.trim()).filter(Boolean);
/** 请法院下的命令是要求，不是经过：新写的一条整个就在旧的那条里头，是把旧的改短了，不是又加了一条（2026-12-28 受托人案，头两条要求重复了）。
 *  经过那几格不能这样认：说得短，不等于前面说的细节不要了。 */
const shorter = (key: string, old: string, now: unknown) => key === "orders" && pieces(now).some((x) => { const w = [...new Set(flat(x).trim().split(" "))].filter((y) => y.length > 2), had = new Set(flat(old).trim().split(" ")); return w.length > 3 && w.filter((y) => had.has(y)).length >= w.length * 0.9; });
function added(key: string, before: unknown, now: unknown): unknown {
  const heard = new Set(flat(pieces(now).join(" ")).trim().split(" "));
  const kept = pieces(before).filter((x) => { const w = [...new Set(flat(x).trim().split(" "))].filter((y) => y.length > 2); return w.filter((y) => heard.has(y)).length < w.length * 0.6 && !shorter(key, x, now); });
  return kept.length ? [...kept, ...pieces(now)] : now;
}
/** 换了一个对方、换了一家拖车公司，就是另一件事：以前给的不接。名字写全了（Dan 变成 Dan Roe）还是同一个。 */
const SAME = ["other", "company", "hoaName", "act", "against"];
export function together(before: Facts | undefined, now: Facts): Facts {
  if (!before) return now;
  const other = SAME.some((k) => { const [a, b] = [before[k], now[k]].map((x) => flat(String(x ?? "")).trim()); return a && b && !a.includes(b) && !b.includes(a); });
  if (other) return now;
  return { ...before, ...now, ...Object.fromEntries(Object.keys(now).filter((k) => GROWS.has(k) && !empty(before[k])).map((k) => [k, added(k, before[k], now[k])])) };
}
const empty = (v: unknown) => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);
/** facts 有时整个写成一段 JSON 文字（2026-12-28 斧头案第二回）：照样认。 */
function givenIn(args: FillArgs): Facts {
  let facts = args.facts;
  if (typeof facts === "string") try { facts = JSON.parse(facts); } catch { facts = {}; }
  return facts && typeof facts === "object" && !Array.isArray(facts) ? (facts as Facts) : {};
}
export const factsIn = (args: FillArgs): Facts => Object.fromEntries(Object.entries(givenIn(args)).filter(([, v]) => !empty(v)));
/** 来往里以前读过的法条。 */
export const lawRead = (list: ModelMessage[]) => list.flatMap((m) => (m.role === "tool" ? m.content : [])).flatMap((p) => (p.type === "tool-result" && p.toolName === "read_law" && p.output.type === "text" ? [p.output.value] : [])).join("\n");
/** 改表上的一处：哪一样事实里有这几个字，就在哪一样里换。没有就回空。 */
export function changedFacts(facts: Facts | undefined, was: string, now: string): Facts | undefined {
  let hit = false;
  const swap = (v: unknown): unknown => (typeof v === "string" && was && v.includes(was) ? ((hit = true), v.split(was).join(now).trim()) : Array.isArray(v) ? v.map(swap).filter((x) => x !== "") : v);
  const next = Object.fromEntries(Object.entries(facts ?? {}).map(([k, v]) => [k, swap(v)]).filter(([, v]) => !empty(v)));
  return hit ? next : undefined;
}
/** 来往里它以前给每张表的事实，一回回接起来。 */
export function earlierFacts(list: ModelMessage[]): Record<string, Facts> {
  const out: Record<string, Facts> = {};
  for (const m of list) if (m.role === "assistant" && typeof m.content !== "string") for (const p of m.content) {
    if (p.type !== "tool-call" || p.toolName !== "fill_form") continue;
    const args = p.input as FillArgs & { whole?: boolean }, form = String(args.form ?? "");
    // whole：那一回合最后定下的整份，改掉、删掉的已经不在里面，不再往以前的上面加。
    out[form] = args.whole === true ? factsIn(args) : together(out[form], factsIn(args));
  }
  return out;
}

const DAYS = new Set(["first_request_on", "final_request_on", "final_due", "delivered"]), COUNTS = new Set(["signed", "homes", "amount"]);
const EXACT = new Set(["name", "home", "other", "otherAddress", "county", "hoaName", "place", "against", "email", "phone"]);
/** 写法条的两格。 */
const LAW = new Set(["basis", "rule"]);
/** AI 挑的、不是他说的事实：州、哪一级部门、递什么、部门网页。 */
const CHOSEN = new Set(["state", "level", "kind", "website"]);

/** 一样样过：他说过的留下，没说过的不写，说清哪一样为什么没用上。inside：写了、但里头有一小处空着的。 */
function usable(form: FormName, given: Facts, said: string, law: string, today: string, trusted: (key: string, item: string) => boolean) {
  const facts: Facts = {}, not_used: string[] = [], inside = new Set<string>();
  for (const [name, raw] of Object.entries(given)) {
    const no = (why: string) => { not_used.push(`${name}: ${why}`); };
    if (!namesOf(form).includes(name)) { no("not a fact of this form"); continue; }
    if (CHOSEN.has(name)) { facts[name] = raw; continue; }
    const key = insideKey(name), field = pageField(form, name);
    if (field && field.kind !== "text") {
      const v = read(field, raw);
      if (v === undefined) { if (raw !== false) no("not one of the choices"); }
      else if (key === "county" && !typed(said, String(v))) no("they never typed this");
      else facts[key] = v;
      continue;
    }
    const line = Array.isArray(raw) ? raw.map(String).join("\n") : String(raw).trim().slice(0, 3000);
    if (field && DIGITS_ONLY.has(key)) {
      if (digits(said).split(" ").includes(digits(line))) facts[key] = line;
      else no("they never gave this number");
      continue;
    }
    if (DAYS.has(key)) {
      const iso = isoDate(line, today);
      if (!saidDate(said, iso)) no(`they never gave this date: ${line}`);
      else facts[key] = key === "delivered" ? line : iso;
      continue;
    }
    // 拖车那几张的金额照他打的写（field.exact）。
    if (COUNTS.has(key) && !field) {
      const n = digits(line.replace(/\.00$/, "")).split(" ")[0];
      if (Number(n) > 0 && digits(said.replace(/\.00(?!\d)/g, "")).split(" ").includes(n)) facts[key] = line;
      else no(`they never gave this ${key === "amount" ? "amount" : "number"}: ${line}`);
      continue;
    }
    if (field ? field.kind === "text" && field.exact : EXACT.has(key)) {
      const kept = line.split("\n").filter((x) => { const why = x.trim() ? wrong(said, key, x) : undefined; if (why) no(why); return !why; });
      if (kept.length) facts[key] = kept.join("\n");
      continue;
    }
    // 模型常把清单写成一句话。
    const many = LISTS.has(key) && !field, items = (many ? (Array.isArray(raw) ? raw.map(String) : line.split(key === "records" ? /[;,\n]|\band\b/ : /\n|;\s+/)) : [line]).map((x) => x.trim().slice(0, many ? 600 : 3000)).filter(Boolean).slice(0, 20);
    const kept = items.map((x) => {
      if (trusted(key, x)) return x;
      const { text, why } = onlySaid(LAW.has(key) ? `${said}\n${law}` : said, key, x, today, law);
      if (why.length) no(why.join("; "));
      if (/\[[^\]\n]+\]/.test(text)) inside.add(key);
      return text;
    }).filter(Boolean);
    if (kept.length) facts[key] = many ? kept : kept[0];
  }
  return { facts, not_used, inside: [...inside] };
}

export type FillDeps = { lookup?: Lookup; signatures?: Signatures };
/** 他说过的写上，没说过的留空：给 forms 或 document；left 是还空着的，not_used 是没用上的和为什么，ticked 是替他勾的。
 *  只有这几种出不来：没说哪张表、哪个州；这个州没有；还没到能递的时候；是被起诉后的答辩；一样事实都没有。 */
export async function run(args: FillArgs, ctx: HandContext, now = new Date(), { lookup = lookupLive, signatures = onFile }: FillDeps = {}): Promise<Result> {
  const { form } = args;
  if (!isForm(form)) return { sent: false, error: "say which form", missing: ["form"] };
  const { want, note } = guideOf(form), given = together(ctx.earlier, factsIn(args)), says = stateNamed(ctx.said);
  // 照大家签过的那一句抄的，不算编的。
  const signed: Signed[] = form === "injunctive_relief" && ctx.key ? await signatures(ctx.key).catch((e) => (console.warn("signatures not read", e instanceof Error ? e.message.slice(0, 120) : "unknown"), [])) : [];
  const { facts, not_used, inside } = usable(form, given, ctx.said, ctx.read ?? "", californiaToday(now), (key, x) => key === "orders" && signed.some((r) => signedFor(r, x)));
  // 只报这一次给的里头没用上的；以前那几样当时已经报过。
  const news = not_used.filter((x) => x.split(":")[0] in factsIn(args)), unused = news.length ? { not_used: news } : {};
  const asked = String(facts.state ?? "").trim().toLowerCase() || (says.length === 1 ? says[0] : "");
  const state = (MEETING_STATES as readonly string[]).find((x) => x.toLowerCase() === asked);
  if (state && says.length && !says.includes(state.toLowerCase())) return { sent: false, error: `they named ${says.join(" and ")}, not ${state}` };
  if (form === "records_small_claims" && state && says.length && state !== "California") return { sent: false, error: `these forms are California's; they named ${state}` };
  if (form !== "court_window" && !Object.keys(facts).some((k) => !CHOSEN.has(k))) return { sent: false, error: "nothing they said is on it yet: call it with what they told you", ...unused };
  // 查账那套只有加州有；投诉信只有州级部门那种看州。
  if ((!state || !says.length) && form !== "records_small_claims" && !(form === "agency_complaint" && facts.level !== "state")) return { sent: false, error: "this form differs by state, and they have not said which state", missing: ["state"], ...unused };
  const { state: _given, ...rest } = facts;
  const out = await fill({ form, state: state ?? "", facts: { ...rest, ...(state && says.length ? { state } : {}) } }, want, ctx, now, lookup, signed);
  if (out.error) return { sent: false, ...out, ...unused };
  // 这份材料里没有那一格的（有的州材料里不写），不算空着。
  const holes = ((out.left as string[] | undefined) ?? []).filter((k) => typeof out.document !== "string" || out.document.includes(token(k)));
  const left = [...new Set([...holes, ...inside.map((k) => `${k}*`)])].map((k) => keyOn(form, k));
  if (Array.isArray(out.forms) && out.forms.length) out.forms = (out.forms as CourtForm[]).map((x, i) => (i ? x : { ...x, left }));
  return { ...out, ...(typeof out.document === "string" ? { document: named(out.document, form) } : {}), left, ...unused, ...(note ? { also: note } : {}), filed_by_us: false, sent: false };
}

/** 事实都核过了，各张表自己的代码只管排版：缺的那几样写成占位记号。 */
async function fill(known: Known, want: string[], ctx: HandContext, now: Date, lookup: Lookup, signed: Signed[]): Promise<Result> {
  const { form, facts } = known;
  if (form === "protection_order") return protectionOrder(known, want, now);
  if (form === "records_small_claims") return recordsClaim(known, want, now);
  if (isFiling(form)) return filing(form, facts, ctx.said, want, { now, iso: isoDate, ip: ctx.ip, lookup, withOpen });
  if (form === AGENCY_FORM) return agencyComplaint(facts, want);
  if (isPacket(form)) return packet(form, facts, { ip: ctx.ip, key: ctx.key, want }, { now, lookup, signatures: async () => signed });
  return { error: "say which form" };
}
