// 填表那只手的另一半：没有官方电子表的法院、机关材料，出成一份能改的文字，让本人核对、签字、自己递交；再附他所在县的递交窗口清单。
// 做成现有 fill_form 的几种 form 值，不另开工具（总管 2026-12-27 派，接 jimmy 同意的“把一页页功能融成几只手”）。
// 材料由代码原样放到回话里（case-file.ts 调 shownText），不靠模型照抄。
// 文字全部来自现成页面的代码：urgent-stop、binding-order、injunctive-relief、tow-notice；窗口清单走现成的 /api/open/court-trip。这里不新写法条。
// 规矩：缺什么退回去让 AI 问；他没打过的名字、地址、数字不写进材料（核对用 fill-form 传进来的那一个）；不替人递交、不寄；不做被起诉后的答辩（jimmy 2026-12-23）。
import { towNotice } from "@/lib/fretgone/features/defs/tow-notice";
import { urgentStop } from "@/lib/fretgone/features/defs/urgent-stop";
import type { Answers, FeatureField, FeatureManifest } from "@/lib/fretgone/features/types";
import { buildBindingPacket } from "@/workers/gmail/binding-order.mjs";
import { californiaToday } from "@/workers/gmail/court-records.mjs";
import { TOW_DAYS } from "@/workers/gmail/tow-notice.mjs";
import { buildCaseFile } from "@/workers/gmail/injunctive-relief.mjs";
import { signedFor, signedTexts } from "@/workers/gmail/signed-texts.mjs";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { stateNamed } from "../states";

export const PACKET_FORMS = ["urgent_stop", "binding_order", "injunctive_relief", "tow_report", "tow_card_dispute", "tow_court", "tow_letter", "court_window"] as const;
export type PacketForm = (typeof PACKET_FORMS)[number];
export const isPacket = (form: unknown): form is PacketForm => (PACKET_FORMS as readonly unknown[]).includes(form);

/** 接线时拼在 fill_form 的 facts 说明后面（给模型读的）。 */
export const PACKET_FACTS = "Papers: lists are arrays, one item each; write dates as they said them and ask for any you lack. urgent_stop (only when something that cannot be undone happens within days): state, act, facts (as I, with dates), next (day or time only), harm, asked, reasons (only what the board said, never their own aim), proof, witnesses, place (county), hoaName, name, home; with place it already gives the court window, so do not also call court_window. binding_order (the HOA still breaks the law after written requests): state, hoaName, issues (list), fix, name, home, tried, discovered. injunctive_relief (written requests or mediation already failed): state, hoaName, orders (list), name, home, tried. tow_report, tow_card_dispute, tow_court, tow_letter: state, when, where, company, amount, whose, name, home, phone, and true only if they said it: noSign, noNotice, noAuth, nobodyThere, notReleased. court_window (where to file): state, county, kind (harassment, urgent-stop, small-claims or civil-claim). Neighbors who saw it each write their own statement: ask_people, answer write, statement_state.";

/** fill-form 里的那一个：这一格能不能照填，不能就说为什么。 */
export type Wrong = (said: string, key: string, value: string, exact: boolean) => string | undefined;
export type CourtKind = "harassment" | "urgent-stop" | "small-claims" | "civil-claim";
export type Lookup = (ask: { state: string; place: string; kind: CourtKind }, ip: string) => Promise<Record<string, unknown> | null>;
type Result = Record<string, unknown>;

const NO_WINDOW = "We could not look up that court just now. Call the clerk of the court in your county and ask which window takes this request and what to bring.";
export const NOT_LOOKED = "We have not looked up the office or window for this one. Call the clerk of that court and ask where it is filed, the fee and what to bring.";

// 就是页面上“查你那个法院”的那个接口：缓存 30 天、按 IP 限次、花费记账都照旧。
export const live: Lookup = async (ask, ip) => {
  const { POST } = await import("@/app/api/open/court-trip/route");
  const res = await POST(new Request("http://local/api/open/court-trip", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip }, body: JSON.stringify(ask) }));
  return res.ok ? ((await res.json()) as Record<string, unknown>) : null;
};

