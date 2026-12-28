// 第四只手：用本人给的事实填好官方的法院表格，交给他自己核对、签字、递交（jimmy 2026-12-27 同意把一页页功能融成几只手）。
// 表从现成功能来：禁止令申请（加州一套 + 有可填原件的各州，defs/harassment-order.ts）、加州查账小额诉讼（court-forms.mjs 的 SC-100 一套）。
// 这里只管三件事：缺什么如实退回去让 AI 问；他没打过的名字、地址、数字、引号里的话一律不写上表；我们从不替人递交。
// 表格在他自己的浏览器里填（app/court-forms.tsx），这里只给“哪张表、哪一格写什么”，不发信、不写库。
import { harassmentOrder } from "@/lib/fretgone/features/defs/harassment-order";
import type { Answers, CourtForm, FeatureField } from "@/lib/fretgone/features/types";
import { addBusinessDays, californiaToday } from "@/workers/gmail/court-records.mjs";
import { filingFormValues } from "@/workers/gmail/court-form-values.mjs";
import { formFor } from "@/workers/gmail/harassment-forms.mjs";
import { PARTNER_NOTE, partnerCase } from "@/workers/gmail/harassment-order.mjs";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { stateNamed } from "../states";
import { AGENCY_FORM, agencyComplaint } from "./agency-complaint";
import { isPacket, run as packet } from "./court-packet";
import { isFiling, run as filing } from "./filing";
import { type Fact, factOf, factsOf, FORM_NAMES, guideOf, insideKey, isForm, namesOf, outsideKey } from "./form-guide";

/** 这几句还会单独给别的步骤看（route.ts 的 can），所以怎么填写在 facts 那一格里。 */
export const DESCRIPTION = "Fill in an official court or government form from what this person told you, or write the papers where no official form fits. Use it when their next step is one of the forms listed here. Not for an ordinary letter, and never for answering a lawsuit against them. They check it, sign it and file it themselves.";

export const fillFormTool = {
  type: "function" as const,
  function: {
    name: "fill_form",
    description: DESCRIPTION,
    parameters: {
      type: "object",
      properties: {
        form: { type: "string", enum: FORM_NAMES, description: FORM_NAMES.map((f) => `${f}: ${guideOf(f).pick}.`).join("\n") },
        facts: { type: "object", description: "Only what they said, in English, under that form's own fact names. Never guess: leave it out or ask them. Call with the form alone to get the names and the rules for that form; nothing is filled until the facts it needs are there." },
      },
      // facts 不必填：只点一张表就是问它要什么。
      required: ["form"],
    },
  },
};

export type HandContext = { key: string; said: string; ip?: string; team?: boolean };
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

/** 这一格能不能照填；不能就说为什么。法院的表只收英文。 */
function wrong(said: string, key: string, value: string, exact: boolean): string | undefined {
  const blank = /\[[^\]\n]{1,60}\]/.exec(value)?.[0];
  if (blank) return `${key} still has a blank: ${blank}`;
  if (/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(value)) return `${key} has to be in English`;
  if (exact) {
    // 家里人一行一个“姓名, 年龄, 关系”：只要求姓名和数字是他打过的。
    const parts = key === "others" ? value.split("\n").map((l) => l.split(",")[0]) : [value];
    const unheard = key === "phone" ? !digits(said).replace(/ /g, "").includes(digits(value).replace(/ /g, "")) : parts.some((p) => p.trim() && !typed(said, p));
    if (unheard) return `they never typed this ${key}`;
  }
  const made = invented(said, value);
  return made ? `${key} has something they never typed: ${made}` : undefined;
}

const DIGITS_ONLY = new Set(["age", "otherAge", "yards"]);

function read(field: FeatureField, raw: unknown): string | boolean | string[] | undefined {
  if (field.kind === "check") return raw === true ? true : undefined;
  if (field.kind === "choices" || field.kind === "choice") {
    const pick = (v: unknown) => field.options.find((o) => [o.id, o.label].some((x) => x.toLowerCase() === String(v).trim().toLowerCase()))?.id;
    if (field.kind === "choice") return pick(raw);
    const got = (Array.isArray(raw) ? raw : []).map(pick).filter((x): x is string => Boolean(x));
    return got.length ? got : undefined;
  }
  const text = typeof raw === "string" || typeof raw === "number" ? String(raw).trim() : "";
  return text ? text.slice(0, 3000) : undefined;
}

const PROTECTION_REQUIRED = ["state", "incidents", "name", "other", "asks"];

