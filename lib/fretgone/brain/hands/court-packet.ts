// 填表那只手的另一半：没有官方电子表的法院、机关材料，出成一份能改的文字，让本人核对、签字、自己递交；再附他所在县的递交窗口清单。
// 做成现有 fill_form 的几种 form 值，不另开工具（总管 2026-12-27 派，接 jimmy 同意的“把一页页功能融成几只手”）。
// 材料由代码原样放到回话里（case-file.ts 调 shownText），不靠模型照抄。
// 文字全部来自现成页面的代码：urgent-stop、binding-order、injunctive-relief、tow-notice；窗口清单走现成的 /api/open/court-trip。这里不新写法条。
// 规矩：缺什么退回去让 AI 问；他没打过的名字、地址、数字不写进材料（核对用 fill-form 传进来的那一个）；不替人递交、不寄；不做被起诉后的答辩（jimmy 2026-12-23）。
import { towNotice } from "@/lib/fretgone/features/defs/tow-notice";
import { urgentStop } from "@/lib/fretgone/features/defs/urgent-stop";
import type { Answers, FeatureManifest } from "@/lib/fretgone/features/types";
import { buildBindingPacket } from "@/workers/gmail/binding-order.mjs";
import { OFFICES } from "@/workers/gmail/state-offices.mjs";
import { californiaToday } from "@/workers/gmail/court-records.mjs";
import { buildCaseFile } from "@/workers/gmail/injunctive-relief.mjs";
import { PAUSES } from "@/workers/gmail/urgent-stop.mjs";
import { signedFor, signedTexts } from "@/workers/gmail/signed-texts.mjs";
import { token } from "./fact-names";

export const PACKET_FORMS = ["urgent_stop", "binding_order", "injunctive_relief", "tow_report", "tow_card_dispute", "tow_court", "court_window"] as const;
export type PacketForm = (typeof PACKET_FORMS)[number];
export const isPacket = (form: unknown): form is PacketForm => (PACKET_FORMS as readonly unknown[]).includes(form);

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

type Facts = Record<string, unknown>;
const has = (v: unknown) => (Array.isArray(v) ? v.length > 0 : v === true || Boolean(text(v)));
/** 缺的那几样放占位记号（fill-form.ts 最后换成方括号里的名字）。事实都已经在那里核过。 */
const holes = (facts: Facts, want: string[]) => { const left = want.filter((k) => !has(facts[k])); return { left, all: { ...facts, ...Object.fromEntries(left.map((k) => [k, token(k)])) } as Facts }; };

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
const done = (document: string, left: string[], more: Result = {}): Result => ({ document, left, ...more });

const URGENT_OTHER = /\bforeclos|\bevict|(utility|water|power|gas|electric\w*) (shut ?off|disconnect)|shut(ting)? off (my |the |our )?(water|power|gas|electric)/i;

async function urgentPapers(facts: Facts, want: string[], ip: string, lookup: Lookup): Promise<Result> {
  if (URGENT_OTHER.test(text(facts.act))) return { error: "foreclosure, eviction and utility shutoff have their own urgent court rules; these papers are not for them" };
  const { left, all } = holes(facts, want), place = text(facts.place);
  // 他没说要法院命令什么的，先写常见三样；写了哪几样要告诉 AI，它才改得了。
  const pauses = list(facts.pauses).length ? list(facts.pauses) : ["work", "contract", "evidence"];
  return done(urgentStop.letter!({ ...all, pauses } as Answers), left, {
    asks: pauses.map((k) => `${k}: ${(PAUSES as Record<string, string>)[k] ?? k}`),
    steps: stepsOf(urgentStop, facts as Answers).map((x) => `${x.title}. ${x.text}`),
    court: place ? await windowOf(text(facts.state), place, "urgent-stop", ip, lookup) : { not_looked_up: "Tell us the county and we look up which court window takes this." },
  });
}

function towPapers(form: PacketForm, facts: Facts, want: string[]): Result {
  const path = { tow_report: "report", tow_card_dispute: "card", tow_court: "court" }[form as "tow_report"];
  const { left, all } = holes(facts, want), written = towNotice.letter!({ ...all, path } as Answers);
  // 手里有什么他自己知道：不替他说“附上了收据和每个入口的照片”。
  return done(written.replace(/\n+Attached: .*$/m, ""), left, {
    steps: ["Attach what you have: the receipt, photos of the entrances and signs, any notice, your messages.", ...stepsOf(towNotice, { ...facts, path } as Answers).slice(1).map((x) => `${x.title}. ${x.text}`)],
    ...(path === "court" ? { court: { not_looked_up: NOT_LOOKED } } : {}),
    ticked: towNotice.fields.filter((f) => f.kind === "check" && facts[f.key] === true).map((f) => f.key),
  });
}

export type Signed = { ref: string; text: string; lines: string[]; signed: { name: string; home: string }[]; homes: number };
export type Signatures = (key: string) => Promise<Signed[]>;
// 他以前收到的签名（workers/gmail/signed-texts.mjs）。查不到就照常出材料。
export const onFile: Signatures = async (key) => {
  const { withDb } = await import("@/lib/fretgone/violation/store");
  return (await withDb((sql) => signedTexts(sql, key))) as Signed[];
};