const text = (v: unknown, most = 3000) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, most) : "");
const list = (v: unknown) => (Array.isArray(v) ? v : text(v).split(/\n|;\s+/)).map((x) => text(x, 600)).filter(Boolean).slice(0, 15);

function read(field: FeatureField, raw: unknown): string | boolean | string[] | undefined {
  if (field.kind === "check") return raw === true ? true : undefined;
  if (field.kind === "choices" || field.kind === "choice") {
    const pick = (v: unknown) => field.options.find((o) => [o.id, o.label].some((x) => x.toLowerCase() === String(v).trim().toLowerCase()))?.id;
    if (field.kind === "choice") return pick(raw);
    const got = (Array.isArray(raw) ? raw : []).map(pick).filter((x): x is string => Boolean(x));
    return got.length ? got : undefined;
  }
  return (Array.isArray(raw) ? list(raw).join("\n") : text(raw)) || undefined;
}

/** 州必须是他自己说过的那个。 */
function stateOf(facts: Record<string, unknown>, said: string): { state?: string; error?: string } {
  const named = stateNamed(said);
  const asked = text(facts.state).toLowerCase();
  const state = (MEETING_STATES as readonly string[]).find((s) => s.toLowerCase() === asked);
  if (state && named.length && !named.includes(state.toLowerCase())) return { error: `they named ${named.join(" and ")}, not ${state}` };
  return state && named.length ? { state } : {};
}

/** 按页面的格子读、核对；缺的和没填的照实退回。 */
function fromPage(m: FeatureManifest, facts: Record<string, unknown>, said: string, wrong: Wrong, fixed: Answers, required: string[]) {
  const answers: Answers = { ...fixed };
  for (const f of m.fields) {
    if (answers[f.key] !== undefined || f.key === "state") continue;
    const v = read(f, facts[f.key]);
    if (v !== undefined) answers[f.key] = v;
  }
  for (const f of m.fields) if (f.when && !f.when(answers)) delete answers[f.key];
  const problems = m.fields.flatMap((f) => {
    const v = answers[f.key];
    if (f.key === "state" || typeof v !== "string" || f.kind !== "text") return [];
    return wrong(said, f.key, v, Boolean(f.exact)) ?? [];
  });
  const open = m.fields.filter((f) => answers[f.key] === undefined && (!f.when || f.when(answers))).map((f) => ({ key: f.key, about: f.about }));
  const missing = required.filter((k) => answers[k] === undefined);
  const ticked = m.fields.filter((f) => f.kind === "check" && answers[f.key] === true).map((f) => f.label);
  return { answers, problems, open, missing, ticked };
}

// 页面邮件里的几句只在邮件里成立（回这封信、去首页、案号、FretGone 代调解）：换掉。
const inChat = (body: string) =>
  body
    .split("\nYOUR RECORD\n")[0]
    .replace(/^Here is your (packet|case file)\. FretGone cannot/, "We cannot")
    .replace(/do not wait through these steps\. Prepare the urgent papers today: https:\/\/\S+/, "do not wait through these steps. Ask for the urgent court papers today.")
    .replace(/Start Injunctive relief from the FretGone homepage[^\n]*/g, "We can prepare that court request for you too.")
    .replace(/start your ADR from the homepage and tell us this reference/g, "tell us")
    .replace("mediation through FretGone, or another neutral mediator you prefer", "mediation with a neutral mediator")
    .replace(/\n+Reply to this email with anything[\s\S]*$/, "")
    .trim();

const stepsOf = (m: FeatureManifest, a: Answers) => (typeof m.steps === "function" ? m.steps(a) : (m.steps ?? []));
const done = (document: string, more: Result = {}): Result => ({ document, ...more, filed_by_us: false, sent: false });

const URGENT_OTHER = /\bforeclos|\bevict|(utility|water|power|gas|electric\w*) (shut ?off|disconnect)|shut(ting)? off (my |the |our )?(water|power|gas|electric)/i;