function protectionOrder(facts: Record<string, unknown>, said: string, now: Date): Result {
  const m = harassmentOrder;
  const named = stateNamed(said);
  const asked = String(facts.state ?? "").trim().toLowerCase();
  const state = (MEETING_STATES as readonly string[]).find((s) => s.toLowerCase() === asked);
  if (state && named.length && !named.includes(state.toLowerCase())) return { sent: false, error: `they named ${named.join(" and ")}, not ${state}` };

  const answers: Answers = state && named.length ? { state } : {};
  for (const f of m.fields) {
    if (f.key === "state") continue;
    const v = read(f, facts[f.key]);
    if (v !== undefined) answers[f.key] = v;
  }
  // 只在某些答案下才有的格子（别的州、没勾紧急保护）不带。
  for (const f of m.fields) if (f.when && !f.when(answers)) delete answers[f.key];
  const problems: string[] = [];
  for (const f of m.fields) {
    const v = answers[f.key];
    if (f.key === "state" || typeof v !== "string" || f.kind !== "text") continue;
    const why = DIGITS_ONLY.has(f.key) ? (digits(said).split(" ").includes(digits(v)) ? undefined : `they never gave this number: ${f.key}`) : wrong(said, f.key, v, Boolean(f.exact));
    if (why) problems.push(why);
  }
  if (problems.length) return { sent: false, error: problems.join("; ") };

  if (partnerCase(String(answers.relation ?? ""), String(answers.incidents ?? ""))) return { sent: false, error: PARTNER_NOTE };
  const open = m.fields.filter((f) => answers[f.key] === undefined && (!f.when || f.when(answers))).map(factOf);
  const missing = PROTECTION_REQUIRED.filter((k) => answers[k] === undefined);
  if (missing.length) return { sent: false, missing, fields: open };

  const forms = m.forms?.(answers) ?? [];
  const official = state === "California" ? null : (formFor(state ?? "") as { form: string; url: string; sign: string; note?: string } | null);
  const filing = m.filing?.(answers, californiaToday(now)) ?? null;
  return {
    filled: forms.length > 0,
    // 没有能电子填写的原件的州：给陈述和官方表格的地址，照实说没填成表。
    ...(forms.length ? { forms } : { statement: m.letter(answers), ...(official ? { official_form: { name: official.form, url: official.url } } : {}) }),
    ...(official?.sign ? { sign: [official.note, official.sign].filter(Boolean).join(" ") } : {}),
    ...(filing ? { filing } : {}),
    not_filled: open,
    ticked_for_them: m.fields.filter((f) => f.kind === "check" && answers[f.key] === true).map((f) => f.label),
    filed_by_us: false,
  };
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

function recordsClaim(facts: Record<string, unknown>, said: string, now: Date): Result {
  const named = stateNamed(said);
  if (named.length && !named.includes("california")) return { sent: false, error: `these forms are California's; they named ${named.join(" and ")}` };
  const text = (k: string) => String(facts[k] ?? "").trim().slice(0, 300);
  // 模型常把清单写成一句话。
  const list = Array.isArray(facts.records) ? facts.records : String(facts.records ?? "").split(/[;,\n]|\band\b/);
  const records = list.map((r) => String(r).trim().slice(0, 300)).filter(Boolean).slice(0, 20);
  const date = (k: string) => isoDate(text(k), californiaToday(now));
  const c = { hoa_name: text("hoaName"), records, request_sent_on: date("first_request_on"), final_sent_on: date("final_request_on"), final_due: date("final_due") };
  const missing = [!named.length && "state", !c.hoa_name && "hoaName", !records.length && "records", !c.request_sent_on && "first_request_on"].filter(Boolean);
  if (missing.length) return { sent: false, missing };
  const me = text("name");
  const problems = [me ? wrong(said, "name", me, true) : undefined, wrong(said, "hoaName", c.hoa_name, true), ...records.map((r) => wrong(said, "records", r, false))].filter(Boolean) as string[];
  if (!saidDate(said, c.request_sent_on)) problems.push(`they never gave this date: first_request_on ${c.request_sent_on}`);
  // 第二封和它的期限可有可无：他没说过（模型常自己算一个）就不上表，别因此整套不填。
  if (c.final_sent_on === c.request_sent_on || !saidDate(said, c.final_sent_on)) c.final_sent_on = "";
  if (!saidDate(said, c.final_due)) c.final_due = "";
  if (problems.length) return { sent: false, error: [...new Set(problems)].join("; ") };
  // 协会还在法定期限内就不能说它“不给”（Civ. Code §5210：最短十个工作日）。
  const earliest = addBusinessDays(new Date(`${c.request_sent_on}T00:00:00Z`), 10).toISOString().slice(0, 10);
  if (californiaToday(now) <= earliest) return { sent: false, error: `the association still has until ${earliest} to answer, so there is no claim yet` };

  const v = filingFormValues(c) as Record<string, Record<string, string | boolean> | null>;
  const sc100 = v.sc100 ?? {}, amount = "SC-100[0].Page3[0].List3[0].Lic[0].FillField1[0]";
  sc100[amount] = String(sc100[amount]).replace("made 1 written requests", "made 1 written request");
  // 他自己的名字他打过就写上，签字那一下仍是他的。
  if (me) {
    for (const k of ["Page2[0].List1[0].Item1[0].PlaintiffName1[0]", "Page2[0].PxCaption[0].Plaintiff[0]", "Page3[0].PxCaption[0].Plaintiff[0]", "Page4[0].PxCaption[0].Plaintiff[0]", "Page4[0].Sign[0].PlaintiffName1[0]"]) sc100[`SC-100[0].${k}`] = me;
    if (v.sc107) v.sc107["SC-107[0].Page2[0].Header[0].TitlePartyName[0].Party1_ft[0]"] = me;
  }
  const forms: CourtForm[] = (["sc100", "sc107", "mc025", "sc104", "fw001"] as const)
    .filter((k) => k === "fw001" || v[k])
    .map((k) => ({ file: `${k}.pdf`, name: `${k.toUpperCase()}.pdf`, title: `${k.toUpperCase().replace(/(\d)/, "-$1")}`, values: v[k] ?? {}, todo: TODO[k] }));
  return { filled: true, forms, filed_by_us: false };
}

const MONTH = `(?:${MONTHS.join("|")}|${MONTHS.map((x) => x.slice(0, 3)).join("|")})`;
const DATES = new RegExp(`\\b${MONTH}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?!\\d)(?:,?\\s+\\d{4})?|\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}\\b|\\b\\d{4}-\\d{2}-\\d{2}\\b|\\b\\d{1,2}/\\d{1,2}(?:/\\d{4})?\\b`, "gi");
/** 已经发生的那几格，日子不能在今天以后。 */
const PAST = new Set(["when", "discovered", "tried", "events", "asked", "delivered"]);
/** 材料里写的日子得是他说过的（模型常自己编一个）。 */
export function madeUpDate(said: string, key: string, value: string, today: string): string | undefined {
  for (const [raw] of value.matchAll(DATES)) {
    const iso = isoDate(raw, today);
    if (!typed(said, raw) && !saidDate(said, iso)) return `${key} has a date they never gave: ${raw}; leave it out or ask`;
    if (PAST.has(key) && /^\d{4}-/.test(iso) && iso > today) return `${key} has a date that has not come yet: ${raw}`;
  }
}

const blank = (v: unknown) => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);