/** binding-order 和 injunctive-relief：页面是邮件收进来再回一份材料，这里直接拿同一个函数出材料。 */
async function hoaPapers(form: "binding_order" | "injunctive_relief", facts: Facts, want: string[], now: Date, key: string, signatures: Signatures): Promise<Result> {
  const { left, all } = holes(facts, want), one = (k: string, most = 600) => (Array.isArray(all[k]) ? (all[k] as string[]).join("; ") : text(all[k])).slice(0, most);
  const items = list(all[form === "binding_order" ? "issues" : "orders"]);
  const p = { state: one("state"), hoaName: one("hoaName", 200), name: one("name", 100), home: one("home", 150), tried: one("tried"), fix: one("fix"), discovered: one("discovered", 100) };
  if (form === "binding_order" && !["Arizona", "Nevada"].includes(p.state) && !(OFFICES as Record<string, unknown>)[p.state]) return { error: `we have found no state agency in ${p.state} that can order an association to act; a court can: use injunctive_relief` };
  if (form === "binding_order") return done(inChat(buildBindingPacket("", { ...p, issues: items }).body), left);
  const signed = key ? await signatures(key).catch((e) => (console.warn("signatures not read", e instanceof Error ? e.message.slice(0, 120) : "unknown"), [] as Signed[])) : [];
  const file = buildCaseFile("", { ...p, orders: items, earlier: null, earlierText: "" }, null, californiaToday(now), signed).body;
  // 签过的是别的字：不算进材料，只告诉 AI 有这么一段。
  const other = signed.filter((r) => !items.some((x) => signedFor(r, x))).map((r) => ({ homes_signed: r.homes, signed_text: r.text.slice(0, 1500) }));
  // 夹在步骤里的那封给董事会的信拿掉：写死了 30 天，AI 改不了，还跟它自己写的信重复（2026-12-29）。
  const papers = inChat(file.replace(/\n---\nTo the Board of Directors[\s\S]*?\n---\n/, "\n").replace("Send this Request for Resolution to the board", "Send the board a Request for Resolution under Civil Code §5935").replace("Send this written demand to the board", "Send the board your written demand")).replace(/\n{3,}/g, "\n\n");
  return done(papers, left, { board_letter: "The demand to the board that has to come first is not in these papers: write it with write_letter.", court: { not_looked_up: NOT_LOOKED }, ...(other.length ? { other_signatures: other, about_other_signatures: "Not counted: they signed other words. Only if one asks for the same thing, call again with its sentence as an order, word for word." } : {}) });
}

type Sheet = { title?: string; head?: string; rows?: { label: string; text: string }[]; ask?: string[]; sources?: string[]; checked?: string; not_looked_up?: string };
/** 放到他眼前的那一整段：材料原文，后面跟着去哪个窗口、怎么递。 */
export function shownText(out: Result): string {
  const steps = Array.isArray(out.steps) ? (out.steps as string[]) : [];
  const c = (out.court ?? {}) as Sheet;
  const court = c.not_looked_up
    ? [c.not_looked_up]
    : [c.title, c.head, ...(c.rows ?? []).map((r) => `${r.label}: ${r.text}`), ...(c.ask?.length ? ["Ask:", ...c.ask.map((q) => `- ${q}`)] : []), ...(c.sources?.length ? [`Read ${c.checked ?? ""} from: ${c.sources.join(" ")}`] : [])].filter(Boolean);
  return [text(out.document, 40_000), court.join("\n"), steps.length ? ["What to do:", ...steps.map((x, i) => `${i + 1}. ${x}`)].join("\n") : ""].filter(Boolean).join("\n\n");
}

export async function windowOf(state: string, county: string, kind: CourtKind, ip: string, lookup: Lookup) {
  const place = /\b(county|parish|borough|city|municipio)\b/i.test(county) ? county : `${county} County`;
  const sheet = await lookup({ state, place, kind }, ip).catch(() => null);
  return sheet ?? { not_looked_up: NO_WINDOW };
}

export async function run(form: PacketForm, facts: Facts, { ip = "unknown", key = "", want }: { ip?: string; key?: string; want: string[] }, { now = new Date(), lookup = live, signatures = onFile }: { now?: Date; lookup?: Lookup; signatures?: Signatures } = {}): Promise<Result> {
  if (form === "urgent_stop") return urgentPapers(facts, want, ip, lookup);
  if (form === "binding_order" || form === "injunctive_relief") return hoaPapers(form, facts, want, now, key, signatures);
  if (form !== "court_window") return towPapers(form, facts, want);
  const county = text(facts.county, 40), kind = (["urgent-stop", "small-claims", "civil-claim"] as const).find((k) => k === facts.kind) ?? "harassment";
  if (!county) return { court: { not_looked_up: `Where to file in ${text(facts.state)}: tell us the county and we look up the window, the fee and what to bring.` }, left: ["county"] };
  return { court: await windowOf(text(facts.state), county, kind, ip, lookup), left: [] };
}