async function urgentPapers(facts: Record<string, unknown>, said: string, ip: string, wrong: Wrong, lookup: Lookup): Promise<Result> {
  const s = stateOf(facts, said);
  if (s.error) return { sent: false, error: s.error };
  const p = fromPage(urgentStop, facts, said, wrong, s.state ? { state: s.state } : {}, ["state", "act", "facts"]);
  if (p.missing.length) return { sent: false, missing: p.missing, fields: p.open };
  if (p.problems.length) return { sent: false, error: p.problems.join("; ") };
  if (URGENT_OTHER.test(String(p.answers.act))) return { sent: false, error: "foreclosure, eviction and utility shutoff have their own urgent court rules; these papers are not for them" };
  const answers: Answers = { pauses: ["work", "contract", "evidence"], ...p.answers };
  const place = typeof answers.place === "string" ? answers.place : "";
  return done(urgentStop.letter!(answers), {
    steps: stepsOf(urgentStop, answers).map((x) => `${x.title}. ${x.text}`),
    court: place ? await windowOf(s.state!, place, "urgent-stop", ip, lookup) : { not_looked_up: "Tell us the county and we look up which court window takes this." },
    not_filled: p.open,
  });
}

async function towPapers(form: PacketForm, facts: Record<string, unknown>, said: string, wrong: Wrong): Promise<Result> {
  const s = stateOf(facts, said);
  if (s.error) return { sent: false, error: s.error };
  const path = { tow_report: "report", tow_card_dispute: "card", tow_court: "court", tow_letter: "letter" }[form as "tow_report"];
  const required = ["state", "when", "name", ...(path === "card" ? ["amount", "company"] : [])];
  const p = fromPage(towNotice, facts, said, wrong, { path, ...(s.state ? { state: s.state } : {}) }, required);
  if (p.missing.length) return { sent: false, missing: p.missing, fields: p.open };
  if (p.problems.length) return { sent: false, error: p.problems.join("; ") };
  const written = towNotice.letter!(p.answers);
  // 这封要当正文信寄出去。代码算的答复日期他没说过，出口把关会挖成空、寄不出去：改说“几天内”。
  return done(path === "letter" ? written.replace(/by \d{4}-\d{2}-\d{2}/g, `within ${TOW_DAYS} days of the date of this letter`) : written, {
    steps: stepsOf(towNotice, p.answers).slice(1).map((x) => `${x.title}. ${x.text}`),
    ...(path === "court" ? { court: { not_looked_up: NOT_LOOKED } } : {}),
    ticked_for_them: p.ticked,
    not_filled: p.open,
  });
}

export type Signed = { ref: string; text: string; lines: string[]; signed: { name: string; home: string }[]; homes: number };
export type Signatures = (key: string) => Promise<Signed[]>;
// 他以前收到的签名（workers/gmail/signed-texts.mjs）。查不到就照常出材料。
const onFile: Signatures = async (key) => {
  const { withDb } = await import("@/lib/fretgone/violation/store");
  return (await withDb((sql) => signedTexts(sql, key))) as Signed[];
};