/** 只返回事实：缺什么（连同这张表要的事实和规矩）、为什么不能填，或者填好的表。 */
export async function run(args: FillArgs, ctx: HandContext, now = new Date()): Promise<Result> {
  const form = args.form;
  if (!isForm(form)) return { sent: false, missing: ["form"] };
  const raw = args.facts && typeof args.facts === "object" ? (args.facts as Record<string, unknown>) : {};
  const facts = Object.fromEntries(Object.entries(raw).filter(([, v]) => !blank(v)));
  const { needs, rules } = guideOf(form), names = namesOf(form);
  const lacking = needs.filter((k) => !(k in facts));
  // 不认得的名字多半是没看说明就猜的：一格都不填，先把这张表要什么给它。
  const strange = Object.keys(facts).filter((k) => !names.includes(k));
  if (strange.length) return { sent: false, error: `nothing was filled: ${form} has no fact named ${strange.join(", ")}. Call again with the names below`, ...(lacking.length ? { missing: lacking } : {}), fields: factsOf(form, facts), ...(rules ? { rules } : {}) };
  const out = await fill(form, Object.fromEntries(Object.entries(facts).map(([k, v]) => [insideKey(k), v])), ctx, now);
  if (!Array.isArray(out.missing)) return typeof out.error === "string" ? { ...out, error: out.error.replace(/\breasons (?=has |still )/g, `${outsideKey("reasons")} `) } : out;
  const fields = (out.fields as Fact[] | undefined) ?? factsOf(form, facts).filter((f) => !(f.key in facts) || (out.missing as string[]).includes(f.key));
  return { ...out, missing: [...new Set([...(out.missing as string[]), ...lacking])], fields, ...(rules ? { rules } : {}) };
}

async function fill(form: string, facts: Record<string, unknown>, ctx: HandContext, now: Date): Promise<Result> {
  if (form === "protection_order") return protectionOrder(facts, ctx.said, now);
  if (form === "records_small_claims") return recordsClaim(facts, ctx.said, now);
  if (isFiling(form)) {
    const check: typeof wrong = (said, key, value, exact) => wrong(said, key, value, exact) ?? madeUpDate(said, key, value, californiaToday(now));
    return filing(form, facts, ctx.said, check, { now, iso: isoDate, ip: ctx.ip });
  }
  if (form === AGENCY_FORM) return agencyComplaint(facts, ctx.said, (said, key, value, exact) => wrong(said, key, value, exact) ?? madeUpDate(said, key, value, californiaToday(now)));
  if (isPacket(form)) {
    const check: typeof wrong = (said, key, value, exact) => wrong(said, key, value, exact) ?? madeUpDate(said, key, value, californiaToday(now));
    return packet(form, facts, ctx, check, { now });
  }
  return { sent: false, missing: ["form"] };
}