/** binding-order 和 injunctive-relief：页面是邮件收进来再回一份材料，这里直接拿同一个函数出材料。 */
async function hoaPapers(form: "binding_order" | "injunctive_relief", facts: Record<string, unknown>, said: string, wrong: Wrong, now: Date, key: string, signatures: Signatures): Promise<Result> {
  const s = stateOf(facts, said);
  if (s.error) return { sent: false, error: s.error };
  const binding = form === "binding_order";
  const field = binding ? "issues" : "orders";
  if (facts[field] && !Array.isArray(facts[field])) return { sent: false, error: `${field} has to be a list, one item each` };
  const items = list(facts[field]);
  const one = (k: string, most = 600) => text(facts[k], most);
  const p = { state: s.state ?? "", hoaName: one("hoaName", 200), name: one("name", 100), home: one("home", 150), tried: one("tried"), fix: one("fix"), discovered: one("discovered", 100) };
  const required = { state: p.state, hoaName: p.hoaName, [field]: items.length, name: p.name, ...(binding ? { fix: p.fix } : {}) };
  const missing = Object.entries(required).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) return { sent: false, missing };
  const signed = binding || !key ? [] : await signatures(key).catch((e) => (console.warn("signatures not read", e instanceof Error ? e.message.slice(0, 120) : "unknown"), [] as Signed[]));
  const problems = [
    ...["hoaName", "name", "home"].map((k) => p[k as "name"] && wrong(said, k, p[k as "name"], true)),
    ...["tried", "fix", "discovered"].map((k) => p[k as "fix"] && wrong(said, k, p[k as "fix"], false)),
    // 照抄签过的那一句，不算编的。
    ...items.map((x) => (signed.some((r) => signedFor(r, x)) ? undefined : wrong(said, field, x, false))),
  ].filter(Boolean);
  if (problems.length) return { sent: false, error: [...new Set(problems)].join("; ") };
  if (binding) return done(inChat(buildBindingPacket("", { ...p, issues: items }).body));
  const file = buildCaseFile("", { ...p, orders: items, earlier: null, earlierText: "" }, null, californiaToday(now), signed).body;
  // 签过的是别的字：不算进材料，只告诉 AI 有这么一段。
  const other = signed.filter((r) => !items.some((x) => signedFor(r, x))).map((r) => ({ homes_signed: r.homes, signed_text: r.text.slice(0, 1500) }));
  return done(inChat(file), { court: { not_looked_up: NOT_LOOKED }, ...(other.length ? { other_signatures: other, about_other_signatures: "Not counted: they signed other words. Only if one asks for the same thing, call again with its sentence as an order, word for word." } : {}) });
}

type Sheet = { title?: string; head?: string; rows?: { label: string; text: string }[]; ask?: string[]; sources?: string[]; checked?: string; not_looked_up?: string };
/** 放到他眼前的那一整段：步骤、去哪个窗口、材料原文。 */
export function shownText(out: Result): string {
  const steps = Array.isArray(out.steps) ? (out.steps as string[]) : [];
  const c = (out.court ?? {}) as Sheet;
  const court = c.not_looked_up
    ? [c.not_looked_up]
    : [c.title, c.head, ...(c.rows ?? []).map((r) => `${r.label}: ${r.text}`), ...(c.ask?.length ? ["Ask:", ...c.ask.map((q) => `- ${q}`)] : []), ...(c.sources?.length ? [`Read ${c.checked ?? ""} from: ${c.sources.join(" ")}`] : [])].filter(Boolean);
  return [steps.length ? ["What to do:", ...steps.map((x, i) => `${i + 1}. ${x}`)].join("\n") : "", court.join("\n"), text(out.document, 40_000)].filter(Boolean).join("\n\n");
}

export async function windowOf(state: string, county: string, kind: CourtKind, ip: string, lookup: Lookup) {
  const place = /\b(county|parish|borough|city|municipio)\b/i.test(county) ? county : `${county} County`;
  const sheet = await lookup({ state, place, kind }, ip).catch(() => null);
  return sheet ?? { not_looked_up: NO_WINDOW };
}

export async function run(form: PacketForm, facts: Record<string, unknown>, ctx: { said: string; ip?: string; key?: string }, wrong: Wrong, { now = new Date(), lookup = live, signatures = onFile }: { now?: Date; lookup?: Lookup; signatures?: Signatures } = {}): Promise<Result> {
  const { said } = ctx;
  const ip = ctx.ip || "unknown";
  if (form === "urgent_stop") return urgentPapers(facts, said, ip, wrong, lookup);
  if (form === "binding_order" || form === "injunctive_relief") return hoaPapers(form, facts, said, wrong, now, ctx.key || "", signatures);
  if (form !== "court_window") return towPapers(form, facts, said, wrong);
  const s = stateOf(facts, said);
  if (s.error) return { sent: false, error: s.error };
  const county = text(facts.county, 40);
  const kind = (["urgent-stop", "small-claims", "civil-claim"] as const).find((k) => k === facts.kind) ?? "harassment";
  const missing = [!s.state && "state", !county && "county"].filter(Boolean);
  if (missing.length) return { sent: false, missing };
  const why = wrong(said, "county", county, true);
  if (why) return { sent: false, error: why };
  return { court: await windowOf(s.state!, county, kind, ip, lookup), filed_by_us: false, sent: false };
}
